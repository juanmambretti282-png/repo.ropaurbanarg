import Foto from './Foto';
import Precio from './Precio';

const DIA = 86400e3;

export default function Tarjeta({ p, marca, ahora = Date.now(), mostrarMarca = true, prioridad = false, marcarNuevo = true, uso = 'grilla' }) {
  const nuevo = marcarNuevo && p.t && ahora - p.t < 7 * DIA && ahora - p.t > -DIA;
  const nombreMarca = marca?.nombre || p.marca;
  return (
    <article className={`tarjeta ${p.stock ? '' : 'sin-stock'}`}>
      <a className="tarjeta-link" href={p.url} target="_blank" rel="noopener noreferrer">
        <div className="tarjeta-foto">
          <Foto src={p.img} alt="" inicial={nombreMarca.slice(0, 1)} prioridad={prioridad} uso={uso} />
          {nuevo || p.preventa || !p.stock || p.outlet ? (
            <div className="sellos">
              {nuevo ? <span className="sello">Nuevo</span> : null}
              {p.outlet ? <span className="sello">Outlet</span> : null}
              {p.preventa ? <span className="sello">Preventa</span> : null}
              {!p.stock ? <span className="sello">Sin stock</span> : null}
            </div>
          ) : null}
        </div>
        {mostrarMarca ? <span className="tarjeta-marca">{nombreMarca}</span> : null}
        <span className="tarjeta-nombre">
          {p.nombre}
          <span className="visualmente-oculto"> (abre la tienda de {nombreMarca} en otra pestaña)</span>
        </span>
        <Precio p={p} />
      </a>
    </article>
  );
}
