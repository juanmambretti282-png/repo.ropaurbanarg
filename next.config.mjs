import { COOKIE_SELECCION, PATRON_CODIGO, SIN_FILTRO } from './lib/seleccion.mjs';

// Secciones del sitio. Cada una vive en app/v/[sel]/...: la dirección pública no cambia, y la cookie de marcas
// ocultas elige qué versión se sirve. Sin cookie se sirve /v/todas, que Vercel guarda armada.
const SECCIONES = ['/', '/buscar', '/drops', '/descuentos', '/marcas', '/marcas/:slug', '/como-funciona'];
const conSeleccion = { type: 'cookie', key: COOKIE_SELECCION, value: `(?<sel>${PATRON_CODIGO})` };

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Los datos se leen del disco en el servidor: hay que incluirlos en las funciones de Vercel.
  outputFileTracingIncludes: {
    '/**': ['./data/marcas.json', './data/productos.json', './data/resumen.json', './data/drops-manuales.json'],
  },
  outputFileTracingExcludes: {
    '/**': ['./data/historial.json', './scraper/**'],
  },
  async rewrites() {
    return {
      // Antes de buscar archivos: la primera regla que coincide cambia la ruta y las siguientes ya no aplican.
      beforeFiles: SECCIONES.flatMap((ruta) => {
        const resto = ruta === '/' ? '' : ruta;
        return [
          { source: ruta, has: [conSeleccion], destination: `/v/:sel${resto}` },
          { source: ruta, destination: `/v/${SIN_FILTRO}${resto}` },
        ];
      }),
    };
  },
};

export default nextConfig;
