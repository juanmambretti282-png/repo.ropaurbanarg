'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { guardarSeleccion } from '@/lib/acciones.mjs';
import { COOKIE_SELECCION, COOKIE_VIEJA, leerCookieVieja } from '@/lib/seleccion.mjs';

function cookie(nombre) {
  const par = document.cookie.split('; ').find((c) => c.startsWith(`${nombre}=`));
  return par ? par.slice(nombre.length + 1) : null;
}

/** Quien eligió marcas con la versión anterior tiene otra cookie: se convierte una vez y se recarga la página. */
export default function MigrarSeleccion() {
  const router = useRouter();
  useEffect(() => {
    const vieja = cookie(COOKIE_VIEJA);
    if (vieja == null || cookie(COOKIE_SELECCION) != null) return;
    guardarSeleccion(leerCookieVieja(vieja)).then(() => router.refresh());
  }, [router]);
  return null;
}
