// Tiendanube no tiene API pública sin permiso del dueño, pero cada producto del listado
// trae sus datos en la grilla: JSON-LD (nombre, precio, stock), variantes en data-variants
// y el precio tachado en .js-compare-price-display. Se recorre /productos/ ordenado por "más nuevos".
import * as cheerio from 'cheerio';
import { pedir, permitido } from '../http.mjs';
import {
  absoluta,
  datosDeProductoLd,
  buscarProductoLd,
  imagenDeElemento,
  limpiarUrl,
  parseJsonSeguro,
  parsePrecio,
  todosLosProductosLd,
  primeraImagen,
} from '../extraer.mjs';
import { normalizarTalle, paraQuien } from '../../lib/prendas.mjs';

const ORDEN = 'sort_by=created-descending';

/** Recorre un listado (/productos/ o una categoría) página por página. Devuelve Map id -> producto. */
async function recorrerListado(base, ruta, { max, señal, maxPaginas, conOrden = true }) {
  let primera = null;
  let orden = conOrden;
  for (const o of conOrden ? [true, false] : [false]) {
    const url = `${base}${ruta}${o ? `?${ORDEN}` : ''}`;
    if (!(await permitido(url))) continue;
    const r = await pedir(url, { señal });
    if (r.status === 404) return null;
    if (!r.ok) continue;
    const items = parsearListadoTiendanube(r.texto, r.url);
    if (items.length) {
      primera = items;
      orden = o;
      break;
    }
  }
  if (!primera) return null;
  const porId = new Map(primera.map((p) => [p.idPlataforma, p]));
  const q = orden ? `${ORDEN}&` : '';
  // Tiendanube carga más productos con ?page=N&results_only=true; algunos temas usan /page/N/.
  const formatos = [(n) => `${base}${ruta}?${q}page=${n}&results_only=true`, (n) => `${base}${ruta}page/${n}/${orden ? `?${ORDEN}` : ''}`];
  let formato = null;
  for (let n = 2; n <= maxPaginas && porId.size < max; n++) {
    let nuevos = 0;
    for (const f of formato ? [formato] : formatos) {
      const url = f(n);
      if (!(await permitido(url))) continue;
      const r = await pedir(url, { señal });
      if (!r.ok) continue;
      nuevos = 0;
      for (const it of parsearListadoTiendanube(r.texto, base)) {
        if (!porId.has(it.idPlataforma)) {
          porId.set(it.idPlataforma, it);
          nuevos++;
        }
      }
      if (nuevos > 0) {
        formato = f;
        break;
      }
    }
    if (nuevos === 0) break;
  }
  return porId;
}

/** Links del menú de la tienda que llevan a categorías de Hombre, Mujer o Niños. */
export function categoriasDeGenero(htmlPortada, base) {
  const $ = cheerio.load(htmlPortada || '');
  const vistos = new Map();
  $('a[href]').each((_, a) => {
    const texto = $(a).text().replace(/\s+/g, ' ').trim();
    if (!texto || texto.length > 25) return;
    const para = paraQuien(texto);
    if (!para || para === 'unisex' || vistos.has(para)) return;
    const url = absoluta($(a).attr('href'), base);
    if (!url) return;
    const u = new URL(url);
    if (u.origin !== new URL(base).origin || u.search || u.pathname.split('/').filter(Boolean).length !== 1) return;
    vistos.set(para, u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`);
  });
  return [...vistos].map(([para, ruta]) => ({ para, ruta }));
}

export async function leerTiendanube(base, { max, señal, maxPaginas = 40, portada = '' }) {
  let porId = null;
  for (const ruta of ['/productos/', '/products/', '/produtos/']) {
    porId = await recorrerListado(base, ruta, { max, señal, maxPaginas });
    if (porId?.size) break;
  }
  if (!porId?.size) throw new Error('No encontré el listado de productos de la tienda');

  // Para quién: se recorren las categorías Hombre / Mujer / Niños del menú (pocas páginas cada una).
  const generos = new Map();
  for (const { para, ruta } of categoriasDeGenero(portada, base)) {
    if (señal?.aborted) break;
    const enCategoria = await recorrerListado(base, ruta, { max, señal, maxPaginas: 12, conOrden: false });
    for (const id of enCategoria?.keys() || []) {
      const previo = generos.get(id);
      generos.set(id, previo && previo !== para ? 'unisex' : para);
    }
  }
  const lista = [...porId.values()];
  for (const p of lista) if (generos.has(p.idPlataforma)) p.para = generos.get(p.idPlataforma);
  return lista;
}

function visible($, $e, $limite) {
  let cur = $e;
  for (let i = 0; i < 6 && cur.length; i++) {
    const estilo = (cur.attr('style') || '').replace(/\s/g, '').toLowerCase();
    if (estilo.includes('display:none') || cur.attr('hidden') != null || /\b(d-none|hidden)\b/.test(cur.attr('class') || '')) return false;
    if ($limite && cur.is($limite)) break;
    cur = cur.parent();
  }
  return true;
}

function preciosDeVariantes(variantes) {
  if (!Array.isArray(variantes) || !variantes.length) return null;
  const disponibles = variantes.filter((v) => v && v.available !== false && (v.stock == null || Number(v.stock) > 0));
  const pool = disponibles.length ? disponibles : variantes;
  let precio = null;
  let antes = null;
  for (const v of pool) {
    const p = parsePrecio(v.price_number ?? v.price_short ?? v.price);
    if (p == null) continue;
    if (precio == null || p < precio) {
      precio = p;
      antes = parsePrecio(v.compare_at_price_number ?? v.compare_at_price_short ?? v.compare_at_price);
    }
  }
  const talles = disponibles.flatMap((v) => [v.option0, v.option1, v.option2].map(normalizarTalle)).filter(Boolean);
  return { precio, antes, stock: disponibles.length > 0, img: pool.find((v) => v?.image_url)?.image_url || null, talles: [...new Set(talles)] };
}

/** Si dos fuentes de precio difieren por ~100x (centavos vs pesos), gana el precio visible en pantalla. */
function reconciliar(precio, visible) {
  if (precio == null) return visible;
  if (visible == null) return precio;
  const r = precio / visible;
  return r > 20 || r < 0.05 ? visible : precio;
}

export function parsearListadoTiendanube(html, base) {
  const $ = cheerio.load(html);
  const items = [];
  const vistos = new Set();

  $('.js-item-product, [data-product-id]').each((_, el) => {
    const $el = $(el);
    // Si este nodo está dentro de otro item, ya lo procesamos con el contenedor.
    if ($el.parents('.js-item-product').length && !$el.hasClass('js-item-product')) return;
    const id = $el.attr('data-product-id') || $el.find('[data-product-id]').first().attr('data-product-id');
    if (!id || vistos.has(id)) return;

    let ld = null;
    $el.find('script[type="application/ld+json"]').each((_, s) => {
      if (ld) return;
      ld = datosDeProductoLd(buscarProductoLd(parseJsonSeguro($(s).contents().text())));
    });

    const enlace =
      $el.find('a[href*="/productos/"], a[href*="/products/"], a[href*="/produtos/"]').first().attr('href') ||
      ld?.url ||
      $el.find('a[href]').first().attr('href');
    const url = absoluta(enlace, base);
    if (!url) return;

    const nombre =
      ld?.nombre ||
      $el.find('.js-item-name, .item-name, [data-store^="product-item-name"]').first().text().replace(/\s+/g, ' ').trim() ||
      $el.find('a[title]').first().attr('title') ||
      $el.find('img[alt]').first().attr('alt');
    if (!nombre) return;

    const dv = $el.find('[data-variants]').first().attr('data-variants') || $el.attr('data-variants');
    const vars = preciosDeVariantes(parseJsonSeguro(dv));

    const $precio = $el.find('.js-price-display').first();
    const precioTexto = parsePrecio($precio.text());
    const $comp = $el.find('.js-compare-price-display').first();
    const compTexto = $comp.length && visible($, $comp, $el) ? parsePrecio($comp.text()) : null;
    const dataPrecio = $el.find('[data-product-price]').first().attr('data-product-price');

    let precio = vars?.precio ?? ld?.precio ?? precioTexto ?? (dataPrecio ? Number(dataPrecio) / 100 : null);
    precio = reconciliar(precio, precioTexto);
    if (precio == null) return;
    let antes = vars?.antes ?? compTexto ?? ld?.antes ?? null;
    antes = antes != null ? reconciliar(antes, compTexto) : null;

    let stock = vars ? vars.stock : ld?.stock ?? null;
    if (stock == null) {
      const etiqueta = $el.find('.js-stock-label, .label-no-stock, .item-label-no-stock').filter((_, e) => visible($, $(e), $el));
      stock = !(etiqueta.length && /sin stock|agotad/i.test(etiqueta.text()));
    }

    vistos.add(id);
    items.push({
      idPlataforma: String(id),
      nombre,
      url: limpiarUrl(url),
      img: absoluta(ld?.img || imagenDeElemento($, $el) || vars?.img, base),
      precio,
      antes,
      stock,
      fecha: null,
      pistas: ld?.pistas || '',
      preventa: /pre-?venta|pre-?order|pr[oó]ximamente/i.test(nombre),
      talles: vars?.talles || [],
    });
  });

  // Plan B: temas que sólo dejan JSON-LD sueltos en la página.
  if (!items.length) {
    for (const prod of todosLosProductosLd($)) {
      const d = datosDeProductoLd(prod);
      if (!d?.nombre || d.precio == null || !d.url) continue;
      const url = limpiarUrl(absoluta(d.url, base));
      if (vistos.has(url)) continue;
      vistos.add(url);
      items.push({
        idPlataforma: d.sku ? String(d.sku) : new URL(url).pathname,
        nombre: d.nombre,
        url,
        img: absoluta(primeraImagen(prod.image), base),
        precio: d.precio,
        antes: d.antes,
        stock: d.stock ?? true,
        fecha: null,
        pistas: d.pistas,
        preventa: false,
      });
    }
  }
  return items;
}
