import Link from 'next/link';
import SelectorMarcas from '@/components/SelectorMarcas';
import Estado from '@/components/Estado';
import { cargarVista } from '@/lib/vista.mjs';
import Hace from '@/components/Hace';
import { NombreViaja } from '@/components/Viaja';
import { NOMBRE_PLATAFORMA, numero } from '@/lib/formato.mjs';

export const metadata = { title: 'Marcas', description: 'Elegí de qué marcas ver productos y mirá el estado de cada tienda.' };

function claseEstado(r) {
  if (!r) return { texto: '', clase: '' };
  if (r.estado === 'ok') return { texto: '', clase: '' };
  if (r.datosAnteriores) return { texto: 'Datos anteriores', clase: 'estado-aviso' };
  if (r.estado === 'sin-tienda') return { texto: 'Sin tienda web', clase: 'estado-neutro' };
  return { texto: 'No se pudo leer', clase: 'estado-error' };
}

export default async function Marcas({ params }) {
  const ahora = Date.now();
  const { datos, ocultas } = await cargarVista(params);
  const estados = {};
  for (const m of datos.marcas) {
    const r = datos.resumen.marcas?.[m.slug];
    estados[m.slug] = { ...claseEstado(r), productos: r?.productos || 0 };
  }
  const ordenadas = [...datos.marcas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  return (
    <div className="contenedor">
      <div className="cabeza-pagina">
        <h1>Marcas</h1>
        <p>
          Elegí de qué marcas querés ver productos. Se guarda en este navegador y vale para el buscador, los drops y los descuentos.
        </p>
      </div>

      <SelectorMarcas marcas={ordenadas.map(({ slug, nombre, segmento }) => ({ slug, nombre, segmento }))} ocultasIniciales={[...ocultas]} estados={estados} />

      <section className="seccion" id="estado" aria-labelledby="estado-titulo">
        <div className="seccion-cabeza">
          <div>
            <h2 id="estado-titulo">Estado de cada tienda</h2>
            <p>Qué pasó en la última lectura. Si una tienda falla, se siguen mostrando sus productos de la lectura anterior durante unos días.</p>
          </div>
        </div>
        <div className="tabla-envoltura">
          <table>
            <caption className="visualmente-oculto">Estado de lectura de cada tienda</caption>
            <thead>
              <tr>
                <th scope="col">Marca</th>
                <th scope="col">Estado</th>
                <th scope="col" className="num">
                  Productos
                </th>
                <th scope="col">Plataforma</th>
                <th scope="col">Última lectura buena</th>
                <th scope="col">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {ordenadas.map((m) => {
                const r = datos.resumen.marcas?.[m.slug];
                return (
                  <tr key={m.slug}>
                    <th scope="row">
                      <Link href={`/marcas/${m.slug}`}>
                        <NombreViaja marca={m} />
                      </Link>
                    </th>
                    <td>
                      <Estado r={r} />
                    </td>
                    <td className="num">{r ? numero(r.productos) : '–'}</td>
                    <td>{r?.plataforma ? NOMBRE_PLATAFORMA[r.plataforma] || r.plataforma : '–'}</td>
                    <td>{r?.ultimoOk ? <Hace fecha={r.ultimoOk} desde={ahora} /> : '–'}</td>
                    <td className="suave">{r?.error || r?.nota || (m.url ? '' : m.nota || 'Vende por Instagram')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
