// Cada tienda escribe los nombres a su manera ("REMERA OVERSIZE BROSS", "OUTLET · Hoodie", "Shorts [ Mega ]").
// Acá se los lleva a una forma pareja para mostrarlos juntos. El buscador sigue usando el nombre original.

// Palabras que van en minúscula dentro de un nombre (salvo al principio).
const MENORES = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'o', 'u', 'con', 'en', 'para', 'por', 'a', 'al', 'sin', 'x']);

// Siglas y talles que se dejan en mayúscula.
const SIGLAS = new Set([
  'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XXXXL', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII',
  'USA', 'UK', 'NY', 'NYC', 'NBA', 'NFL', 'MLB', 'DTF', 'OG', 'TV', 'DJ', 'PVC', 'UV', 'BA', 'ARG', 'AFA', 'GNZ', 'MX', 'CDMX',
]);

const OUTLET = /^\s*outlet\s*[·•|:\-–—]\s*/i;
const CORCHETES = /\[\s*([^\]]*?)\s*\]/g;

/** true si el texto está casi todo en mayúsculas (y tiene letras suficientes como para que importe). */
export function enMayusculas(texto) {
  const letras = texto.match(/\p{L}/gu) || [];
  if (letras.length < 4) return false;
  const mayus = letras.filter((c) => c !== c.toLowerCase()).length;
  return mayus / letras.length >= 0.8;
}

function capitalizar(parte) {
  // "willy's" → "Willy's"; "t-shirt" → "T-Shirt"; "(world" → "(World"
  return parte.replace(/(^|[-/(“"'¿¡])(\p{L})/gu, (m, antes, letra, pos) => (antes === "'" && pos > 0 ? m : antes + letra.toUpperCase()));
}

function aTitulo(texto) {
  const palabras = texto.split(/(\s+)/);
  let primera = true;
  return palabras
    .map((pal) => {
      if (!pal.trim()) return pal;
      const nucleo = pal.replace(/[^\p{L}\p{N}]/gu, '');
      let salida;
      if (SIGLAS.has(nucleo)) salida = pal;
      else if (/\p{N}/u.test(nucleo) && /\p{L}/u.test(nucleo)) salida = pal; // códigos como SS24 o V2
      else {
        const minus = pal.toLowerCase();
        salida = !primera && MENORES.has(nucleo.toLowerCase()) ? minus : capitalizar(minus);
      }
      if (nucleo) primera = false;
      return salida;
    })
    .join('');
}

/** Devuelve el nombre para mostrar y si el producto viene marcado como outlet. */
export function limpiarNombre(original) {
  let nombre = String(original || '').replace(/\s+/g, ' ').trim();
  let outlet = false;
  if (OUTLET.test(nombre)) {
    outlet = true;
    nombre = nombre.replace(OUTLET, '');
  }
  nombre = nombre.replace(CORCHETES, '$1').replace(/\s+/g, ' ').trim();
  if (enMayusculas(nombre)) nombre = aTitulo(nombre);
  // Primera letra en mayúscula ("remera lisa" → "Remera lisa").
  nombre = nombre.replace(/^(\P{L}*)(\p{L})/u, (m, antes, letra) => antes + letra.toUpperCase());
  return { nombre: nombre || String(original || '').trim(), outlet };
}

/** Saca de una lista los productos que repiten nombre dentro de la misma marca (suelen ser variantes de color). */
export function sinRepetidos(lista) {
  const vistos = new Set();
  return lista.filter((p) => {
    const clave = `${p.marca}|${p.nombre.toLowerCase().replace(/\s+/g, ' ').trim()}`;
    if (vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });
}
