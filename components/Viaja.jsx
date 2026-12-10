import { ViewTransition } from 'react';
import LogoMarca from './LogoMarca';

// Piezas que viajan de una página a otra con las transiciones de vista de React: al tocar una marca,
// su logo y su nombre se mueven hasta la cabecera de su página en vez de desaparecer y reaparecer.
// Un nombre (`id`) sólo puede estar una vez por página: donde la marca puede repetirse, va activo={false}.
// Las animaciones están en globals.css, en "Transiciones entre páginas".

export default function Viaja({ id, como, activo = true, children }) {
  if (!activo) return children;
  return (
    <ViewTransition name={id} share={como} default="none">
      {children}
    </ViewTransition>
  );
}

export function LogoViaja({ marca, tam, activo = true }) {
  return (
    <Viaja id={`logo-${marca.slug}`} como="vt-logo" activo={activo}>
      <LogoMarca src={marca.icono} tam={tam} />
    </Viaja>
  );
}

export function NombreViaja({ marca, activo = true }) {
  return (
    <Viaja id={`marca-${marca.slug}`} como="vt-texto" activo={activo}>
      <span className="vt-nombre">{marca.nombre}</span>
    </Viaja>
  );
}

