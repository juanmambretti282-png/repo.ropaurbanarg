'use client';
import { useState } from 'react';

/** Foto del producto desde la tienda de la marca. Si no carga, queda la inicial de la marca. */
export default function Foto({ src, alt, inicial, prioridad = false }) {
  const [rota, setRota] = useState(!src);
  return (
    <div className="foto">
      <span className="foto-inicial" aria-hidden="true">
        {inicial}
      </span>
      {!rota ? (
        <img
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
