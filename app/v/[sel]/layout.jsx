import Encabezado from '@/components/Encabezado';
import Pie from '@/components/Pie';
import MigrarSeleccion from '@/components/MigrarSeleccion';
import { cargarVista } from '@/lib/vista.mjs';
import { SIN_FILTRO } from '@/lib/seleccion.mjs';

// Las páginas se arman al publicar y Vercel las guarda. Cada hora se rehacen para que los plazos
// ("nuevo esta semana", drops que ya pasaron) no queden atrasados entre una actualización del robot y la otra.
export const revalidate = 3600;

// La versión sin marcas ocultas se arma al publicar; las demás combinaciones, la primera vez que alguien las pide.
export function generateStaticParams() {
  return [{ sel: SIN_FILTRO }];
}

export default async function LayoutSitio({ children, params }) {
  const { datos, ocultas } = await cargarVista(params);
  // Se cuentan las marcas que tienen productos cargados (no las que fallaron o venden sólo por Instagram).
  const conProductos = datos.marcas.filter((m) => datos.conProductos.has(m.slug));
  const visibles = conProductos.filter((m) => !ocultas.has(m.slug)).length;
  return (
    <>
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      <Encabezado visibles={visibles} total={conProductos.length} />
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
      <Pie generado={datos.generado} ahora={Date.now()} />
      <MigrarSeleccion />
    </>
  );
}
