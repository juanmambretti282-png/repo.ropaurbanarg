import Link from 'next/link';
import Buscador from '@/components/Buscador';
import Filtros from '@/components/Filtros';
import Tarjeta from '@/components/Tarjeta';
import { cargarDatos } from '@/lib/datos.mjs';
import { datosVisibles } from '@/lib/seleccion.mjs';
import { buscar, agruparPorMarca, mediana, marcaMencionada } from '@/lib/busqueda.mjs';
import { ORDENES } from '@/lib/ordenes.mjs';
import { NOMBRE_CATEGORIA, CATEGORIAS } from '@/lib/prendas.mjs';
import { precio, numero, plural } from '@/lib/formato.mjs';

const POR_MARCA = 8;
const GRUPOS = 20;
const TODO = 60;

const uno = (v) => (Array.isArray(v) ? v[0] : v) || '';

function leerOpciones(sp) {
  const orden = uno(sp.orden);
  return {
    q: uno(sp.q).slice(0, 80).trim(),
    marca: uno(sp.marca),
    cat: NOMBRE_CATEGORIA[uno(sp.cat)] ? uno(sp.cat) : '',
    oferta: uno(sp.oferta) === '1',
    sinStock: uno(sp.sinStock) === '1',
    segmento: ['urbano', 'clasico'].includes(uno(sp.segmento)) ? uno(sp.segmento) : '',
    max: Number(uno(sp.max)) > 0 ? Number(uno(sp.max)) : null,
    orden: ORDENES[orden] ? orden : 'precio-asc',
    vista: uno(sp.vista) === 'todo' ? 'todo' : '',
    limite: Math.min(600, Math.max(TODO, Number(uno(sp.limite)) || TODO)),
    grupos: Math.min(200, Math.max(GRUPOS, Number(uno(sp.grupos)) || GRUPOS)),
  };
}

function urlCon(op, cambios) {
  const v = { ...op, ...cambios };
  const params = new URLSearchParams();
  if (v.q) params.set('q', v.q);
  if (v.marca) params.set('marca', v.marca);
  if (v.cat) params.set('cat', v.cat);
  if (v.oferta) params.set('oferta', '1');
  if (v.sinStock) params.set('sinStock', '1');
  if (v.segmento) params.set('segmento', v.segmento);
  if (v.max) params.set('max', String(v.max));
  if (v.orden && v.orden !== 'precio-asc') params.set('orden', v.orden);
  if (v.vista) params.set('vista', v.vista);
  if (cambios.limite) params.set('limite', String(cambios.limite));
  if (cambios.grupos) params.set('grupos', String(cambios.grupos));
  return `/buscar?${params.toString()}`;
}

export async function generateMetadata({ searchParams }) {
  const op = leerOpciones(await searchParams);
  if (op.q) return { title: `“${op.q}” en todas las marcas` };
  if (op.cat) return { title: NOMBRE_CATEGORIA[op.cat] };
  return { title: 'Buscar' };
}

export default async function Buscar({ searchParams }) {
  const op = leerOpciones(await searchParams);
  const ahora = Date.now();
  const todos = await cargarDatos();
  const d = await datosVisibles(todos);
  const marcaFiltro = op.marca ? todos.marcaPorSlug.get(op.marca) : null;
  // Si pedís una marca puntual, la mostramos aunque la tengas oculta.
  const universo = marcaFiltro ? todos.productos.filter((p) => p.marca === op.marca) : d.productos;
  const explorando = !op.q && !op.marca && !op.cat && !op.oferta && !op.vista;

  const ocultos = { orden: op.orden !== 'precio-asc' ? op.orden : '', segmento: op.segmento, oferta: op.oferta ? '1' : '', vista: op.vista };

  const barra = (
    <div className="barra-busqueda">
      <div className="contenedor">
        <Buscador valor={op.q} ocultos={ocultos} autoFocus={explorando} />
      </div>
    </div>
  );

  if (explorando) {
    const conteo = new Map();
    for (const p of d.productos) if (p.stock) conteo.set(p.cat, (conteo.get(p.cat) || 0) + 1);
    const cats = [...CATEGORIAS.map((c) => c.id), 'otro'].filter((c) => conteo.get(c)).sort((a, b) => conteo.get(b) - conteo.get(a));
    return (
      <>
        {barra}
        <div className="contenedor cabeza-pagina">
          <h1>¿Qué prenda buscás?</h1>
          <p>Escribí la prenda como la dirías en un local: “buzo canguro negro”, “jean wide leg”, “saco de lino”. Entendemos sinónimos como hoodie, tee o denim.</p>
        </div>
        <section className="contenedor" aria-labelledby="cats">
          <div className="seccion-cabeza">
            <h2 id="cats">Por tipo de prenda</h2>
            <Link className="link" href="/buscar?oferta=1&orden=descuento&vista=todo">
              Ver todo lo que está en oferta
            </Link>
          </div>
          {cats.length ? (
            <ul className="chips">
              {cats.map((c) => (
                <li key={c}>
                  <Link className="chip" href={`/buscar?cat=${c}`}>
                    {NOMBRE_CATEGORIA[c]} <span className="mono">{numero(conteo.get(c))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="suave">Todavía no hay productos cargados. Aparecen después de la primera lectura de las tiendas.</p>
          )}
        </section>
      </>
    );
  }

  const { consulta, resultados, parecidos } = buscar(universo, op, todos.marcaPorSlug);
  const grupos = agruparPorMarca(resultados, todos.marcaPorSlug, op.orden);
  const conStock = resultados.filter((p) => p.stock);
  const masBarato = conStock.length ? conStock.reduce((a, b) => (b.precio < a.precio ? b : a)) : null;
  const tipico = mediana(conStock.map((p) => p.precio));
  const marcaSugerida = op.q && !op.marca ? marcaMencionada(op.q, todos.marcas) : null;
  const titulo = op.q ? `“${op.q}”` : marcaFiltro ? marcaFiltro.nombre : op.cat ? NOMBRE_CATEGORIA[op.cat] : op.oferta ? 'En oferta' : 'Todo';
  const vistaTodo = op.vista === 'todo' || Boolean(op.marca);

  const vistas = !op.marca ? (
    <nav className="vistas" aria-label="Cómo ver los resultados">
      <Link href={urlCon(op, { vista: '' })} aria-current={!vistaTodo ? 'page' : undefined}>
        Por marca
      </Link>
      <Link href={urlCon(op, { vista: 'todo' })} aria-current={vistaTodo ? 'page' : undefined}>
        Todo junto
      </Link>
    </nav>
  ) : null;

  return (
    <>
      {barra}
      <div className="contenedor">
        <div className="resumen-busqueda">
          <h1>{titulo}</h1>
          {resultados.length ? (
            <div className="resumen-cifras" aria-label="Resumen de resultados">
              <span>
                <strong>{numero(resultados.length)}</strong> {resultados.length === 1 ? 'producto' : 'productos'}
              </span>
              {!op.marca ? (
                <span>
                  <strong>{grupos.length}</strong> {grupos.length === 1 ? 'marca' : 'marcas'}
                </span>
              ) : null}
              {masBarato ? (
                <span>
                  <strong>{precio(masBarato.precio)}</strong> el más barato, en {todos.marcaPorSlug.get(masBarato.marca)?.nombre}
                </span>
              ) : null}
              {tipico && conStock.length > 4 ? (
                <span>
                  <strong>{precio(tipico)}</strong> precio típico (mediana)
                </span>
              ) : null}
            </div>
          ) : null}
          {op.q && (consulta.nombreCategoria || consulta.resto.length) ? (
            <p className="chico suave mt-3">
              Entendimos: {consulta.nombreCategoria ? <strong>{consulta.nombreCategoria}</strong> : 'cualquier prenda'}
              {consulta.resto.length ? <> con {consulta.resto.map((t) => `“${t}”`).join(', ')}</> : null}
              {parecidos ? '. Ningún producto tenía todas las palabras: te mostramos los que tienen alguna.' : '.'}
            </p>
          ) : null}
          {marcaSugerida ? (
            <p className="chico mt-3">
              ¿Buscabas la marca {marcaSugerida.nombre}?{' '}
              <Link className="link" href={`/marcas/${marcaSugerida.slug}`}>
                Ver todos sus productos
              </Link>
            </p>
          ) : null}
          {marcaFiltro ? (
            <p className="chico mt-3">
              Sólo {marcaFiltro.nombre}.{' '}
              <Link className="link" href={urlCon(op, { marca: '' })}>
                Buscar en todas las marcas
              </Link>
            </p>
          ) : null}
        </div>

        <Filtros valores={op} conVistas={vistas} />

        {!resultados.length ? (
          <div className="vacio">
            <h2>No encontramos {op.q ? `“${op.q}”` : 'productos con estos filtros'}</h2>
            <p className="suave">
              Probá con menos palabras o con otro nombre de la prenda (por ejemplo “campera” en vez de “chaqueta de abrigo”).
              {op.oferta || op.max || op.segmento ? ' También podés sacar algunos filtros.' : ''}
              {d.ocultas.size ? ` Tenés ${plural(d.ocultas.size, 'marca oculta', 'marcas ocultas')}.` : ''}
            </p>
            <div className="entre">
              {op.oferta || op.max || op.segmento ? (
                <Link className="boton boton-secundario boton-chico" href={urlCon({ q: op.q, orden: op.orden }, {})}>
                  Sacar filtros
                </Link>
              ) : null}
              {d.ocultas.size ? (
                <Link className="boton boton-secundario boton-chico" href="/marcas">
                  Elegir marcas
                </Link>
              ) : null}
            </div>
          </div>
        ) : vistaTodo ? (
          <section className="mt-6" aria-label="Resultados">
            <ul className="grilla">
              {resultados.slice(0, op.limite).map((p, i) => (
                <li key={p.id}>
                  <Tarjeta p={p} marca={todos.marcaPorSlug.get(p.marca)} ahora={ahora} prioridad={i < 4} />
                </li>
              ))}
            </ul>
            {resultados.length > op.limite ? (
              <div className="mas">
                <Link className="boton boton-secundario" href={urlCon(op, { limite: op.limite + TODO })} scroll={false}>
                  Mostrar {Math.min(TODO, resultados.length - op.limite)} más
                </Link>
              </div>
            ) : null}
          </section>
        ) : (
          <div className="mt-3">
            {grupos.slice(0, op.grupos).map((g) => (
              <section key={g.marca.slug} className="grupo-marca" aria-labelledby={`g-${g.marca.slug}`}>
                <div className="grupo-marca-cabeza">
                  <h2 id={`g-${g.marca.slug}`}>
                    <Link href={`/marcas/${g.marca.slug}`}>{g.marca.nombre}</Link>
                  </h2>
                  <span className="desde">
                    {plural(g.cantidad, 'producto', 'productos')} · desde <strong>{precio(g.desde)}</strong>
                    {g.cantidad > POR_MARCA ? (
                      <>
                        {' · '}
                        <Link className="link" href={urlCon(op, { marca: g.marca.slug, vista: '' })}>
                          Ver los {g.cantidad}
                        </Link>
                      </>
                    ) : null}
                  </span>
                </div>
                <ul className="fila-scroll" aria-label={`Resultados en ${g.marca.nombre}`}>
                  {g.productos.slice(0, POR_MARCA).map((p) => (
                    <li key={p.id}>
                      <Tarjeta p={p} marca={g.marca} ahora={ahora} mostrarMarca={false} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {grupos.length > op.grupos ? (
              <div className="mas">
                <Link className="boton boton-secundario" href={urlCon(op, { grupos: op.grupos + GRUPOS })} scroll={false}>
                  Mostrar {Math.min(GRUPOS, grupos.length - op.grupos)} marcas más
                </Link>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </>
  );
}
