'use client';
import { useEffect, useRef, useState } from 'react';

/** Foto del producto desde la tienda de la marca. Si no carga, queda la inicial de la marca. */
export default function Foto({ src, alt, inicial, prioridad = false }) {
  const [rota, setRota] = useState(!src);
  const ref = useRef(null);
  // Si la foto falló antes de que la página se volviera interactiva, onError no llega a dispararse.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setRota(true);
  }, []);
  return (
    <div className="foto">
      <span className="foto-inicial" aria-hidden="true">
        {inicial}
      </span>
      {!rota ? (
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading={prioridad ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          width="480"
          height="600"
          onError={() => setRota(true)}
        />
      ) : null}
    </div>
  );
}
