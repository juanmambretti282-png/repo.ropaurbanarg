import Link from 'next/link';
import { SITIO } from '@/lib/sitio.mjs';
import Hace from './Hace';
import { fechaHora } from '@/lib/formato.mjs';

export default function Pie({ generado, ahora }) {
  return (
    <footer className="pie">
      <div className="contenedor pie-fila">
        <div className="texto">
          <p>
            <strong>{SITIO.nombre}</strong> junta los productos que cada marca publica en su tienda online. Los precios y el stock
            pueden cambiar: el precio final es siempre el de la tienda de la marca.
          </p>
          <p className="suave">
            {generado ? (
              <>
                Última actualización: <time dateTime={generado}>{fechaHora(generado)}</time> (<Hace fecha={generado} desde={ahora} />). Se actualiza
                todos los días a las {SITIO.horarios} (hora argentina).
              </>
            ) : (
              'Todavía no corrió la primera actualización de datos.'
            )}
          </p>
          <p>
            <strong>¿Sos una marca?</strong> Si un dato está mal o preferís que tus productos no aparezcan, escribinos a{' '}
            <a className="link" href={`mailto:${SITIO.contacto}?subject=${encodeURIComponent('Vidriera: consulta de una marca')}`}>
              {SITIO.contacto}
            </a>
            .
          </p>
        </div>
        <nav aria-label="Pie">
          <Link href="/buscar">Buscar</Link>
          <Link href="/drops">Drops</Link>
          <Link href="/descuentos">Descuentos</Link>
          <Link href="/marcas">Marcas y estado de las tiendas</Link>
          <Link href="/como-funciona">Cómo funciona</Link>
        </nav>
      </div>
    </footer>
  );
}
