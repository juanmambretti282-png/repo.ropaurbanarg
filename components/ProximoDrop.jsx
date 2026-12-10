import Link from 'next/link';
import CuentaRegresiva from './CuentaRegresiva';
import Icono from './Icono';
import { LogoViaja, NombreViaja } from './Viaja';
import { fechaHora, hora } from '@/lib/formato.mjs';

const TIPO = {
  manual: 'Anunciado',
  'tienda-cerrada': 'Tienda cerrada',
  'cuenta-regresiva': 'Cuenta regresiva',
  anuncio: 'Aviso en la web',
  preventa: 'Preventa',
};

export default function ProximoDrop({ d, compartir = false }) {
  return (
    <li className="proximo">
      <div className="proximo-cuando">
        {d.fecha ? (
          <time dateTime={new Date(d.fecha).toISOString()}>
            <strong>{fechaHora(d.fecha, { conHora: false }).replace(/\./g, '')}</strong>
            {hora(d.fecha) ? <span className="proximo-hora">{hora(d.fecha)}</span> : null}
            <span className="proximo-falta">
              <CuentaRegresiva fecha={d.fecha} />
              {d.aproximada ? ', aprox.' : ''}
            </span>
          </time>
        ) : (
          <span className="suave">Sin fecha</span>
        )}
      </div>
      <div>
        <div className="proximo-marca">
          <span className="con-logo">
            <LogoViaja marca={d.marca} tam={18} activo={compartir} />
            <Link href={`/marcas/${d.marca.slug}`}>
              <NombreViaja marca={d.marca} activo={compartir} />
            </Link>
          </span>{' '}
          <span className={`tipo ${d.tipo === 'manual' || d.tipo === 'tienda-cerrada' ? 'tipo-fuerte' : ''}`}>{TIPO[d.tipo] || d.tipo}</span>
        </div>
        <p className="proximo-texto">{d.texto}</p>
        {d.detalle ? <p className="proximo-texto">{d.detalle}</p> : null}
        {d.fuente ? (
          <div className="proximo-pie">
            <a className="link" href={d.fuente} target="_blank" rel="noopener noreferrer">
              {d.tipo === 'manual' ? 'Ver el anuncio' : 'Ir a la tienda'} <Icono nombre="salir" tam={13} />
              <span className="visualmente-oculto"> (se abre en otra pestaña)</span>
            </a>
          </div>
        ) : null}
      </div>
    </li>
  );
}
