import Link from 'next/link';
import Foto from './Foto';
import { precio } from '@/lib/formato.mjs';

export default function Ranking({ filas, conFotos = true, Titulo = 'h3' }) {
  return (
    <ol className="ranking">
      {filas.map((f, i) => (
        <li key={f.marca.slug} className="ranking-fila">
          <span className="ranking-num" aria-hidden="true">
            {String(i + 1).padStart(2, '0')}
          </span>
          <div className="ranking-cuerpo">
            <div className="ranking-marca">
              <Titulo>
                <span className="visualmente-oculto">Puesto {i + 1}: </span>
                {f.marca.nombre}
              </Titulo>
              <Link className="link chico" href={`/buscar?marca=${f.marca.slug}&oferta=1&orden=descuento`}>
                Ver sus ofertas
              </Link>
            </div>
            <div className="ranking-cifras">
              {f.enOferta ? (
                <>
                  <span>
                    <b className="cifra-acento">−{f.promedio}%</b> promedio
                  </span>
                  <span>
                    hasta <b>−{f.maximo}%</b>
                  </span>
                  <span>
                    <b>{f.enOferta}</b> de {f.total} en oferta (<b>{Math.round(f.parte * 100)}%</b>)
                  </span>
                </>
              ) : (
                <span>Sin precios tachados: la rebaja se anuncia en la portada.</span>
              )}
            </div>
            {f.promoTexto ? <p className="ranking-promo">En la portada: “{f.promoTexto}”</p> : null}
            {f.pago ? <p className="ranking-promo">Pagando con {/transferencia/i.test(f.pago.texto) ? 'transferencia' : 'otro medio'}: {f.pago.porcentaje}% extra</p> : null}
          </div>
          {conFotos && f.destacados.length ? (
            <ul className="ranking-fotos" aria-label={`Rebajas más grandes de ${f.marca.nombre}`}>
              {f.destacados.map((p) => (
                <li key={p.id}>
                  <a className="mini" href={p.url} target="_blank" rel="noopener noreferrer">
                    <div className="tarjeta-foto">
                      <Foto src={p.img} alt="" inicial={f.marca.nombre.slice(0, 1)} />
                      <div className="sellos">
                        <span className="sello sello-desc">−{p.desc}%</span>
                      </div>
                    </div>
                    <span className="mono">{precio(p.precio)}</span>
                    <span className="visualmente-oculto">{p.nombre} (se abre en otra pestaña)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
