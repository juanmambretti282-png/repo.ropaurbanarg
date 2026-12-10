import Link from 'next/link';
import Buscador from '@/components/Buscador';
import Tarjeta from '@/components/Tarjeta';
import Foto from '@/components/Foto';
import ProximoDrop from '@/components/ProximoDrop';
import DropReciente from '@/components/DropReciente';
import Ranking from '@/components/Ranking';
import { cargarVista } from '@/lib/vista.mjs';
import Hace from '@/components/Hace';
import { dropsRecientes, productosNuevos, proximosDrops, rankingDescuentos, estadisticas, vitrina, variado, marcasUnaVez } from '@/lib/analisis.mjs';
import { numero, precio } from '@/lib/formato.mjs';
import { SITIO, BUSQUEDAS_FRECUENTES } from '@/lib/sitio.mjs';

export default async function Portada({ params }) {
  const ahora = Date.now();
  const { d } = await cargarVista(params);
  const visibles = new Set(d.marcasVisibles.map((m) => m.slug));
  const st = estadisticas({ productos: d.productos, marcas: d.marcasVisibles, resumen: d.resumen }, ahora);
  const proximos = proximosDrops(d, { ahora, visibles }).slice(0, 5);
  const recientes = dropsRecientes(d.productos, d.marcaPorSlug, { ahora }).slice(0, 3);
  const unicas = marcasUnaVez(proximos.map((p) => p.marca.slug), recientes.map((e) => e.marca.slug));
  const ranking = rankingDescuentos({ productos: d.productos, marcas: d.marcasVisibles, resumen: d.resumen }).slice(0, 5);
  const nuevos = variado(productosNuevos(d.productos, { ahora }).filter((p) => p.stock && p.img), 2).slice(0, 12);
  const destacados = vitrina(d.productos, { cantidad: 6, ahora });

  return (
    <>
      <div className="contenedor portada">
        <div className="portada-texto">
          <h1>Una prenda, todas las marcas.</h1>
          <p className="portada-bajada">
            Buscá por prenda, corte y talle en {st.leidas || d.marcasVisibles.length} marcas argentinas. Precio, rebaja y stock salen de la
            tienda de cada una.
          </p>
          <div className="portada-busqueda">
            <Buscador grande id="q-portada" />
            <ul className="chips chips-desplazables" aria-label="Búsquedas frecuentes">
              {BUSQUEDAS_FRECUENTES.map(([texto, href]) => (
                <li key={texto}>
                  <Link className="chip" href={href}>
                    {texto}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {st.productos ? (
            <p className="cifras-linea">
              <strong>{numero(st.enStock)}</strong> productos con stock,{' '}
              <Link href="/descuentos">
                <strong>{numero(st.enOferta)}</strong> en oferta
              </Link>{' '}
              y{' '}
              <Link href="/drops">
                <strong>{numero(st.nuevos)}</strong> nuevos esta semana
              </Link>
              .{d.generado ? (
                <>
                  {' '}
                  Actualizado <time dateTime={d.generado}><Hace fecha={d.generado} desde={ahora} /></time>.
                </>
              ) : null}
            </p>
          ) : (
            <p className="cifras-linea suave">
              Todavía no hay datos: el robot lee las tiendas {SITIO.vecesPorDia} veces por día.{' '}
              <Link className="link" href="/como-funciona">
                Cómo se cargan
              </Link>
            </p>
          )}
        </div>

        {destacados.length ? (
          <ul className="mosaico" aria-label="Recién llegados">
            {destacados.map((p, i) => {
              const marca = d.marcaPorSlug.get(p.marca);
              return (
                <li key={p.id}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="mosaico-item">
                    <Foto src={p.img} alt="" inicial={marca?.nombre.slice(0, 1)} prioridad={i < 4} uso="vitrina" />
                    <span className="mosaico-marca">{marca?.nombre}</span>
                    <span className="mosaico-nombre">
                      {p.nombre}
                      <span className="visualmente-oculto"> (abre la tienda de {marca?.nombre} en otra pestaña)</span>
                    </span>
                    <span className="mosaico-precio">{precio(p.precio)}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      <section className="banda seccion" aria-labelledby="drops-titulo">
        <div className="contenedor">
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
              </div>
              {proximos.length ? (
                <ul className="lista-proximos">
                  {proximos.map((p, i) => (
                    <ProximoDrop key={`${p.marca.slug}-${i}`} d={p} compartir={unicas.has(p.marca.slug)} />
                  ))}
                </ul>
              ) : (
                <p className="suave chico">
                  Ninguna marca anuncia un drop con fecha en su web. Si viste uno en Instagram, se puede{' '}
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
                recientes.map((e) => <DropReciente key={e.marca.slug} e={e} ahora={ahora} compartir={unicas.has(e.marca.slug)} />)
              ) : (
                <p className="suave chico">
                  Todavía no hay drops detectados. El robot compara cada lectura con la anterior: un drop aparece acá cuando una marca suma 3 o más
                  productos nuevos.
                </p>
              )}
            </div>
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
              <p>Productos que aparecieron en los últimos 7 días, de varias marcas.</p>
            </div>
            <Link className="link" href="/buscar?orden=nuevos&vista=todo">
              Ver todas las novedades
            </Link>
          </div>
          <ul className="grilla grilla-densa">
            {nuevos.map((p) => (
              <li key={p.id}>
                <Tarjeta p={p} marca={d.marcaPorSlug.get(p.marca)} ahora={ahora} marcarNuevo={false} uso="vitrina" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

    </>
  );
}
