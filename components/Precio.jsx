import { precio } from '@/lib/formato.mjs';

/** Precio de un producto. Si está rebajado: precio en rojo, el anterior tachado y el porcentaje. */
export default function Precio({ p }) {
  const rebajado = p.desc > 0;
  const ref = p.antes || p.bajo;
  return (
    <div className="precio">
      <span className={`precio-actual ${rebajado ? 'precio-rebajado' : ''}`}>
        {rebajado ? <span className="visualmente-oculto">Ahora </span> : null}
        {precio(p.precio)}
      </span>
      {rebajado ? <span className="precio-desc">−{p.desc}%</span> : null}
      {rebajado && p.antes ? (
        <s className="precio-antes">
          <span className="visualmente-oculto">antes </span>
          {precio(ref)}
        </s>
      ) : null}
      {rebajado && !p.antes && p.bajo ? <span className="nota-precio">bajó de {precio(p.bajo)}</span> : null}
    </div>
  );
}
