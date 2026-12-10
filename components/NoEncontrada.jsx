import Link from 'next/link';
import Buscador from '@/components/Buscador';

/** Contenido de la página 404 (lo usan app/not-found.jsx y app/v/[sel]/not-found.jsx). */
export default function NoEncontrada() {
  return (
    <div className="contenedor cabeza-pagina">
      <h1>Esta página no existe</h1>
      <p>Puede que la marca haya cambiado de nombre o que el link esté mal escrito. Probá buscando la prenda:</p>
      <div className="mt-5 ancho-texto">
        <Buscador />
      </div>
      <p className="mt-5">
        <Link className="link" href="/">
          Volver a la portada
        </Link>
      </p>
    </div>
  );
}
