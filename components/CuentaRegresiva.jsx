'use client';
import { useEffect, useState } from 'react';

function falta(fecha, ahora) {
  const ms = fecha - ahora;
  if (ms <= 0) return 'ya salió';
  const min = Math.floor(ms / 60000);
  if (min < 60) return `en ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `en ${h} h ${String(min % 60).padStart(2, '0')} min`;
  return `en ${Math.floor(h / 24)} días`;
}

/** "en 3 h 20 min" que se actualiza cada minuto. */
export default function CuentaRegresiva({ fecha }) {
  const [ahora, setAhora] = useState(null);
  useEffect(() => {
    setAhora(Date.now());
    const id = setInterval(() => setAhora(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  return <span suppressHydrationWarning>{ahora == null ? '' : falta(fecha, ahora)}</span>;
}
