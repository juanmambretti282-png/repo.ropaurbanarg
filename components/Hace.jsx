'use client';
import { useEffect, useState } from 'react';
import { hace } from '@/lib/formato.mjs';

/**
 * "hace 3 h", calculado en el navegador. Las páginas se guardan armadas, así que el servidor escribe el texto
 * con la hora en que se armó (`desde`) y el navegador lo corrige al abrir la página y cada minuto.
 */
export default function Hace({ fecha, desde }) {
  const [ahora, setAhora] = useState(desde);
  useEffect(() => {
    setAhora(Date.now());
    const id = setInterval(() => setAhora(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  return hace(fecha, ahora);
}
