import Link from 'next/link';
import Tarjeta from './Tarjeta';
import LogoMarca from './LogoMarca';
import Hace from './Hace';
import { plural } from '@/lib/formato.mjs';

export default function DropReciente({ e, ahora, max = 6, Titulo = 'h4' }) {
  return (
    <div className="drop">
      <div className="drop-cabeza">
        <Titulo className="con-logo">
          <LogoMarca src={e.marca.icono} />
          <Link href={`/marcas/${e.marca.slug}`}>{e.marca.nombre}</Link>
        </Titulo>
        <span className="chico suave">
          {plural(e.cantidad, 'producto nuevo', 'productos nuevos')}, el último <Hace fecha={e.ultimo} desde={ahora} />
        </span>
      </div>
      <ul className="fila-scroll" aria-label={`Productos nuevos de ${e.marca.nombre}`}>
        {e.productos.slice(0, max).map((p) => (
          <li key={p.id}>
            <Tarjeta p={p} marca={e.marca} ahora={ahora} mostrarMarca={false} marcarNuevo={false} uso="fila" />
          </li>
        ))}
      </ul>
    </div>
  );
}
