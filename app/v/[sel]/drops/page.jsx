import Link from 'next/link';
import ProximoDrop from '@/components/ProximoDrop';
import DropReciente from '@/components/DropReciente';
import { cargarVista } from '@/lib/vista.mjs';
import { dropsRecientes, proximosDrops, avisosSinFecha, marcasUnaVez } from '@/lib/analisis.mjs';

export const metadata = { title: 'Drops', description: 'Qué marcas argentinas están por lanzar un drop y cuáles acaban de sacar productos nuevos.' };

export default async function Drops({ params }) {
  const ahora = Date.now();
  const { d } = await cargarVista(params);
  const visibles = new Set(d.marcasVisibles.map((m) => m.slug));
  const proximos = proximosDrops(d, { ahora, visibles });
  const sinFecha = avisosSinFecha(d, { ahora, visibles });
  const recientes = dropsRecientes(d.productos, d.marcaPorSlug, { ahora, dias: 14 });
  const unicas = marcasUnaVez(
    proximos.map((p) => p.marca.slug),
    sinFecha.map((p) => p.marca.slug),
    recientes.map((e) => e.marca.slug),
  );
  const sueltos = dropsRecientes(d.productos, d.marcaPorSlug, { ahora, dias: 14, minimo: 1 }).filter((e) => e.cantidad < 3);

  return (
    <div className="contenedor">
      <div className="cabeza-pagina">
        <h1>Drops</h1>
        <p>Lo que las marcas están por lanzar y lo que sacaron en las últimas dos semanas.</p>
      </div>

      <section aria-labelledby="se-viene">
        <div className="seccion-cabeza">
          <div>
            <h2 id="se-viene">Se viene</h2>
            <p>Anuncios cargados a mano y avisos con fecha que el robot encontró en la web de cada marca, más tiendas cerradas y preventas.</p>
          </div>
        </div>
        {proximos.length ? (
          <ul className="lista-proximos">
            {proximos.map((p, i) => (
              <ProximoDrop key={`${p.marca.slug}-${i}`} d={p} compartir={unicas.has(p.marca.slug)} />
            ))}
          </ul>
        ) : (
          <p className="suave">Ninguna marca anuncia un drop con fecha en su web en este momento.</p>
        )}
        {sinFecha.length ? (
          <details className="desplegable mt-5">
            <summary>
              Otros avisos sin fecha en las webs de las marcas <span className="cifra suave">({sinFecha.length})</span>
            </summary>
            <ul className="lista-proximos mt-3">
              {sinFecha.map((p, i) => (
                <ProximoDrop key={`sf-${p.marca.slug}-${i}`} d={p} compartir={unicas.has(p.marca.slug)} />
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      <section className="seccion" aria-labelledby="salio">
        <div className="seccion-cabeza">
          <div>
            <h2 id="salio">Salió en los últimos 14 días</h2>
            <p>Marcas que sumaron 3 o más productos nuevos.</p>
          </div>
        </div>
        {recientes.length ? (
          recientes.map((e) => <DropReciente key={e.marca.slug} e={e} ahora={ahora} max={12} Titulo="h3" compartir={unicas.has(e.marca.slug)} />)
        ) : (
          <p className="suave">Todavía no hay drops detectados. Aparecen a partir de la segunda lectura de las tiendas.</p>
        )}
        {sueltos.length ? (
          <p className="chico suave mt-5">
            También entraron productos sueltos en:{' '}
            {sueltos.map((e, i) => (
              <span key={e.marca.slug}>
                {i ? ', ' : ''}
                <Link className="link" href={`/marcas/${e.marca.slug}`}>
                  {e.marca.nombre}
                </Link>{' '}
                ({e.cantidad})
              </span>
            ))}
            .
          </p>
        ) : null}
      </section>

      <section className="seccion" aria-labelledby="como-detecta">
        <div className="seccion-cabeza">
          <h2 id="como-detecta">Cómo se detecta un drop</h2>
        </div>
        <div className="columnas">
          <div>
            <h3>Productos nuevos</h3>
            <p>Cada lectura se compara con la anterior. Si una marca suma productos, aparecen en “Salió”. En Shopify y VTEX se usa la fecha de publicación de la tienda.</p>
          </div>
          <div>
            <h3>Avisos en la web</h3>
            <p>
              El robot busca en la portada frases como “próximo drop”, “preventa” o “coming soon”, cuentas regresivas y tiendas cerradas con contraseña.
              Muestra el texto tal cual para que lo juzgues vos.
            </p>
          </div>
          <div>
            <h3>Anuncios de Instagram</h3>
            <p>
              Instagram no se puede leer automáticamente. Los drops que anuncian ahí se cargan a mano.{' '}
              <Link className="link" href="/como-funciona#drops-a-mano">
                Cómo cargarlos
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
