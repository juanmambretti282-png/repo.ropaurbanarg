import Link from 'next/link';
import { numero } from '@/lib/formato.mjs';

/**
 * Una fila de chips para un filtro (corte, tela, color…). Cada chip es un link: funciona sin JavaScript.
 * `armarUrl(valor)` devuelve la dirección con ese valor elegido (o sin él, si valor es '').
 */
export default function Facetas({ id, titulo, opciones, elegido, armarUrl, desplazable = false, max = 14 }) {
  if (!opciones?.length) return null;
  const visibles = opciones.slice(0, max);
  if (elegido && !visibles.some((o) => o.id === elegido)) {
    const sel = opciones.find((o) => o.id === elegido);
    if (sel) visibles.unshift(sel);
  }
  return (
    <div className="faceta" role="group" aria-labelledby={`faceta-${id}`}>
      <span id={`faceta-${id}`} className="faceta-titulo">
        {titulo}
      </span>
      <ul className={`chips ${desplazable ? 'chips-desplazables' : ''}`}>
        {visibles.map((o) => {
          const activo = o.id === elegido;
          return (
            <li key={o.id}>
              <Link className={`chip chip-faceta ${activo ? 'chip-activo' : ''}`} href={armarUrl(activo ? '' : o.id)} aria-current={activo ? 'true' : undefined} scroll={false} transitionTypes={['filtro']}>
                {o.hex ? <span className="muestra" style={{ background: o.hex }} aria-hidden="true" /> : null}
                {o.nombre}
                {activo ? (
                  <span aria-hidden="true" className="chip-x">
                    ×
                  </span>
                ) : (
                  <span className="cifra">{numero(o.cantidad)}</span>
                )}
                {activo ? <span className="visualmente-oculto"> (quitar filtro)</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
