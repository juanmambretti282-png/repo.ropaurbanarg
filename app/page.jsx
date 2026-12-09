import Link from 'next/link';
import Buscador from '@/components/Buscador';
import Tarjeta from '@/components/Tarjeta';
import ProximoDrop from '@/components/ProximoDrop';
import DropReciente from '@/components/DropReciente';
import Ranking from '@/components/Ranking';
import Icono from '@/components/Icono';
import { cargarDatos } from '@/lib/datos.mjs';
import { datosVisibles } from '@/lib/seleccion.mjs';
import { dropsRecientes, productosNuevos, proximosDrops, rankingDescuentos, estadisticas } from '@/lib/analisis.mjs';
import { hace, numero } from '@/lib/formato.mjs';
import { SITIO } from '@/lib/sitio.mjs';

const BUSQUEDAS = ['remera oversize', 'buzo canguro', 'jean baggy', 'campera puffer', 'pantalón cargo', 'camisa de lino', 'chomba', 'bermuda'];

export default async function Portada() {
  const ahora = Date.now();
  const d = await datosVisibles(await cargarDatos());
  const visibles = new Set(d.marcasVisibles.map((m) => m.slug));
  const st = estadisticas({ productos: d.productos, marcas: d.marcasVisibles, resumen: d.resumen }, ahora);
  const proximos = proximosDrops(d, { ahora, visibles }).slice(0, 6);
  const recientes = dropsRecientes(d.productos, d.marcaPorSlug, { ahora }).slice(0, 3);
  const ranking = rankingDescuentos({ productos: d.productos, marcas: d.marcasVisibles, resumen: d.resumen }).slice(0, 5);
  const nuevos = productosNuevos(d.productos, { ahora })
    .filter((p) => p.stock)
    .slice(0, 12);

  return (
    <>
      <div className="contenedor portada">
        <div>
          <h1>Una prenda, todas las marcas.</h1>
          <p className="portada-bajada">
            Buscá una remera, un jean o un saco y mirá lo que tienen {d.marcasVisibles.length} marcas argentinas, con precio, rebaja y
            stock sacados de la tienda oficial de cada una.
          </p>
          <div className="portada-busqueda">
            <Buscador grande id="q-portada" />
            <ul className="chips" aria-label="Búsquedas frecuentes">
              {BUSQUEDAS.map((b) => (
                <li key={b}>
                  <Link className="chip" href={`/buscar?q=${encodeURIComponent(b)}`}>
                    {b}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="tablero" aria-labelledby="tablero-titulo">
          <div className="tablero-cabeza">
            <h2 id="tablero-titulo" className="etiqueta">
              En la vidriera ahora
            </h2>
            {d.generado ? (
              <span className="mono chico suave">
                <time dateTime={d.generado}>{hace(d.generado, ahora)}</time>
              </span>
            ) : null}
          </div>
          {st.productos ? (
            <dl>
              <div className="tablero-fila">
                <dt>Productos con stock</dt>
                <dd>{numero(st.enStock)}</dd>
              </div>
              <div className="tablero-fila">
                <dt>En oferta</dt>
                <dd>
                  <Link href="/descuentos">{numero(st.enOferta)}</Link>
                </dd>
              </div>
              <div className="tablero-fila">
                <dt>Nuevos esta semana</dt>
                <dd>
                  <Link href="/drops">{numero(st.nuevos)}</Link>
                </dd>
              </div>
              <div className="tablero-fila">
                <dt>Tiendas leídas</dt>
                <dd>
                  <Link href="/marcas#estado">
                    {st.leidas}
                    <span className="suave chico">/{st.marcas}</span>
                  </Link>
                </dd>
              </div>
            </dl>
          ) : (
            <div className="tablero-vacio texto">
              <p>
                <strong>Todavía no hay datos.</strong> El robot lee las tiendas {SITIO.vecesPorDia} veces por día. Después
                de la primera lectura acá vas a ver cuántos productos, ofertas y novedades hay.
              </p>
              <p>
                <Link className="link" href="/como-funciona">
                  Cómo se cargan los datos
                </Link>
              </p>
            </div>
          )}
        </aside>
      </div>

      <section className="contenedor seccion" aria-labelledby="drops-titulo">
        <div className="seccion-cabeza">
          <div>
            <h2 id="drops-titulo">Drops</h2>
            <p>Lo que las marcas están por lanzar y lo que acaban de sacar.</p>
          </div>
          <Link className="link" href="/drops">
            Ver todos los drops
          </Link>
        </div>
        <div className="drops">
          <div>
            <div className="subtitulo">
              <h3>Se viene</h3>
              <span className="mono chico suave">{proximos.length ? `${proximos.length} avisos` : ''}</span>
            </div>
            {proximos.length ? (
              <ul className="lista-proximos">
                {proximos.map((p, i) => (
                  <ProximoDrop key={`${p.marca.slug}-${i}`} d={p} />
                ))}
              </ul>
            ) : (
              <p className="suave chico">
                Ninguna marca anuncia un drop en su web en este momento. Si viste uno en Instagram, se puede{' '}
                <Link className="link" href="/como-funciona#drops-a-mano">
                  cargar a mano
                </Link>
                .
              </p>
            )}
          </div>
          <div>
            <div className="subtitulo">
              <h3>Acaba de salir</h3>
            </div>
            {recientes.length ? (
              recientes.map((e) => <DropReciente key={e.marca.slug} e={e} ahora={ahora} />)
            ) : (
              <p className="suave chico">
                Todavía no hay drops detectados. El robot compara cada lectura con la anterior: un drop aparece acá cuando una marca suma 3 o
                más productos nuevos.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="contenedor seccion" aria-labelledby="desc-titulo">
        <div className="seccion-cabeza">
          <div>
            <h2 id="desc-titulo">Dónde están las rebajas</h2>
            <p>Ordenadas por cuánto rebajan, qué parte del catálogo está en oferta y la promo que muestran en la portada.</p>
          </div>
          <Link className="link" href="/descuentos">
            Ver el ranking completo
          </Link>
        </div>
        {ranking.length ? (
          <Ranking filas={ranking} />
        ) : (
          <p className="suave chico">Cuando el robot lea las tiendas, acá aparecen las marcas con las rebajas más fuertes.</p>
        )}
      </section>

      {nuevos.length ? (
        <section className="contenedor seccion" aria-labelledby="nuevos-titulo">
          <div className="seccion-cabeza">
            <div>
              <h2 id="nuevos-titulo">Lo último que entró</h2>
              <p>Productos que aparecieron en los últimos 7 días.</p>
            </div>
            <Link className="link" href="/buscar?orden=nuevos&vista=todo">
              Ver más novedades
            </Link>
          </div>
          <ul className="grilla grilla-densa">
            {nuevos.map((p) => (
              <li key={p.id}>
                <Tarjeta p={p} marca={d.marcaPorSlug.get(p.marca)} ahora={ahora} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="contenedor seccion" aria-labelledby="como-titulo">
        <div className="seccion-cabeza">
          <h2 id="como-titulo">De dónde sale todo esto</h2>
          <Link className="link" href="/como-funciona">
            Cómo funciona
          </Link>
        </div>
        <div className="columnas">
          <div>
            <h3>De la tienda de cada marca</h3>
            <p>
              Un robot entra a la tienda online de cada marca y lee lo que publica: nombre, foto, precio, precio tachado y stock. Cada
              producto te lleva a la página de la marca para comprar.
            </p>
          </div>
          <div>
            <h3>Varias veces por día</h3>
            <p>
              Se actualiza a las {SITIO.horarios} (hora argentina). Entre una lectura y otra los precios pueden cambiar: vale el de la
              tienda.
            </p>
          </div>
          <div>
            <h3>Lo que no se puede ver</h3>
            <p>
              Las marcas que venden sólo por Instagram no tienen catálogo para leer, y algunas tiendas no permiten robots.{' '}
              <Link className="link" href="/marcas#estado">
                Ver el estado de cada tienda <Icono nombre="flecha" tam={14} />
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
