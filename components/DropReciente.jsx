import Link from 'next/link';
import Tarjeta from './Tarjeta';
import { LogoViaja, NombreViaja } from './Viaja';
import Hace from './Hace';
import { plural } from '@/lib/formato.mjs';

export default function DropReciente({ e, ahora, max = 6, Titulo = 'h4', compartir = false }) {
  return (
    <div className="drop">
      <div className="drop-cabeza">
        <Titulo className="con-logo">
          <LogoViaja marca={e.marca} activo={compartir} />
          <Link href={`/marcas/${e.marca.slug}`}>
            <NombreViaja marca={e.marca} activo={compartir} />
          </Link>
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
