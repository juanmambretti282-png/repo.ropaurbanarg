import { precio } from '@/lib/formato.mjs';

export default function Precio({ p }) {
  const rebajado = p.desc > 0;
  const ref = p.antes || p.bajo;
  return (
    <div className="precio">
      <span className={`precio-actual ${rebajado ? 'precio-rebajado' : ''}`}>
        {rebajado ? <span className="visualmente-oculto">Ahora </span> : null}
        {precio(p.precio)}
      </span>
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
