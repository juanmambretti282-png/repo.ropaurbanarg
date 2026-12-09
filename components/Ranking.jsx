import Link from 'next/link';
import Foto from './Foto';
import LogoMarca from './LogoMarca';
import { precio } from '@/lib/formato.mjs';

export default function Ranking({ filas, conFotos = true, Titulo = 'h3' }) {
  return (
    <ol className="ranking">
      {filas.map((f, i) => (
        <li key={f.marca.slug} className="ranking-fila">
          <span className="ranking-num" aria-hidden="true">
            {i + 1}
          </span>
          <div className="ranking-cuerpo">
            <div className="ranking-marca">
              <Titulo className="con-logo">
                <LogoMarca src={f.marca.icono} tam={22} />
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
                    <Foto src={p.img} alt="" inicial={f.marca.nombre.slice(0, 1)} uso="mini" />
                    <span className="mini-precio">
                      <span>{precio(p.precio)}</span>
                      <span className="cifra-acento">−{p.desc}%</span>
                    </span>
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
