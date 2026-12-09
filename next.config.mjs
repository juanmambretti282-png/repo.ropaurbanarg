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
};

export default nextConfig;
