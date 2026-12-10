// Cálculos para las secciones de drops y descuentos.
import { sinRepetidos } from './nombres.mjs';

const DIA = 86400e3;

/**
 * Drops que ya salieron: marcas con 3 o más productos nuevos en los últimos `dias`.
 * Un producto es "nuevo" según la fecha de publicación de la tienda o según cuándo lo vio el robot por primera vez.
 */
export function dropsRecientes(productos, marcaPorSlug, { dias = 10, ahora = Date.now(), minimo = 3 } = {}) {
  const desde = ahora - dias * DIA;
  const porMarca = new Map();
  for (const p of productos) {
    if (!p.t || p.t < desde || p.t > ahora + DIA) continue;
    if (!porMarca.has(p.marca)) porMarca.set(p.marca, []);
    porMarca.get(p.marca).push(p);
  }
  const eventos = [];
  for (const [slug, todos] of porMarca) {
    // Las variantes de color con el mismo nombre cuentan como un solo producto.
    const lista = sinRepetidos(todos.sort((a, b) => b.t - a.t));
    if (lista.length < minimo) continue;
    eventos.push({
      marca: marcaPorSlug.get(slug),
      cantidad: lista.length,
      ultimo: lista[0].t,
      primero: lista[lista.length - 1].t,
      productos: lista,
    });
  }
  return eventos.sort((a, b) => b.ultimo - a.ultimo);
}

export function productosNuevos(productos, { dias = 7, ahora = Date.now() } = {}) {
  const desde = ahora - dias * DIA;
  return sinRepetidos(productos.filter((p) => p.t && p.t >= desde && p.t <= ahora + DIA).sort((a, b) => b.t - a.t));
}

const ORDEN_TIPO = { manual: 0, 'tienda-cerrada': 1, 'cuenta-regresiva': 2, anuncio: 3, preventa: 4 };

// Restos de cuentas regresivas copiados de la web ("00 Horas : 00 Min : 00 Seg").
const RELOJ = /(?:\b\d{1,3}\s*(?:d[ií]as?|days?|horas?|hours?|hrs?|hs|h|min(?:utos)?|mins?|m|seg(?:undos)?|secs?|s)\b\s*[:|-]?\s*){2,}/gi;

/** Limpia el texto de un aviso tal como lo copió el robot de la web de la marca. */
export function limpiarAviso(texto) {
  return String(texto || '')
    .replace(RELOJ, ' ')
    .replace(/\s*·\s*(?:·\s*)+/g, ' · ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s·:|-]+|[\s·:|-]+$/g, '')
    .trim();
}

/** Deja un solo aviso por marca y tipo (el primero de la lista ya ordenada). Los cargados a mano se respetan todos. */
function unoPorMarca(lista) {
  const vistos = new Set();
  return lista.filter((s) => {
    if (s.tipo === 'manual') return true;
    const clave = `${s.marca.slug}|${s.tipo}`;
    if (vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });
}
const CODIGO = /[<>{}]|=["']/;
const MAX_ADELANTE = 60 * DIA;

function todasLasSenales({ resumen, manuales, marcaPorSlug }, { ahora, visibles }) {
  const lista = [];
  for (const m of manuales) {
    const marca = marcaPorSlug.get(m.marca);
    if (!marca || (visibles && !visibles.has(marca.slug))) continue;
    const fecha = m.fecha ? Date.parse(m.fecha) : null;
    if (fecha && fecha < ahora - 12 * 3600e3) continue; // ya pasó
    lista.push({ marca, tipo: 'manual', texto: m.titulo || 'Nuevo drop', detalle: m.nota || null, fecha: fecha || null, fuente: m.fuente || null, aproximada: false });
  }
  for (const [slug, r] of Object.entries(resumen.marcas || {})) {
    const marca = marcaPorSlug.get(slug);
    if (!marca || (visibles && !visibles.has(slug))) continue;
    for (const s of r.senales || []) {
      if (!s.texto || CODIGO.test(s.texto)) continue;
      const texto = limpiarAviso(s.texto);
      if (!texto) continue;
      let fecha = s.fecha ? Date.parse(s.fecha) : null;
      if (fecha && fecha < ahora - 12 * 3600e3) continue;
      if (fecha && fecha > ahora + MAX_ADELANTE) fecha = null; // fechas muy lejanas suelen ser lecturas erróneas
      lista.push({ marca, tipo: s.tipo, texto, fecha, aproximada: Boolean(s.aproximada), fuente: r.url || marca.url });
    }
  }
  return lista;
}

/**
 * Drops que se vienen: los cargados a mano y las señales del robot que tienen fecha, más tiendas cerradas
 * con contraseña y preventas. Los avisos sin fecha ("nueva colección") van aparte, en avisosSinFecha.
 */
export function proximosDrops(datos, { ahora = Date.now(), visibles = null } = {}) {
  return unoPorMarca(
    todasLasSenales(datos, { ahora, visibles })
      .filter((s) => s.tipo === 'manual' || s.tipo === 'tienda-cerrada' || s.tipo === 'preventa' || s.fecha)
      .sort((a, b) => {
        if (a.fecha && b.fecha) return a.fecha - b.fecha;
        if (a.fecha) return -1;
        if (b.fecha) return 1;
        return (ORDEN_TIPO[a.tipo] ?? 9) - (ORDEN_TIPO[b.tipo] ?? 9);
      }),
  );
}

export function avisosSinFecha(datos, { ahora = Date.now(), visibles = null } = {}) {
  return unoPorMarca(todasLasSenales(datos, { ahora, visibles }).filter((s) => s.tipo === 'anuncio' && !s.fecha));
}

/** Productos para mostrar arriba de todo: lo más nuevo con foto, uno por marca. */
export function vitrina(productos, { cantidad = 6, ahora = Date.now() } = {}) {
  const conFoto = productos.filter((p) => p.img && p.stock);
  const nuevos = conFoto.filter((p) => p.t && p.t > ahora - 14 * DIA).sort((a, b) => b.t - a.t);
  const rebajados = conFoto.filter((p) => p.desc >= 20).sort((a, b) => b.desc - a.desc);
  const elegidos = [];
  const marcas = new Set();
  for (const p of [...nuevos, ...rebajados, ...conFoto]) {
    if (marcas.has(p.marca)) continue;
    marcas.add(p.marca);
    elegidos.push(p);
    if (elegidos.length >= cantidad) break;
  }
  return elegidos;
}

/** Limita cuántos productos de una misma marca aparecen en una lista. */
export function variado(lista, porMarca = 2) {
  const cuenta = new Map();
  return lista.filter((p) => {
    const n = (cuenta.get(p.marca) || 0) + 1;
    cuenta.set(p.marca, n);
    return n <= porMarca;
  });
}

/**
 * Ranking de marcas con descuentos llamativos. Combina:
 * descuento promedio de lo rebajado (40 %), qué parte del catálogo está rebajada (25 %),
 * rebaja máxima (20 %) y el % de la promo general que muestra la portada (15 %).
 */
export function rankingDescuentos({ productos, marcas, resumen }) {
  const porMarca = new Map(marcas.map((m) => [m.slug, []]));
  for (const p of productos) if (p.stock && porMarca.has(p.marca)) porMarca.get(p.marca).push(p);
  const filas = [];
  for (const marca of marcas) {
    const lista = porMarca.get(marca.slug) || [];
    const rebajados = lista.filter((p) => p.desc > 0).sort((a, b) => b.desc - a.desc);
    const promos = resumen.marcas?.[marca.slug]?.promos || [];
    const banner = Math.max(0, ...promos.filter((x) => x.tipo === 'general' && x.porcentaje).map((x) => x.porcentaje));
    const pago = promos.filter((x) => x.tipo === 'medio-de-pago').sort((a, b) => b.porcentaje - a.porcentaje)[0] || null;
    if (rebajados.length < 3 && banner < 10) continue;
    const promedio = rebajados.length ? Math.round(rebajados.reduce((s, p) => s + p.desc, 0) / rebajados.length) : 0;
    const maximo = rebajados[0]?.desc || 0;
    const parte = lista.length ? rebajados.length / lista.length : 0;
    const puntaje = 0.4 * promedio + 0.25 * parte * 100 + 0.2 * maximo + 0.15 * banner;
    filas.push({
      marca,
      enOferta: rebajados.length,
      total: lista.length,
      parte,
      promedio,
      maximo,
      banner,
      promoTexto: promos.find((x) => x.tipo === 'general' || x.tipo === 'evento')?.texto || null,
      pago,
      puntaje,
      destacados: sinRepetidos(rebajados).slice(0, 4),
    });
  }
  return filas.sort((a, b) => b.puntaje - a.puntaje);
}

export function estadisticas({ productos, marcas, resumen }, ahora = Date.now()) {
  const leidas = new Set(productos.map((p) => p.marca)).size;
  return {
    productos: productos.length,
    enStock: productos.filter((p) => p.stock).length,
    enOferta: productos.filter((p) => p.stock && p.desc > 0).length,
    nuevos: productos.filter((p) => p.t && p.t > ahora - 7 * DIA).length,
    marcas: marcas.length,
    leidas,
  };
}

/**
 * Slugs que aparecen una sola vez entre todas las listas. Sólo esas marcas pueden "viajar" a su página
 * (components/Viaja.jsx): una transición con nombre no puede estar dos veces en la misma página.
 */
export function marcasUnaVez(...listas) {
  const cuenta = new Map();
  for (const lista of listas) for (const slug of lista) cuenta.set(slug, (cuenta.get(slug) || 0) + 1);
  return new Set([...cuenta].filter(([, n]) => n === 1).map(([slug]) => slug));
}
