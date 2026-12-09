// Lector genérico para cualquier tienda: busca las URLs de productos en el sitemap
// y abre cada página de producto para leer sus datos estructurados (JSON-LD / meta tags).
// Para no cargar la tienda, en cada corrida abre pocas páginas: primero las nuevas
// y después las que hace más tiempo que no se leen. El resto se conserva de corridas anteriores.
import * as cheerio from 'cheerio';
import { pedir, sitemapsDeRobots, BloqueadoPorRobots } from '../http.mjs';
import { datosDeProductoLd, limpiarUrl, parseJsonSeguro, parsePrecio, todosLosProductosLd, absoluta, preciosDeHtml, datosSkuJsonVtex } from '../extraer.mjs';
import { normalizarTalle } from '../../lib/prendas.mjs';

export function esUrlDeProducto(url) {
  let ruta;
  try {
    ruta = new URL(url).pathname.toLowerCase();
  } catch {
    return false;
  }
  return (
    /\/(productos?|products?|produtos?|prod|item|articulo)\/[^/]+/.test(ruta) ||
    /\/p\/?$/.test(ruta) || // VTEX: /nombre-del-producto/p
    /-p\d+(\.html?)?$/.test(ruta)
  );
}

function puntajeSitemap(url) {
  const u = url.toLowerCase();
  if (/product|produto|producto/.test(u)) return 2;
  if (/(blog|post|page|pagina|categor|collection|coleccion|brand|marca|tag|image|video|author|store|local|landing|news)/.test(u)) return -1;
  return 0;
}

export async function urlsDeProductos(base, { señal, maxSitemaps = 30 } = {}) {
  const origen = new URL(base).origin;
  // Además de los que declara robots.txt, se prueban las ubicaciones típicas de cada plataforma.
  const iniciales = [
    ...new Set([
      ...(await sitemapsDeRobots(origen)),
      `${origen}/sitemap.xml`,
      `${origen}/sitemap_index.xml`,
      `${origen}/sitemap/sitemap.xml`,
      `${origen}/media/sitemap.xml`,
      `${origen}/pub/media/sitemap.xml`,
      `${origen}/product-sitemap.xml`,
      `${origen}/sitemap_products_1.xml`,
    ]),
  ];
  const cola = iniciales.sort((a, b) => puntajeSitemap(b) - puntajeSitemap(a));
  const visitados = new Set();
  const urls = new Map();
  const html = new Map(); // URLs .html sin patrón claro (Magento): se usan si no aparece nada mejor
  let leidos = 0;
  while (cola.length && leidos < maxSitemaps) {
    const sm = cola.shift();
    if (visitados.has(sm)) continue;
    visitados.add(sm);
    let r;
    try {
      r = await pedir(sm, { aceptar: 'application/xml,text/xml;q=0.9,*/*;q=0.5', señal, intentos: 1 });
    } catch (e) {
      if (e instanceof BloqueadoPorRobots) continue;
      throw e;
    }
    leidos++;
    if (!r.ok || !/<(\w+:)?(urlset|sitemapindex)/i.test(r.texto)) continue;
    const $ = cheerio.load(r.texto, { xmlMode: true });
    const hijos = $('sitemap > loc')
      .map((_, e) => $(e).text().trim())
      .get()
      .filter((h) => puntajeSitemap(h) >= 0)
      .sort((a, b) => puntajeSitemap(b) - puntajeSitemap(a));
    // Los sitemaps de productos van adelante en la cola.
    cola.unshift(...hijos.filter((h) => puntajeSitemap(h) > 0));
    cola.push(...hijos.filter((h) => puntajeSitemap(h) === 0));
    const esDeProductos = puntajeSitemap(sm) > 0;
    $('url').each((_, e) => {
      const loc = $(e).children('loc').first().text().trim();
      if (!loc) return;
      let ruta = '';
      try {
        ruta = new URL(loc, origen).pathname;
      } catch {
        return;
      }
      const lastmod = $(e).children('lastmod').first().text().trim();
      const limpia = limpiarUrl(absoluta(loc, origen));
      // Los productos suelen llevar su foto en el sitemap (<image:image>); las categorías no.
      const conFoto = $(e).find('image\\:image, image\\:loc').length > 0;
      if (esUrlDeProducto(loc) || conFoto || (esDeProductos && ruta.length > 1)) {
        if (!urls.has(limpia)) urls.set(limpia, lastmod);
      } else if (/\.html?$/.test(ruta) && ruta.split('/').filter(Boolean).length <= 2) {
        if (!html.has(limpia)) html.set(limpia, lastmod);
      }
    });
  }
  const elegidas = urls.size ? urls : html;
  return [...elegidas].map(([loc, lastmod]) => ({ loc, lastmod })).sort((a, b) => (b.lastmod || '').localeCompare(a.lastmod || ''));
}

export function parsearPaginaProducto(html, url) {
  const $ = cheerio.load(html);
  const lds = todosLosProductosLd($).map(datosDeProductoLd).filter(Boolean);
  const ld = lds.find((d) => d.precio != null) || lds[0] || null;
  const meta = (n) => $(`meta[property="${n}"]`).attr('content') || $(`meta[name="${n}"]`).attr('content') || null;

  const sku = datosSkuJsonVtex(html);
  const ph = preciosDeHtml($);
  const nombre = (ld?.nombre || sku?.nombre || meta('og:title') || $('h1').first().text() || '').replace(/\s+/g, ' ').trim();
  const precio =
    ld?.precio ??
    sku?.precio ??
    ph.precio ??
    parsePrecio(meta('product:price:amount') ?? meta('og:price:amount') ?? meta('tiendanube:price'));
  if (!nombre || precio == null) return null;

  // Precio tachado: Tiendanube lo deja en data-variants del formulario o en .js-compare-price-display.
  let antes = ld?.antes ?? sku?.antes ?? ph.antes ?? null;
  if (antes == null) {
    const vars = parseJsonSeguro($('[data-variants]').first().attr('data-variants'));
    if (Array.isArray(vars)) {
      const v = vars.find((x) => x?.available !== false) || vars[0];
      antes = parsePrecio(v?.compare_at_price_number ?? v?.compare_at_price_short);
    }
  }
  if (antes == null) {
    const $c = $('.js-compare-price-display').first();
    const estilo = ($c.attr('style') || '').replace(/\s/g, '');
    if ($c.length && !estilo.includes('display:none')) antes = parsePrecio($c.text());
  }
  if (antes == null) antes = parsePrecio(meta('product:original_price:amount'));

  let stock = ld?.stock ?? sku?.stock ?? null;
  if (stock == null && $('.stock.unavailable, .out-of-stock, .product-unavailable').length) stock = false;
  if (stock == null) {
    const disp = meta('product:availability') || meta('og:availability');
    if (disp) stock = /in ?stock|instock|disponible|available/i.test(disp) && !/out/i.test(disp);
  }
  if (stock == null && meta('tiendanube:stock') != null) stock = Number(meta('tiendanube:stock')) !== 0;
  if (stock == null) stock = true;

  return {
    idPlataforma: ld?.sku ? String(ld.sku) : new URL(url).pathname,
    nombre,
    url: limpiarUrl(url),
    img: absoluta(ld?.img || sku?.img || meta('og:image'), url),
    talles: [...new Set((sku?.talles || []).map(normalizarTalle).filter(Boolean))],
    precio,
    antes,
    stock,
    fecha: null,
    pistas: [ld?.pistas, $('.breadcrumb, nav[aria-label*="breadcrumb" i]').first().text()].filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 200),
    preventa: /pre-?venta|pre-?order|pr[oó]ximamente/i.test(nombre),
  };
}

async function enParalelo(items, n, fn) {
  let i = 0;
  const trabajadores = Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) await fn(items[i++]);
  });
  await Promise.all(trabajadores);
}

export async function leerGenerico(base, { max, señal, maxPaginasProducto = 60, previos = [] }) {
  const urls = (await urlsDeProductos(base, { señal })).slice(0, max);
  if (!urls.length) throw new Error('No encontré productos en el sitemap de la tienda');
  const previosPorUrl = new Map(previos.map((p) => [p.url, p]));
  const nuevas = urls.filter((u) => !previosPorUrl.has(u.loc));
  const conocidas = urls
    .filter((u) => previosPorUrl.has(u.loc))
    .sort((a, b) => (previosPorUrl.get(a.loc).leido || '').localeCompare(previosPorUrl.get(b.loc).leido || ''));
  const aLeer = [...nuevas, ...conocidas].slice(0, maxPaginasProducto);
  const ahora = new Date().toISOString();
  const leidos = new Map();
  await enParalelo(aLeer, 2, async (u) => {
    if (señal?.aborted) return;
    let r;
    try {
      r = await pedir(u.loc, { señal, intentos: 1 });
    } catch {
      return;
    }
    if (!r.ok) {
      if (r.status === 404 || r.status === 410) leidos.set(u.loc, null);
      return;
    }
    const prod = parsearPaginaProducto(r.texto, u.loc);
    leidos.set(u.loc, prod ? { ...prod, leido: ahora } : null);
  });
  const salida = [];
  for (const u of urls) {
    if (leidos.has(u.loc)) {
      const p = leidos.get(u.loc);
      if (p) salida.push(p);
      continue;
    }
    const prev = previosPorUrl.get(u.loc);
    if (prev) salida.push(desdeGuardado(prev));
  }
  if (!salida.length) throw new Error('Las páginas de producto no tienen datos legibles (precio y nombre)');
  // Todas las direcciones de producto del sitemap: sirven para saber qué es nuevo en la próxima corrida.
  salida.mapa = urls.map((u) => limpiarUrl(u.loc));
  return salida;
}

/** Vuelve a armar un producto crudo a partir de lo guardado en la corrida anterior. */
export function desdeGuardado(p) {
  return {
    idPlataforma: p.id.split(':').slice(1).join(':'),
    nombre: p.nombre,
    url: p.url,
    img: p.img,
    precio: p.precio,
    antes: p.antes ?? null,
    stock: p.stock,
    fecha: null,
    pistas: '',
    catPrevia: p.cat,
    leido: p.leido,
    preventa: false,
    para: p.para,
    talles: p.talles,
  };
}
