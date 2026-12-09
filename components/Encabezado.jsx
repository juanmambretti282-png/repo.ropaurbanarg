import Link from 'next/link';
import NavLinks from './NavLinks';
import Icono from './Icono';
import { SITIO } from '@/lib/sitio.mjs';

export default function Encabezado({ visibles, total }) {
  const filtrando = visibles < total;
  return (
    <header className="encabezado">
      <div className="contenedor encabezado-fila">
        <Link href="/" className="logo" aria-label={`${SITIO.nombre}, ir a la portada`}>
          <span className="logo-marca" aria-hidden="true" />
          {SITIO.nombre}
        </Link>
        <NavLinks etiqueta="Principal" className="nav-escritorio" />
        <Link href="/marcas" className="selector-link" aria-label={`Elegir marcas: mostrando ${visibles} de ${total} marcas con productos`}>
          <Icono nombre="marcas" tam={16} />
          <span className="mono">{filtrando ? `${visibles}/${total}` : total}</span>
          <span>marcas</span>
        </Link>
      </div>
      <div className="nav-celular">
        <div className="contenedor">
          <NavLinks etiqueta="Principal (celular)" />
        </div>
      </div>
    </header>
  );
}
