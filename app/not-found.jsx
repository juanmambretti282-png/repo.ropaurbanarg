import Link from 'next/link';
import Buscador from '@/components/Buscador';

export const metadata = { title: 'No encontramos esa página' };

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
