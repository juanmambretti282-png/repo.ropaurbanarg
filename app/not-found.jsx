import Encabezado from '@/components/Encabezado';
import Pie from '@/components/Pie';
import NoEncontrada from '@/components/NoEncontrada';
import { cargarDatos } from '@/lib/datos.mjs';

export const metadata = { title: 'No encontramos esa página' };

// Direcciones que no son de ninguna sección: no pasan por /v/<selección>, así que acá va el encabezado completo.
export default async function NoEncontradaGlobal() {
  const datos = await cargarDatos();
  const total = datos.marcas.filter((m) => datos.conProductos.has(m.slug)).length;
  return (
    <>
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      <Encabezado visibles={total} total={total} />
      <main id="contenido" tabIndex={-1}>
        <NoEncontrada />
      </main>
      <Pie generado={datos.generado} ahora={Date.now()} />
    </>
  );
}
