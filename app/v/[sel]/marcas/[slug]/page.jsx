import Link from 'next/link';
import { LogoViaja, NombreViaja } from '@/components/Viaja';
import { notFound } from 'next/navigation';
import Tarjeta from '@/components/Tarjeta';
import Estado from '@/components/Estado';
import ProximoDrop from '@/components/ProximoDrop';
import Icono from '@/components/Icono';
import { cargarDatos } from '@/lib/datos.mjs';
import { proximosDrops } from '@/lib/analisis.mjs';
import { NOMBRE_CATEGORIA } from '@/lib/prendas.mjs';
import { numero, NOMBRE_PLATAFORMA } from '@/lib/formato.mjs';
import Hace from '@/components/Hace';

const DIA = 86400e3;

// Las páginas de todas las marcas se arman al publicar (para la versión sin marcas ocultas).
export async function generateStaticParams() {
  const datos = await cargarDatos();
  return datos.marcas.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const datos = await cargarDatos();
  const m = datos.marcaPorSlug.get(slug);
  return m ? { title: m.nombre, description: `Productos, precios, descuentos y drops de ${m.nombre}.` } : {};
}

export default async function Marca({ params }) {
  const { slug } = await params;
  const ahora = Date.now();
  const datos = await cargarDatos();
  const marca = datos.marcaPorSlug.get(slug);
  if (!marca) notFound();
  const r = datos.resumen.marcas?.[slug];
  const productos = datos.productos.filter((p) => p.marca === slug);
  const conStock = productos.filter((p) => p.stock);
  const enOferta = conStock.filter((p) => p.desc > 0).length;
  const nuevos = productos.filter((p) => p.t && ahora - p.t < 7 * DIA).length;
  const cats = new Map();
  for (const p of conStock) cats.set(p.cat, (cats.get(p.cat) || 0) + 1);
  const lista = [...productos].sort((a, b) => (b.stock ? 1 : 0) - (a.stock ? 1 : 0) || b.t - a.t || a.precio - b.precio).slice(0, 48);
  const senales = proximosDrops({ ...datos, resumen: { marcas: { [slug]: r || {} } }, manuales: datos.manuales.filter((x) => x.marca === slug) }, { ahora });
  const promos = r?.promos || [];
  const tienda = r?.url || marca.url;

  return (
    <div className="contenedor">
      <div className="cabeza-pagina">
        <h1 className="con-logo">
          <LogoViaja marca={marca} tam={44} />
          <NombreViaja marca={marca} />
        </h1>
        <p>{marca.segmento === 'urbano' ? 'Urbano y streetwear' : 'Clásico, sastrería y campo'}</p>
        <div className="acciones mt-5">
          {tienda ? (
            <a className="boton" href={tienda} target="_blank" rel="noopener noreferrer">
              Ir a la tienda <Icono nombre="salir" tam={16} />
              <span className="visualmente-oculto"> (se abre en otra pestaña)</span>
            </a>
          ) : null}
          {marca.instagram ? (
            <a className="boton boton-secundario" href={marca.instagram} target="_blank" rel="noopener noreferrer">
              Instagram <Icono nombre="salir" tam={16} />
              <span className="visualmente-oculto"> (se abre en otra pestaña)</span>
            </a>
          ) : null}
        </div>
      </div>

      <div className="ficha">
        <div className="texto">
          {senales.length ? (
            <section aria-labelledby="sv">
              <h2 id="sv" className="titulo-etiqueta">
                Se viene
              </h2>
              <ul className="lista-proximos mt-3">
                {senales.map((s, i) => (
                  <ProximoDrop key={i} d={s} />
                ))}
              </ul>
            </section>
          ) : null}
          {promos.length ? (
            <section aria-labelledby="pr">
              <h2 id="pr" className="titulo-etiqueta">
                Promos en la portada
              </h2>
              <ul className="lista-proximos mt-3">
                {promos.map((p, i) => (
                  <li key={i} className="proximo">
                    <span className="proximo-cuando">{p.porcentaje ? <strong className="cifra-acento">{p.porcentaje}%</strong> : <span className="suave">—</span>}</span>
                    <p className="proximo-texto sin-margen">
                      {p.texto}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {!senales.length && !promos.length ? <p className="suave">No hay avisos de drops ni promos en la portada de {marca.nombre} en este momento.</p> : null}
        </div>
        <aside className="datos-marca" aria-label={`Datos de ${marca.nombre}`}>
          <dl>
            <div>
              <dt>Estado</dt>
              <dd>
                <Estado r={r} />
              </dd>
            </div>
            <div>
              <dt>Productos con stock</dt>
              <dd className="cifra">{numero(conStock.length)}</dd>
            </div>
            <div>
              <dt>En oferta</dt>
              <dd className="cifra">{numero(enOferta)}</dd>
            </div>
            <div>
              <dt>Nuevos (7 días)</dt>
              <dd className="cifra">{numero(nuevos)}</dd>
            </div>
            <div>
              <dt>Plataforma</dt>
              <dd>{r?.plataforma ? NOMBRE_PLATAFORMA[r.plataforma] || r.plataforma : '–'}</dd>
            </div>
            <div>
              <dt>Última lectura buena</dt>
              <dd>{r?.ultimoOk ? <Hace fecha={r.ultimoOk} desde={ahora} /> : '–'}</dd>
            </div>
          </dl>
          {r?.error || r?.nota || marca.nota ? <p className="chico suave datos-marca-nota">{r?.error || r?.nota || marca.nota}</p> : null}
        </aside>
      </div>

      <section className="seccion" aria-labelledby="prods">
        <div className="seccion-cabeza">
          <div>
            <h2 id="prods">Productos</h2>
            <p>Lo más nuevo primero.</p>
          </div>
          {productos.length > lista.length ? (
            <Link className="link" href={`/buscar?marca=${slug}&orden=nuevos`}>
              Ver los {numero(productos.length)} en el buscador
            </Link>
          ) : null}
        </div>
        {cats.size > 1 ? (
          <ul className="chips mb-6" aria-label="Filtrar por prenda">
            {[...cats]
              .sort((a, b) => b[1] - a[1])
              .map(([c, n]) => (
                <li key={c}>
                  <Link className="chip" href={`/buscar?marca=${slug}&cat=${c}`}>
                    {NOMBRE_CATEGORIA[c]} <span className="cifra">{n}</span>
                  </Link>
                </li>
              ))}
          </ul>
        ) : null}
        {lista.length ? (
          <ul className="grilla">
            {lista.map((p, i) => (
              <li key={p.id}>
                <Tarjeta p={p} marca={marca} ahora={ahora} mostrarMarca={false} prioridad={i < 4} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="suave">
            {marca.url ? 'Todavía no hay productos leídos de esta tienda.' : `${marca.nombre} vende por Instagram: no tiene un catálogo web que se pueda leer.`}
          </p>
        )}
      </section>
    </div>
  );
}
