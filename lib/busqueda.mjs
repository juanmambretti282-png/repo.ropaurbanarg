// Buscador: entiende qué prenda pedís ("buzo canguro negro" = categoría buzo + "canguro" + "negro")
// y devuelve sólo esa prenda, de todas las marcas, con sinónimos (hoodie = buzo, black = negro).
import {
  normalizar,
  raiz,
  clasificarTokens,
  categoriaDeToken,
  equivalentes,
  esGenerica,
  palabrasDeCategoria,
  PALABRAS_VACIAS,
  NOMBRE_CATEGORIA,
  CORTES,
  TELAS,
  COLORES,
  PARA,
  ordenarTalles,
} from './prendas.mjs';

export const RANGOS_PRECIO = [
  { id: 'r1', nombre: 'Hasta $30.000', min: 0, max: 30000 },
  { id: 'r2', nombre: '$30.000 a $60.000', min: 30000, max: 60000 },
  { id: 'r3', nombre: '$60.000 a $100.000', min: 60000, max: 100000 },
  { id: 'r4', nombre: '$100.000 a $200.000', min: 100000, max: 200000 },
  { id: 'r5', nombre: 'Más de $200.000', min: 200000, max: null },
];

/** Filtros que se eligen tocando un chip. Cada uno sabe leer su valor de un producto. */
export const FACETAS = {
  corte: { nombre: 'Corte', opciones: CORTES, valores: (p) => p.cortes || [] },
  para: { nombre: 'Para', opciones: PARA, valores: (p) => (p.para ? [p.para] : []) },
  talle: { nombre: 'Talle con stock', opciones: null, valores: (p) => p.talles || [] },
  tela: { nombre: 'Tela', opciones: TELAS, valores: (p) => p.telas || [] },
  color: { nombre: 'Color', opciones: COLORES, valores: (p) => p.colores || [] },
  precio: {
    nombre: 'Precio',
    opciones: RANGOS_PRECIO,
    valores: (p) => RANGOS_PRECIO.filter((r) => p.precio >= r.min && (r.max == null || p.precio < r.max)).map((r) => r.id),
  },
};

export { ORDENES } from './ordenes.mjs';

export function interpretar(q) {
  const tokens = normalizar(q)
    .split(' ')
    .filter(Boolean)
    .map(raiz)
    .filter((t) => !PALABRAS_VACIAS.has(t));
  const categoria = clasificarTokens(tokens);
  // Las palabras generales de la categoría ("buzo") ya están cubiertas; las específicas ("canguro") acotan.
  const resto = tokens.filter((t) => !categoria || categoriaDeToken(t) !== categoria || !esGenerica(t));
  return { tokens, categoria, resto, nombreCategoria: categoria ? NOMBRE_CATEGORIA[categoria] : null };
}

function armarFiltro({ categoria, resto }, { modo = 'todas' } = {}) {
  const palabrasCat = categoria ? new Set(palabrasDeCategoria(categoria)) : null;
  const grupos = resto.map((t) => ({ t, eq: equivalentes(t) }));
  return (p) => {
    if (categoria && p.cat !== categoria) {
      if (p.cat !== 'otro' || !p.tokens.some((x) => palabrasCat.has(x))) return false;
    }
    if (!grupos.length) return true;
    const coincide = ({ t, eq }) => p.tokens.some((x) => eq.has(x) || (t.length >= 3 && x.startsWith(t)));
    return modo === 'todas' ? grupos.every(coincide) : grupos.some(coincide);
  };
}

function ordenar(lista, orden) {
  const porStock = (a, b) => (b.stock ? 1 : 0) - (a.stock ? 1 : 0);
  const cmp = {
    'precio-asc': (a, b) => porStock(a, b) || a.precio - b.precio,
    'precio-desc': (a, b) => porStock(a, b) || b.precio - a.precio,
    descuento: (a, b) => porStock(a, b) || b.desc - a.desc || a.precio - b.precio,
    nuevos: (a, b) => porStock(a, b) || b.t - a.t || a.precio - b.precio,
  }[orden] || ((a, b) => porStock(a, b) || a.precio - b.precio);
  return lista.sort(cmp);
}

/**
 * @param productos lista ya filtrada por las marcas que eligió ver la persona
 * @param opciones { q, marca, oferta, sinStock, segmento, max, orden, cat }
 */
export function buscar(productos, opciones, marcaPorSlug) {
  const consulta = interpretar(opciones.q || '');
  if (opciones.cat && NOMBRE_CATEGORIA[opciones.cat]) {
    consulta.categoria = opciones.cat;
    consulta.nombreCategoria = NOMBRE_CATEGORIA[opciones.cat];
  }
  const base = productos.filter((p) => {
    if (opciones.marca && p.marca !== opciones.marca) return false;
    if (!opciones.sinStock && !p.stock) return false;
    if (opciones.oferta && !p.desc) return false;
    if (opciones.max && p.precio > opciones.max) return false;
    if (opciones.segmento && marcaPorSlug.get(p.marca)?.segmento !== opciones.segmento) return false;
    return true;
  });

  let previos = base.filter(armarFiltro(consulta));
  let parecidos = false;
  // Si pedir todas las palabras no trae nada, mostramos lo que coincide con alguna.
  if (!previos.length && consulta.resto.length > 1) {
    previos = base.filter(armarFiltro(consulta, { modo: 'alguna' }));
    parecidos = previos.length > 0;
  }
  const elegidas = facetasElegidas(opciones);
  const resultados = previos.filter((p) => cumpleFacetas(p, elegidas));
  return { consulta, resultados: ordenar(resultados, opciones.orden), parecidos, facetas: contarFacetas(previos, elegidas) };
}

function facetasElegidas(opciones) {
  const out = {};
  for (const k of Object.keys(FACETAS)) if (opciones[k]) out[k] = opciones[k];
  return out;
}

function cumpleFacetas(p, elegidas, salvo = null) {
  for (const [k, v] of Object.entries(elegidas)) {
    if (k === salvo) continue;
    if (!FACETAS[k].valores(p).includes(v)) return false;
  }
  return true;
}

/** Para cada filtro, cuántos resultados hay con cada opción (respetando los demás filtros elegidos). */
function contarFacetas(lista, elegidas) {
  const out = {};
  for (const [k, f] of Object.entries(FACETAS)) {
    const conteo = new Map();
    for (const p of lista) {
      if (!cumpleFacetas(p, elegidas, k)) continue;
      for (const v of f.valores(p)) conteo.set(v, (conteo.get(v) || 0) + 1);
    }
    let opciones;
    if (f.opciones) {
      opciones = f.opciones.filter((o) => conteo.get(o.id)).map((o) => ({ ...o, cantidad: conteo.get(o.id) }));
      if (k === 'corte' || k === 'tela' || k === 'color') opciones.sort((a, b) => b.cantidad - a.cantidad);
    } else {
      opciones = ordenarTalles([...conteo.keys()]).map((t) => ({ id: t, nombre: t, cantidad: conteo.get(t) }));
    }
    out[k] = opciones;
  }
  return out;
}

/** Agrupa por marca y ordena las marcas por su precio más bajo. */
export function agruparPorMarca(resultados, marcaPorSlug, orden) {
  const grupos = new Map();
  for (const p of resultados) {
    if (!grupos.has(p.marca)) grupos.set(p.marca, []);
    grupos.get(p.marca).push(p);
  }
  const lista = [...grupos].map(([slug, prods]) => {
    const conStock = prods.filter((p) => p.stock);
    const ref = conStock.length ? conStock : prods;
    return {
      marca: marcaPorSlug.get(slug),
      productos: prods,
      cantidad: prods.length,
      desde: Math.min(...ref.map((p) => p.precio)),
      maxDesc: Math.max(0, ...prods.map((p) => p.desc)),
    };
  });
  if (orden === 'precio-desc') return lista.sort((a, b) => b.desde - a.desde);
  if (orden === 'descuento') return lista.sort((a, b) => b.maxDesc - a.maxDesc || a.desde - b.desde);
  if (orden === 'nuevos') return lista.sort((a, b) => Math.max(...b.productos.map((p) => p.t)) - Math.max(...a.productos.map((p) => p.t)));
  return lista.sort((a, b) => a.desde - b.desde);
}

export function mediana(numeros) {
  if (!numeros.length) return null;
  const s = [...numeros].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

/** Si la búsqueda es el nombre de una marca, devolvemos esa marca para sugerir su página. */
export function marcaMencionada(q, marcas) {
  const n = ` ${normalizar(q)} `;
  if (n.trim().length < 3) return null;
  return (
    [...marcas]
      .sort((a, b) => b.nombre.length - a.nombre.length)
      .find((m) => {
        const nm = normalizar(m.nombre.replace(/\(.*?\)/g, ''));
        return nm.length >= 4 && n.includes(` ${nm} `);
      }) || null
  );
}
