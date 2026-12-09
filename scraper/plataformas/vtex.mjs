// VTEX tiene una API pública de catálogo, ordenable por fecha de lanzamiento.
// Muchas tiendas VTEX la bloquean en robots.txt: en ese caso el robot pasa al lector genérico.
import { pedirJson } from '../http.mjs';
import { absoluta } from '../extraer.mjs';
import { normalizarTalle } from '../../lib/prendas.mjs';

export async function leerVtex(base, { max, señal }) {
  const productos = [];
  for (let desde = 0; desde < Math.min(max, 2500); desde += 50) {
    const url = `${base}/api/catalog_system/pub/products/search?_from=${desde}&_to=${desde + 49}&O=OrderByReleaseDateDESC`;
    const r = await pedirJson(url, { señal });
    if (!r.ok || !Array.isArray(r.datos)) {
      if (desde === 0) throw new Error(`VTEX no devolvió el catálogo (${r.status || r.error})`);
      break;
    }
    if (!r.datos.length) break;
    for (const p of r.datos) {
      const prod = convertirVtex(p, base);
      if (prod) productos.push(prod);
    }
    if (r.datos.length < 50) break;
  }
  return productos;
}

export function convertirVtex(p, base) {
  let precio = null;
  let antes = null;
  let stock = false;
  let img = null;
  const talles = [];
  for (const item of p.items || []) {
    if (!img) img = item.images?.[0]?.imageUrl || null;
    const hayStock = (item.sellers || []).some((s) => (s.commertialOffer?.AvailableQuantity || 0) > 0);
    if (hayStock) {
      const vars = Array.isArray(item.variations) ? item.variations : [];
      const candidatos = vars.flatMap((v) => (typeof v === 'string' ? item[v] || [] : v?.values || []));
      if (!candidatos.length) candidatos.push(String(item.name || '').split(/[-/]/).pop());
      for (const c of candidatos) {
        const t = normalizarTalle(c);
        if (t) talles.push(t);
      }
    }
    for (const seller of item.sellers || []) {
      const o = seller.commertialOffer || {};
      const disponible = (o.AvailableQuantity || 0) > 0 || o.IsAvailable === true;
      if (!(o.Price > 0)) continue;
      // Preferimos el precio de un ítem con stock.
      if (precio == null || (disponible && !stock) || (disponible === stock && o.Price < precio)) {
        precio = o.Price;
        const lista = Math.max(o.ListPrice || 0, o.PriceWithoutDiscount || 0);
        antes = lista > o.Price ? lista : null;
      }
      if (disponible) stock = true;
    }
  }
  if (precio == null) return null;
  return {
    idPlataforma: String(p.productId),
    nombre: p.productName,
    url: absoluta(p.link || `/${p.linkText}/p`, base),
    img,
    precio,
    antes,
    stock,
    fecha: p.releaseDate || null,
    pistas: [...(p.categories || []), p.brand].filter(Boolean).join(' '),
    talles: [...new Set(talles)],
    preventa: /pre-?venta|pre-?order/i.test(p.productName || ''),
  };
}
