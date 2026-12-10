'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/buscar', texto: 'Buscar' },
  { href: '/drops', texto: 'Drops' },
  { href: '/descuentos', texto: 'Descuentos' },
  { href: '/marcas', texto: 'Marcas' },
];

export default function NavLinks({ etiqueta, className = '' }) {
  // Las páginas viven en /v/<selección>/...; al armarlas en el servidor la ruta trae ese prefijo.
  const ruta = usePathname().replace(/^\/v\/[^/]+/, '') || '/';
  return (
    <nav className={`nav ${className}`} aria-label={etiqueta}>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={ruta === l.href || ruta.startsWith(l.href + '/') ? 'page' : undefined}>
          {l.texto}
        </Link>
      ))}
    </nav>
  );
}
