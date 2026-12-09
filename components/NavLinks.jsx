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
  const ruta = usePathname();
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
