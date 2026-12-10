import Link from 'next/link';
import { ViewTransition } from 'react';
import Buscador from '@/components/Buscador';
import Filtros from '@/components/Filtros';
import Facetas from '@/components/Facetas';
import PanelFiltros from '@/components/PanelFiltros';
import Tarjeta from '@/components/Tarjeta';
import { LogoViaja, NombreViaja } from '@/components/Viaja';
import { cargarVista } from '@/lib/vista.mjs';
import { buscar, agruparPorMarca, mediana, marcaMencionada, FACETAS, RANGOS_PRECIO } from '@/lib/busqueda.mjs';
import { ORDENES } from '@/lib/ordenes.mjs';
import { NOMBRE_CATEGORIA, CATEGORIAS, CORTES, TELAS, COLORES, PARA } from '@/lib/prendas.mjs';
import { precio, numero, plural } from '@/lib/formato.mjs';
import { BUSQUEDAS_FRECUENTES } from '@/lib/sitio.mjs';

const POR_MARCA = 8;
const GRUPOS = 20;
const TODO = 60;

// Al cambiar un filtro, las tarjetas que siguen se reacomodan, las nuevas aparecen y las que sobran se van.
// Sólo con los cambios marcados con el tipo 'filtro' (enlaces y formulario de esta página), y sólo las
// primeras, que son las que se ven: animar cientos de tarjetas fuera de pantalla no aporta y pesa.
const FILTRO = ['filtro'];
const ANIMADAS = 24;
const GRUPOS_ANIMADOS = 8;
const AL_FILTRAR = {
  default: 'none',
  enter: { filtro: 'vt-entra', default: 'none' },
  exit: { filtro: 'vt-sale', default: 'none' },
  update: { filtro: 'vt-mueve', default: 'none' },
};

function Animada({ activa, children }) {
  return activa ? <ViewTransition {...AL_FILTRAR}>{children}</ViewTransition> : children;
}

const uno = (v) => (Array.isArray(v) ? v[0] : v) || '';
const valido = (lista, v) => (lista.some((o) => o.id === v) ? v : '');

function leerOpciones(sp) {
  const orden = uno(sp.orden);
  return {
    q: uno(sp.q).slice(0, 80).trim(),
    marca: uno(sp.marca),
    cat: NOMBRE_CATEGORIA[uno(sp.cat)] ? uno(sp.cat) : '',
    oferta: uno(sp.oferta) === '1',
    sinStock: uno(sp.sinStock) === '1',
    segmento: ['urbano', 'clasico'].includes(uno(sp.segmento)) ? uno(sp.segmento) : '',
    corte: valido(CORTES, uno(sp.corte)),
    tela: valido(TELAS, uno(sp.tela)),
    color: valido(COLORES, uno(sp.color)),
    para: valido(PARA, uno(sp.para)),
    precio: valido(RANGOS_PRECIO, uno(sp.precio)),
    talle: uno(sp.talle).slice(0, 8),
    orden: ORDENES[orden] ? orden : 'precio-asc',
    vista: uno(sp.vista) === 'todo' ? 'todo' : '',
    limite: Math.min(600, Math.max(TODO, Number(uno(sp.limite)) || TODO)),
    grupos: Math.min(200, Math.max(GRUPOS, Number(uno(sp.grupos)) || GRUPOS)),
  };
}

const PARAMS = ['q', 'marca', 'cat', 'segmento', 'corte', 'tela', 'color', 'para', 'precio', 'talle', 'vista'];

function urlCon(op, cambios = {}) {
  const v = { ...op, ...cambios };
  const params = new URLSearchParams();
  for (const k of PARAMS) if (v[k]) params.set(k, v[k]);
  if (v.oferta) params.set('oferta', '1');
  if (v.sinStock) params.set('sinStock', '1');
  if (v.orden && v.orden !== 'precio-asc') params.set('orden', v.orden);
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

// Prendas donde el corte no aplica (los cortes que aparecen ahí son ruido del nombre del producto).
const SIN_CORTES = new Set(['accesorio', 'gorra', 'gorro', 'zapatilla', 'calzado', 'medias', 'interior', 'otro']);

function Explorar({ productos }) {
  // Por prenda: cuántas hay y qué cortes son los más comunes de cada una.
  const porCat = new Map();
  for (const p of productos) {
    if (!p.stock) continue;
    if (!porCat.has(p.cat)) porCat.set(p.cat, { total: 0, cortes: new Map(), para: new Map() });
    const c = porCat.get(p.cat);
    c.total++;
    for (const k of p.cortes) c.cortes.set(k, (c.cortes.get(k) || 0) + 1);
  }
  // "Otras prendas" va siempre al final.
  const cats = CATEGORIAS.map((c) => c.id)
    .filter((c) => porCat.get(c)?.total)
    .sort((a, b) => porCat.get(b).total - porCat.get(a).total);
  if (porCat.get('otro')?.total) cats.push('otro');
  const nombreCorte = Object.fromEntries(CORTES.map((c) => [c.id, c.nombre]));
  return (
    <>
      <div className="contenedor cabeza-pagina">
        <h1>¿Qué prenda buscás?</h1>
        <p>Escribila como la dirías en un local (“buzo canguro negro”, “jean wide leg”, “saco de lino”) o elegí la prenda y el corte acá abajo.</p>
      </div>
      <section className="contenedor" aria-labelledby="para-quien">
        <h2 id="para-quien" className="titulo-etiqueta">
          Para quién
        </h2>
        <ul className="chips mt-3">
          {PARA.map((p) => (
            <li key={p.id}>
              <Link className="chip" href={`/buscar?para=${p.id}&vista=todo&orden=nuevos`}>
                {p.nombre}
              </Link>
            </li>
          ))}
          <li>
            <Link className="chip" href="/buscar?oferta=1&orden=descuento&vista=todo">
              Todo lo que está en oferta
            </Link>
          </li>
        </ul>
      </section>
      <section className="contenedor seccion-chica" aria-labelledby="cats">
        <div className="seccion-cabeza">
          <h2 id="cats">Por prenda y corte</h2>
        </div>
        {cats.length ? (
          <ul className="grilla-prendas">
            {cats.map((c) => {
              const info = porCat.get(c);
              // Sólo los cortes que tienen sentido para la prenda y aparecen en una cantidad que vale la pena.
              const minimo = Math.max(3, info.total * 0.005);
              const cortes = SIN_CORTES.has(c) ? [] : [...info.cortes].filter(([, n]) => n >= minimo).sort((a, b) => b[1] - a[1]).slice(0, 5);
              return (
                <li key={c} className="prenda">
                  <Link className="prenda-nombre" href={`/buscar?cat=${c}`}>
                    {NOMBRE_CATEGORIA[c]} <span className="cifra suave">{numero(info.total)}</span>
                  </Link>
                  {cortes.length ? (
                    <ul className="chips">
                      {cortes.map(([k, n]) => (
                        <li key={k}>
                          <Link className="chip chip-chico" href={`/buscar?cat=${c}&corte=${k}`}>
                            {nombreCorte[k]} <span className="cifra">{numero(n)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="suave">Todavía no hay productos cargados. Aparecen después de la primera lectura de las tiendas.</p>
        )}
      </section>
    </>
  );
}

export default async function Buscar({ params, searchParams }) {
  const op = leerOpciones(await searchParams);
  const ahora = Date.now();
  const { datos: todos, d } = await cargarVista(params);
  const marcaFiltro = op.marca ? todos.marcaPorSlug.get(op.marca) : null;
  // Si pedís una marca puntual, la mostramos aunque la tengas oculta.
  const universo = marcaFiltro ? todos.productos.filter((p) => p.marca === op.marca) : d.productos;
  const hayFacetas = Object.keys(FACETAS).some((k) => op[k]);
  const explorando = !op.q && !op.marca && !op.cat && !op.oferta && !op.vista && !hayFacetas;

  const ocultos = { orden: op.orden !== 'precio-asc' ? op.orden : '', segmento: op.segmento, para: op.para, talle: op.talle };
  const barra = (
    <div className="barra-busqueda">
      <div className="contenedor">
        <Buscador valor={op.q} ocultos={ocultos} autoFocus={explorando} />
      </div>
    </div>
  );

  if (explorando) {
    return (
      <>
        {barra}
        <Explorar productos={d.productos} />
      </>
    );
  }

  const { consulta, resultados, parecidos, facetas } = buscar(universo, op, todos.marcaPorSlug);
  const grupos = agruparPorMarca(resultados, todos.marcaPorSlug, op.orden);
  const conStock = resultados.filter((p) => p.stock);
  const masBarato = conStock.length ? conStock.reduce((a, b) => (b.precio < a.precio ? b : a)) : null;
  const tipico = mediana(conStock.map((p) => p.precio));
  const marcaSugerida = op.q && !op.marca ? marcaMencionada(op.q, todos.marcas) : null;
  const nombreCorte = op.corte ? CORTES.find((c) => c.id === op.corte)?.nombre : null;
  const titulo = op.q
    ? `“${op.q}”`
    : marcaFiltro
      ? marcaFiltro.nombre
      : op.cat
        ? `${NOMBRE_CATEGORIA[op.cat]}${nombreCorte ? ` ${nombreCorte.charAt(0).toLowerCase()}${nombreCorte.slice(1)}` : ''}`
        : op.oferta
          ? 'En oferta'
          : nombreCorte || 'Todo';
  const vistaTodo = op.vista === 'todo' || Boolean(op.marca);
  const activos = Object.keys(FACETAS).filter((k) => k !== 'corte' && op[k]).length + (op.oferta ? 1 : 0) + (op.sinStock ? 1 : 0) + (op.segmento ? 1 : 0);
  const armar = (k) => (v) => urlCon(op, { [k]: v });

  const vistas = !op.marca && resultados.length ? (
    <nav className="vistas" aria-label="Cómo ver los resultados">
      <Link href={urlCon(op, { vista: '' })} aria-current={!vistaTodo ? 'page' : undefined} scroll={false} transitionTypes={FILTRO}>
        Por marca
      </Link>
      <Link href={urlCon(op, { vista: 'todo' })} aria-current={vistaTodo ? 'page' : undefined} scroll={false} transitionTypes={FILTRO}>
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
            <p className="resumen-linea">
              <strong>{numero(resultados.length)}</strong> {resultados.length === 1 ? 'producto' : 'productos'}
              {!op.marca ? (
                <>
                  {' '}
                  en <strong>{grupos.length}</strong> {grupos.length === 1 ? 'marca' : 'marcas'}
                </>
              ) : null}
              {masBarato ? (
                <>
                  , desde <strong>{precio(masBarato.precio)}</strong> en {todos.marcaPorSlug.get(masBarato.marca)?.nombre}
                </>
              ) : null}
              {tipico && conStock.length > 4 ? (
                <>
                  . Precio típico: <strong>{precio(tipico)}</strong>
                </>
              ) : null}
              .
            </p>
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
              <Link className="link" href={urlCon(op, { marca: '' })} transitionTypes={FILTRO}>
                Buscar en todas las marcas
              </Link>
            </p>
          ) : null}
        </div>

        <div className="zona-filtros">
          <Facetas id="corte" titulo="Corte" opciones={facetas.corte} elegido={op.corte} armarUrl={armar('corte')} desplazable max={18} />
          <PanelFiltros activos={activos} extra={vistas}>
            <Facetas id="para" titulo="Para" opciones={facetas.para} elegido={op.para} armarUrl={armar('para')} />
            <Facetas id="talle" titulo="Talle con stock" opciones={facetas.talle} elegido={op.talle} armarUrl={armar('talle')} max={20} />
            <Facetas id="precio" titulo="Precio" opciones={facetas.precio} elegido={op.precio} armarUrl={armar('precio')} />
            <Facetas id="tela" titulo="Tela" opciones={facetas.tela} elegido={op.tela} armarUrl={armar('tela')} />
            <Facetas id="color" titulo="Color" opciones={facetas.color} elegido={op.color} armarUrl={armar('color')} />
            <Filtros valores={op} />
          </PanelFiltros>
        </div>

        {!resultados.length ? (
          <div className="vacio">
            <h2>No encontramos {op.q ? `“${op.q}”` : 'productos con estos filtros'}</h2>
            <p className="suave">
              Probá con menos palabras o con otro nombre de la prenda (por ejemplo “campera” en vez de “chaqueta de abrigo”).
              {hayFacetas || op.oferta || op.segmento ? ' También podés sacar algunos filtros.' : ''}
              {d.ocultas.size ? ` Tenés ${plural(d.ocultas.size, 'marca oculta', 'marcas ocultas')}.` : ''}
            </p>
            <div className="acciones">
              {op.q && consulta.categoria && consulta.categoria !== op.cat ? (
                <Link className="boton boton-chico" href={`/buscar?cat=${consulta.categoria}`} transitionTypes={FILTRO}>
                  Ver todo en {consulta.nombreCategoria}
                </Link>
              ) : null}
              {hayFacetas || op.oferta || op.segmento ? (
                <Link className="boton boton-secundario boton-chico" href={urlCon({ q: op.q, cat: op.cat, orden: op.orden })} transitionTypes={FILTRO}>
                  Sacar filtros
                </Link>
              ) : null}
              {d.ocultas.size ? (
                <Link className="boton boton-secundario boton-chico" href="/marcas">
                  Elegir marcas
                </Link>
              ) : null}
            </div>
            <p id="otras-busquedas" className="chico suave mt-5">
              O probá con una de estas:
            </p>
            <ul className="chips" aria-labelledby="otras-busquedas">
              {BUSQUEDAS_FRECUENTES.map(([texto, href]) => (
                <li key={texto}>
                  <Link className="chip chip-faceta" href={href}>
                    {texto}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : vistaTodo ? (
          <section className="mt-6" aria-label="Resultados">
            <ul className="grilla">
              {resultados.slice(0, op.limite).map((p, i) => (
                <Animada key={p.id} activa={i < ANIMADAS}>
                  <li>
                    <Tarjeta p={p} marca={todos.marcaPorSlug.get(p.marca)} ahora={ahora} prioridad={i < 4} />
                  </li>
                </Animada>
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
            {grupos.slice(0, op.grupos).map((g, i) => (
              <Animada key={g.marca.slug} activa={i < GRUPOS_ANIMADOS}>
                <section className="grupo-marca" aria-labelledby={`g-${g.marca.slug}`}>
                  <div className="grupo-marca-cabeza">
                    <h2 id={`g-${g.marca.slug}`} className="con-logo">
                      <LogoViaja marca={g.marca} tam={22} />
                      <Link href={`/marcas/${g.marca.slug}`}>
                        <NombreViaja marca={g.marca} />
                      </Link>
                    </h2>
                    <span className="desde">
                      {plural(g.cantidad, 'producto', 'productos')}, desde <strong>{precio(g.desde)}</strong>
                      {g.cantidad > POR_MARCA ? (
                        <>
                          {'. '}
                          <Link className="link" href={urlCon(op, { marca: g.marca.slug, vista: '' })} transitionTypes={FILTRO}>
                            Ver los {g.cantidad}
                          </Link>
                        </>
                      ) : null}
                    </span>
                  </div>
                  <ul className="fila-scroll" aria-label={`Resultados en ${g.marca.nombre}`}>
                    {g.productos.slice(0, POR_MARCA).map((p) => (
                      <li key={p.id}>
                        <Tarjeta p={p} marca={g.marca} ahora={ahora} mostrarMarca={false} uso="fila" />
                      </li>
                    ))}
                  </ul>
                </section>
              </Animada>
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
