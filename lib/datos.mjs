// Carga los datos que deja el robot en /data y los prepara para buscar y analizar.
// Se leen una sola vez por instancia del servidor (los archivos sólo cambian con cada deploy).
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { tokenizar, clasificar, atributos, paraQuien, esRopa, ordenarTalles } from './prendas.mjs';
import { limpiarNombre } from './nombres.mjs';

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

/** Completa un producto guardado con lo que necesita el buscador (categoría al día, corte, tela, color, para quién). */
export function prepararProducto(p, marca) {
  // Se vuelve a clasificar con el vocabulario actual, salvo que el robot ya haya usado las categorías de la tienda.
  const cat = p.cat && p.cat !== 'otro' ? p.cat : clasificar(p.nombre);
  if (!esRopa(p.nombre, cat)) return null;
  const { cortes, telas, colores } = atributos(p.nombre);
  let ruta = '';
  try {
    ruta = new URL(p.url).pathname;
  } catch {}
  // El nombre se muestra limpio; el buscador usa el original (así "outlet" sigue encontrando esos productos).
  const { nombre, outlet } = limpiarNombre(p.nombre);
  return {
    ...p,
    nombre,
    outlet,
    cat,
    cortes,
    telas,
    colores,
    para: p.para || paraQuien(`${p.nombre} ${ruta}`) || marca?.para || null,
    talles: p.talles?.length ? ordenarTalles(p.talles) : [],
    desc: descuento(p),
    tokens: tokenizar(p.nombre),
    t: p.visto ? Date.parse(p.visto) : 0,
  };
}

async function leerTodo() {
  const [marcasCrudas, prod, resumen, manuales] = await Promise.all([
    leerJson('marcas.json', []),
    leerJson('productos.json', { productos: [] }),
    leerJson('resumen.json', { marcas: {} }),
    leerJson('drops-manuales.json', []),
  ]);
  // Cada marca lleva el ícono de su web, si el robot lo encontró.
  const marcas = (Array.isArray(marcasCrudas) ? marcasCrudas : []).map((m) => ({ ...m, icono: resumen.marcas?.[m.slug]?.icono || null }));
  const marcaPorSlug = new Map(marcas.map((m) => [m.slug, m]));
  const productos = [];
  const conProductos = new Set();
  for (const p of prod.productos || []) {
    const marca = marcaPorSlug.get(p.marca);
    if (!marca) continue;
    const listo = prepararProducto(p, marca);
    if (!listo) continue;
    productos.push(listo);
    conProductos.add(p.marca);
  }
  return {
    marcas,
    marcaPorSlug,
    productos,
    conProductos,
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
