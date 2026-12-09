import '@fontsource-variable/host-grotesk';
import './globals.css';
import Encabezado from '@/components/Encabezado';
import Pie from '@/components/Pie';
import { cargarDatos } from '@/lib/datos.mjs';
import { marcasOcultas } from '@/lib/seleccion.mjs';
import { SITIO } from '@/lib/sitio.mjs';

const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;

// La descripción dice cuántas marcas se pueden buscar hoy, igual que la portada.
export async function generateMetadata() {
  const datos = await cargarDatos();
  const descripcion = SITIO.descripcion(datos.conProductos.size || datos.marcas.length);
  return {
    metadataBase: new URL(dominio ? `https://${dominio}` : 'http://localhost:3000'),
    title: { default: `${SITIO.nombre} · ${SITIO.bajada}`, template: `%s · ${SITIO.nombre}` },
    description: descripcion,
    openGraph: {
      title: `${SITIO.nombre} · ${SITIO.bajada}`,
      description: descripcion,
      images: [{ url: '/og.png', width: 1200, height: 630, alt: `${SITIO.nombre}: ${SITIO.bajada}` }],
      locale: 'es_AR',
      type: 'website',
      siteName: SITIO.nombre,
    },
    twitter: { card: 'summary_large_image' },
  };
}

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#141414' },
  ],
};

export default async function Layout({ children }) {
  const datos = await cargarDatos();
  const ocultas = await marcasOcultas();
  // Se cuentan las marcas que tienen productos cargados (no las que fallaron o venden sólo por Instagram).
  const conProductos = datos.marcas.filter((m) => datos.conProductos.has(m.slug));
  const visibles = conProductos.filter((m) => !ocultas.has(m.slug)).length;
  return (
    <html lang="es-AR">
      <body>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <Encabezado visibles={visibles} total={conProductos.length} />
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <Pie generado={datos.generado} />
      </body>
    </html>
  );
}
