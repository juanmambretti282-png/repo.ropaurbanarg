// Shopify publica el catálogo en /products.json (250 productos por página).
import { pedirJson } from '../http.mjs';
import { parsePrecio } from '../extraer.mjs';
import { normalizarTalle } from '../../lib/prendas.mjs';

export async function leerShopify(base, { max, señal }) {
  const productos = [];
  for (let pagina = 1; pagina <= Math.ceil(max / 250) + 1; pagina++) {
    const r = await pedirJson(`${base}/products.json?limit=250&page=${pagina}`, { señal });
    const lista = r.datos?.products;
    if (!r.ok || !Array.isArray(lista)) {
      if (pagina === 1) throw new Error(`Shopify no devolvió el catálogo (${r.status || r.error})`);
      break;
    }
    if (!lista.length) break;
    for (const p of lista) {
      const prod = convertirShopify(p, base);
      if (prod) productos.push(prod);
    }
    if (lista.length < 250 || productos.length >= max) break;
  }
  return productos;
}

export function convertirShopify(p, base) {
  const variantes = Array.isArray(p.variants) ? p.variants : [];
  const disponibles = variantes.filter((v) => v.available !== false);
  const pool = disponibles.length ? disponibles : variantes;
  let mejor = null;
  for (const v of pool) {
    const precio = parsePrecio(v.price);
    if (precio == null) continue;
    if (!mejor || precio < mejor.precio) mejor = { precio, antes: parsePrecio(v.compare_at_price) };
  }
  if (!mejor) return null;
  const tags = Array.isArray(p.tags) ? p.tags : String(p.tags || '').split(',');
  // Talles con stock: la opción que se llama Talle/Size, o cualquier opción cuyos valores parezcan talles.
  const opciones = Array.isArray(p.options) ? p.options : [];
  let idx = opciones.findIndex((o) => /talle|talla|size|tama/i.test(o?.name || ''));
  const talles = [];
  for (const v of disponibles) {
    const valores = idx >= 0 ? [v[`option${idx + 1}`]] : [v.option1, v.option2, v.option3];
    for (const val of valores) {
      const t = normalizarTalle(val);
      if (t) talles.push(t);
    }
  }
  return {
    idPlataforma: String(p.id),
    nombre: p.title,
    url: `${base}/products/${p.handle}`,
    img: p.images?.[0]?.src || p.image?.src || null,
    precio: mejor.precio,
    antes: mejor.antes,
    stock: variantes.some((v) => v.available === true) || (variantes.length > 0 && variantes.every((v) => v.available === undefined)),
    fecha: p.published_at || p.created_at || null,
    pistas: [p.product_type, ...tags].filter(Boolean).join(' '),
    talles: [...new Set(talles)],
    preventa: tags.some((t) => /pre-?venta|pre-?order|proximamente|próximamente|coming.?soon/i.test(t)),
  };
}
