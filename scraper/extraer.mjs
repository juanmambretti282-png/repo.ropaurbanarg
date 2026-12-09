// Utilidades para sacar datos de productos de HTML y JSON: precios, JSON-LD, imágenes.
import * as cheerio from 'cheerio';

/** Convierte "$ 25.990", "25990.00", "25.990,50" o 25990 en número (pesos). */
export function parsePrecio(valor) {
  if (valor == null) return null;
  if (typeof valor === 'number') return Number.isFinite(valor) && valor > 0 ? valor : null;
  let s = String(valor).replace(/\s| /g, '');
  const m = s.match(/\d[\d.,]*/);
  if (!m) return null;
  s = m[0].replace(/[.,]$/, '');
  const ultPunto = s.lastIndexOf('.');
  const ultComa = s.lastIndexOf(',');
  let n;
  if (ultPunto >= 0 && ultComa >= 0) {
    // El separador que aparece último es el decimal.
    n = ultComa > ultPunto ? Number(s.replace(/\./g, '').replace(',', '.')) : Number(s.replace(/,/g, ''));
  } else if (ultComa >= 0) {
    const dec = s.length - ultComa - 1;
    n = dec === 3 || (s.match(/,/g) || []).length > 1 ? Number(s.replace(/,/g, '')) : Number(s.replace(',', '.'));
  } else if (ultPunto >= 0) {
    const dec = s.length - ultPunto - 1;
    n = dec === 3 || (s.match(/\./g) || []).length > 1 ? Number(s.replace(/\./g, '')) : Number(s);
  } else {
    n = Number(s);
  }
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

export function parseJsonSeguro(texto) {
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    try {
      // Algunos temas meten saltos de línea o tabs crudos dentro de strings.
      return JSON.parse(texto.replace(/[\u0000-\u001f]+/g, ' '));
    } catch {
      return null;
    }
  }
}

function tieneTipo(obj, tipo) {
  const t = obj?.['@type'];
  return Array.isArray(t) ? t.includes(tipo) : t === tipo;
}

/** Busca el primer objeto Product (o ProductGroup) dentro de un bloque JSON-LD. */
export function buscarProductoLd(obj, profundidad = 0) {
  if (!obj || typeof obj !== 'object' || profundidad > 6) return null;
  if (Array.isArray(obj)) {
    for (const x of obj) {
      const r = buscarProductoLd(x, profundidad + 1);
      if (r) return r;
    }
    return null;
  }
  if (tieneTipo(obj, 'Product') || tieneTipo(obj, 'ProductGroup')) return obj;
  for (const clave of ['@graph', 'mainEntity', 'itemListElement', 'item']) {
    if (obj[clave]) {
      const r = buscarProductoLd(obj[clave], profundidad + 1);
      if (r) return r;
    }
  }
  return null;
}

export function todosLosProductosLd($) {
  const out = [];
  $('script[type="application/ld+json"]').each((_, s) => {
    const obj = parseJsonSeguro($(s).contents().text());
    juntarProductos(obj, out, 0);
  });
  return out;
}

function juntarProductos(obj, out, prof) {
  if (!obj || typeof obj !== 'object' || prof > 6) return;
  if (Array.isArray(obj)) return obj.forEach((x) => juntarProductos(x, out, prof + 1));
  if (tieneTipo(obj, 'Product') || tieneTipo(obj, 'ProductGroup')) {
    out.push(obj);
    return;
  }
  for (const clave of ['@graph', 'mainEntity', 'itemListElement', 'item']) if (obj[clave]) juntarProductos(obj[clave], out, prof + 1);
}

/** Saca precio, precio de lista, stock e imagen de un Product de JSON-LD. */
export function datosDeProductoLd(prod) {
  if (!prod) return null;
  let ofertas = prod.offers;
  if (!ofertas && Array.isArray(prod.hasVariant)) ofertas = prod.hasVariant.flatMap((v) => [].concat(v.offers || []));
  const lista = [].concat(ofertas || []).flatMap((o) => (tieneTipo(o, 'AggregateOffer') && o.offers ? [o, ...[].concat(o.offers)] : [o]));
  let precio = null;
  let antes = null;
  let stock = null;
  for (const o of lista) {
    if (!o) continue;
    const p = parsePrecio(o.price ?? o.lowPrice ?? o.priceSpecification?.price);
    if (p != null && (precio == null || p < precio)) precio = p;
    for (const spec of [].concat(o.priceSpecification || [])) {
      if (/ListPrice|StrikethroughPrice/i.test(String(spec?.priceType || ''))) {
        const a = parsePrecio(spec.price);
        if (a != null) antes = Math.max(antes || 0, a);
      }
    }
    if (o.availability) {
      const disp = /InStock|PreOrder|LimitedAvailability|OnlineOnly|PreSale/i.test(String(o.availability));
      stock = stock || disp;
    }
  }
  return {
    nombre: textoLimpio(prod.name),
    precio,
    antes,
    stock,
    img: primeraImagen(prod.image),
    sku: prod.sku || prod.productID || prod.productGroupID || null,
    url: lista.find((o) => o?.url)?.url || prod.url || null,
    pistas: [prod.category, typeof prod.brand === 'object' ? prod.brand?.name : prod.brand].filter(Boolean).join(' '),
  };
}

export function primeraImagen(img) {
  if (!img) return null;
  if (typeof img === 'string') return img;
  if (Array.isArray(img)) return primeraImagen(img[0]);
  return img.url || img.contentUrl || img['@id'] || null;
}

export function textoLimpio(t) {
  if (t == null) return '';
  return cheerio.load(`<p>${String(t)}</p>`)('p').text().replace(/\s+/g, ' ').trim();
}

export function absoluta(href, base) {
  if (!href) return null;
  try {
    if (href.startsWith('//')) return 'https:' + href;
    return new URL(href, base).toString();
  } catch {
    return null;
  }
}

/** Saca parámetros de seguimiento de una URL de producto para que sea estable entre corridas. */
export function limpiarUrl(url) {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) {
      if (/^(utm_|entry_path|srsltid|fbclid|gclid|variant|_pos|_sid|_ss|ref|sc)$/i.test(k) || k.startsWith('utm_')) u.searchParams.delete(k);
    }
    u.hash = '';
    return u.toString();
  } catch {
    return url;
  }
}

/** Pide a cada CDN una versión chica de la foto (500 px aprox.) para que la página cargue rápido. */
/**
 * Ícono de la tienda tal como lo publica su web (apple-touch-icon o el ícono más grande declarado).
 * Se usa chico, junto al nombre de la marca. Devuelve una dirección absoluta o null.
 */
export function iconoDeTienda(html, base) {
  const $ = cheerio.load(html || '');
  const candidatos = [];
  $('link[rel]').each((_, e) => {
    const rel = ($(e).attr('rel') || '').toLowerCase().split(/\s+/);
    const href = $(e).attr('href');
    if (!href || href.startsWith('data:')) return;
    const tam = Math.max(0, ...String($(e).attr('sizes') || '').split(/\s+/).map((s) => parseInt(s, 10) || 0));
    if (rel.includes('apple-touch-icon') || rel.includes('apple-touch-icon-precomposed')) candidatos.push({ href, puntos: 1000 + (tam || 180) });
    else if (rel.includes('icon')) candidatos.push({ href, puntos: tam || (/\.svg(\?|$)/i.test(href) ? 500 : 16) });
  });
  candidatos.sort((a, b) => b.puntos - a.puntos);
  for (const c of candidatos) {
    try {
      const u = new URL(c.href, base);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString().replace(/^http:/, 'https:');
    } catch {}
  }
  return null;
}

export function imagenChica(url) {
  if (!url) return null;
  let u = url.startsWith('//') ? 'https:' + url : url;
  try {
    if (/cdn\.shopify\.com|\/cdn\/shop\//.test(u)) {
      const x = new URL(u);
      x.searchParams.set('width', '600');
      return x.toString();
    }
    if (/mitiendanube\.com|tiendanube\.com|nuvemshop\.com/.test(u)) {
      return u.replace(/-(\d+)-(\d+)\.(webp|jpe?g|png|gif)(\?|$)/i, '-640-0.$3$4');
    }
    if (/vteximg\.com\.br|vtexassets\.com|\/arquivos\/ids\//.test(u)) {
      return u.replace(/(\/arquivos\/ids\/\d+)(-\d+-(\d+|auto))?\//, '$1-600-auto/');
    }
  } catch {
    return u;
  }
  return u;
}

/** Elige la URL más grande razonable de un srcset ("a.jpg 480w, b.jpg 640w"). */
export function desdeSrcset(srcset) {
  if (!srcset) return null;
  const partes = srcset
    .split(',')
    .map((p) => p.trim().split(/\s+/))
    .filter((p) => p[0]);
  if (!partes.length) return null;
  const conAncho = partes.map(([u, w]) => ({ u, w: parseInt(w, 10) || 0 }));
  conAncho.sort((a, b) => a.w - b.w);
  return (conAncho.find((x) => x.w >= 480) || conAncho[conAncho.length - 1]).u;
}

export function imagenDeElemento($, $el) {
  const img = $el.find('img').first();
  if (!img.length) return null;
  return (
    desdeSrcset(img.attr('data-srcset')) ||
    desdeSrcset(img.attr('srcset')) ||
    img.attr('data-src') ||
    img.attr('data-lazy') ||
    (img.attr('src') && !img.attr('src').startsWith('data:') ? img.attr('src') : null)
  );
}

/** Precios de tiendas Magento (data-price-amount) y microdatos (itemprop). */
export function preciosDeHtml($) {
  const num = (v) => parsePrecio(v);
  const final = num($('[data-price-type="finalPrice"]').first().attr('data-price-amount'));
  const viejo = num($('[data-price-type="oldPrice"]').first().attr('data-price-amount'));
  const micro = num($('[itemprop="price"]').first().attr('content') ?? $('[itemprop="price"]').first().text());
  return { precio: final ?? micro ?? null, antes: viejo ?? null };
}

/** Datos de páginas VTEX "legacy" (variable skuJson_0 con precios en centavos y talles). */
export function datosSkuJsonVtex(html) {
  const m = String(html).match(/var\s+skuJson_\d+\s*=\s*(\{[\s\S]*?\});\s*(?:CATALOG_SDK|<\/script>|var\s)/);
  if (!m) return null;
  const j = parseJsonSeguro(m[1]);
  if (!j || !Array.isArray(j.skus)) return null;
  const disponibles = j.skus.filter((s) => s.available);
  const pool = disponibles.length ? disponibles : j.skus;
  const mejor = pool.reduce((a, s) => (!a || (s.bestPrice > 0 && s.bestPrice < a.bestPrice) ? s : a), null);
  if (!mejor || !(mejor.bestPrice > 0)) return null;
  const talles = disponibles.flatMap((s) => Object.values(s.dimensions || {}));
  return {
    nombre: j.name,
    precio: mejor.bestPrice / 100,
    antes: mejor.listPrice > mejor.bestPrice ? mejor.listPrice / 100 : null,
    stock: disponibles.length > 0,
    img: mejor.image || null,
    talles,
  };
}
