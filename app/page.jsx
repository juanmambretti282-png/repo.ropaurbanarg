import Link from 'next/link';
import Buscador from '@/components/Buscador';
import Tarjeta from '@/components/Tarjeta';
import Foto from '@/components/Foto';
import ProximoDrop from '@/components/ProximoDrop';
import DropReciente from '@/components/DropReciente';
import Ranking from '@/components/Ranking';
import Icono from '@/components/Icono';
import { cargarDatos } from '@/lib/datos.mjs';
import { datosVisibles } from '@/lib/seleccion.mjs';
import { dropsRecientes, productosNuevos, proximosDrops, rankingDescuentos, estadisticas, vitrina, variado } from '@/lib/analisis.mjs';
import { hace, numero, precio } from '@/lib/formato.mjs';
import { SITIO } from '@/lib/sitio.mjs';

// Búsquedas de ejemplo: prenda + corte, para mostrar que se puede buscar así.
const BUSQUEDAS = [
  ['jean baggy', '/buscar?cat=jean&corte=baggy'],
  ['remera boxy', '/buscar?cat=remera&corte=boxy'],
  ['remera oversize', '/buscar?cat=remera&corte=oversize'],
  ['pantalón wide leg', '/buscar?cat=pantalon&corte=wideleg'],
  ['buzo canguro', '/buscar?q=buzo+canguro'],
  ['camisa de lino', '/buscar?cat=camisa&tela=lino'],
  ['cargo', '/buscar?cat=pantalon&corte=cargo'],
  ['campera puffer', '/buscar?q=campera+puffer'],
];

export default async function Portada() {
  const ahora = Date.now();
  const d = await datosVisibles(await cargarDatos());
  const visibles = new Set(d.marcasVisibles.map((m) => m.slug));
  const st = estadisticas({ productos: d.productos, marcas: d.marcasVisibles, resumen: d.resumen }, ahora);
  const proximos = proximosDrops(d, { ahora, visibles }).slice(0, 5);
  const recientes = dropsRecientes(d.productos, d.marcaPorSlug, { ahora }).slice(0, 3);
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
              {BUSQUEDAS.map(([texto, href]) => (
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
              <span>
                <strong className="mono">{numero(st.enStock)}</strong> productos con stock
              </span>
              <Link href="/descuentos">
                <strong className="mono">{numero(st.enOferta)}</strong> en oferta
              </Link>
              <Link href="/drops">
                <strong className="mono">{numero(st.nuevos)}</strong> nuevos esta semana
              </Link>
              {d.generado ? (
                <span className="suave">
                  actualizado <time dateTime={d.generado}>{hace(d.generado, ahora)}</time>
                </span>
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
                <li key={p.id} className={i === 0 ? 'mosaico-grande' : ''}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="mosaico-item">
                    <Foto src={p.img} alt="" inicial={marca?.nombre.slice(0, 1)} prioridad={i < 3} />
                    <span className="mosaico-pie">
                      <span className="mosaico-marca">{marca?.nombre}</span>
                      <span className="mono">{precio(p.precio)}</span>
                    </span>
                    <span className="visualmente-oculto">
                      {p.nombre} (abre la tienda de {marca?.nombre} en otra pestaña)
                    </span>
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
                    <ProximoDrop key={`${p.marca.slug}-${i}`} d={p} />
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
                recientes.map((e) => <DropReciente key={e.marca.slug} e={e} ahora={ahora} />)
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
              Un robot entra a la tienda online de cada marca y lee lo que publica: nombre, foto, precio, precio tachado, talles y stock. Cada
              producto te lleva a la página de la marca para comprar.
            </p>
          </div>
          <div>
            <h3>Varias veces por día</h3>
            <p>
              Se actualiza a las {SITIO.horarios} (hora argentina). Entre una lectura y otra los precios pueden cambiar: vale el de la tienda.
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
