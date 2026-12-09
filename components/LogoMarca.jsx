'use client';
import { useEffect, useRef, useState } from 'react';

/** Ícono de la marca tal como lo publica su web. Si no hay o no carga, no se muestra nada. */
export default function LogoMarca({ src, tam = 20 }) {
  const [ok, setOk] = useState(Boolean(src));
  const ref = useRef(null);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setOk(false);
  }, []);
  if (!src || !ok) return null;
  return (
    <img
      ref={ref}
      className="logo-marca"
      src={src}
      alt=""
      width={tam}
      height={tam}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setOk(false)}
    />
  );
}
