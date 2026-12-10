// Qué marcas eligió ocultar cada persona.
//
// La elección viaja en una cookie con un código corto. next.config.mjs lee esa cookie y reescribe cada
// pedido a /v/<código>/...: así cada combinación de marcas es una página distinta que Vercel puede guardar
// armada, y quien no ocultó nada recibe la versión /v/todas, que se arma una sola vez por actualización.
//
// El código es un mapa de bits en hexadecimal, en el orden de data/marcas.json: el bit i dice si la marca i
// está oculta. Las marcas nuevas se agregan al final de ese archivo, así que los códigos viejos siguen valiendo.

export const COOKIE_SELECCION = 'vidriera_sel';
/** Cookie del formato anterior (lista de slugs). Se convierte al código nuevo la primera vez que se ve. */
export const COOKIE_VIEJA = 'vidriera_ocultas';
export const SIN_FILTRO = 'todas';
/** Lo que acepta next.config.mjs al leer la cookie. Sin ceros al final: cada selección tiene un solo código. */
export const PATRON_CODIGO = '[0-9a-f]{0,63}[1-9a-f]';

const CODIGO = new RegExp(`^${PATRON_CODIGO}$`);

/** Convierte un conjunto de slugs ocultos en el código de la ruta. `slugs` va en el orden de data/marcas.json. */
export function codificar(ocultas, slugs) {
  let hex = '';
  for (let i = 0; i < slugs.length; i += 4) {
    let n = 0;
    for (let b = 0; b < 4; b++) if (ocultas.has(slugs[i + b])) n |= 1 << b;
    hex += n.toString(16);
  }
  return hex.replace(/0+$/, '') || SIN_FILTRO;
}

/** Devuelve el conjunto de slugs ocultos, o null si el código no es válido para esta lista de marcas. */
export function decodificar(codigo, slugs) {
  if (codigo === SIN_FILTRO) return new Set();
  if (typeof codigo !== 'string' || !CODIGO.test(codigo) || codigo.length > Math.ceil(slugs.length / 4)) return null;
  const ocultas = new Set();
  for (let i = 0; i < codigo.length; i++) {
    const n = parseInt(codigo[i], 16);
    for (let b = 0; b < 4; b++) {
      if (!(n & (1 << b))) continue;
      const slug = slugs[i * 4 + b];
      if (!slug) return null;
      ocultas.add(slug);
    }
  }
  return ocultas;
}

/** Datos filtrados según las marcas ocultas. */
export function filtrarDatos(datos, ocultas) {
  if (!ocultas.size) return { ...datos, ocultas, marcasVisibles: datos.marcas };
  return {
    ...datos,
    ocultas,
    marcasVisibles: datos.marcas.filter((m) => !ocultas.has(m.slug)),
    productos: datos.productos.filter((p) => !ocultas.has(p.marca)),
  };
}

/** Lee la cookie del formato anterior: slugs separados por comas, codificados para URL. */
export function leerCookieVieja(valor) {
  let texto = valor || '';
  try {
    texto = decodeURIComponent(texto);
  } catch {}
  return texto.split(',').filter(Boolean);
}
