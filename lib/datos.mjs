// Carga los datos que deja el robot en /data y los prepara para buscar y analizar.
// Se leen una sola vez por instancia del servidor (los archivos sólo cambian con cada deploy).
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { tokenizar } from './prendas.mjs';

const DIR = process.env.VIDRIERA_DATOS ? path.resolve(process.env.VIDRIERA_DATOS) : path.join(process.cwd(), 'data');
let promesa = null;

async function leerJson(nombre, porDefecto) {
  try {
    return JSON.parse(await readFile(path.join(DIR, nombre), 'utf8'));
  } catch {
    return porDefecto;
  }
}

/** Porcentaje de rebaja (0 si no hay). Cuenta el precio tachado de la tienda o una baja detectada por el robot. */
export function descuento(p) {
  const ref = p.antes || p.bajo;
  if (!ref || ref <= p.precio) return 0;
  const pct = Math.round((1 - p.precio / ref) * 100);
  return pct >= 5 && pct <= 90 ? pct : 0;
}

async function leerTodo() {
  const [marcas, prod, resumen, manuales] = await Promise.all([
    leerJson('marcas.json', []),
    leerJson('productos.json', { productos: [] }),
    leerJson('resumen.json', { marcas: {} }),
    leerJson('drops-manuales.json', []),
  ]);
  const marcaPorSlug = new Map(marcas.map((m) => [m.slug, m]));
  const productos = [];
  for (const p of prod.productos || []) {
    if (!marcaPorSlug.has(p.marca)) continue;
    productos.push({ ...p, desc: descuento(p), tokens: tokenizar(p.nombre), t: p.visto ? Date.parse(p.visto) : 0 });
  }
  return {
    marcas,
    marcaPorSlug,
    productos,
    resumen: { marcas: {}, ...resumen },
    manuales: Array.isArray(manuales) ? manuales : [],
    generado: prod.generado || resumen.generado || null,
  };
}

export function cargarDatos() {
  if (!promesa) {
    promesa = leerTodo().catch((e) => {
      promesa = null;
      throw e;
    });
  }
  return promesa;
}
