// WooCommerce (WordPress) expone la "Store API" pública en /wp-json/wc/store.
import { pedirJson } from '../http.mjs';
import { textoLimpio } from '../extraer.mjs';
import { normalizarTalle } from '../../lib/prendas.mjs';

export async function leerWooCommerce(base, { max, señal }) {
  const rutas = ['/wp-json/wc/store/v1/products', '/wp-json/wc/store/products'];
  for (const ruta of rutas) {
    const productos = [];
    for (let pagina = 1; pagina <= Math.ceil(max / 100) + 1; pagina++) {
      const r = await pedirJson(`${base}${ruta}?per_page=100&page=${pagina}&orderby=date&order=desc`, { señal });
      if (!r.ok || !Array.isArray(r.datos)) break;
      if (!r.datos.length) break;
      for (const p of r.datos) {
        const prod = convertirWoo(p);
        if (prod) productos.push(prod);
      }
      if (r.datos.length < 100 || productos.length >= max) break;
    }
    if (productos.length) return productos;
  }
  throw new Error('WooCommerce no devolvió productos');
}

export function convertirWoo(p) {
  const pr = p.prices || {};
  const div = 10 ** (pr.currency_minor_unit ?? 2);
  const precio = Number(pr.price) / div;
  const regular = Number(pr.regular_price) / div;
  if (!(precio > 0)) return null;
  return {
    idPlataforma: String(p.id),
    nombre: textoLimpio(p.name),
    url: p.permalink,
    img: p.images?.[0]?.src || p.images?.[0]?.thumbnail || null,
    precio,
    antes: regular > precio ? regular : null,
    stock: p.is_in_stock !== false,
    fecha: null,
    pistas: (p.categories || []).map((c) => c.name).join(' '),
    talles: [
      ...new Set(
        (p.attributes || [])
          .filter((a) => /talle|talla|size|tama/i.test(a?.name || ''))
          .flatMap((a) => (a.terms || []).map((t) => normalizarTalle(t?.name)))
          .filter(Boolean),
      ),
    ],
    preventa: /pre-?venta|pre-?order/i.test(p.name || ''),
  };
}
