'use client';
import { useEffect, useRef, useState } from 'react';
import { enAncho, variantes } from '@/lib/fotos.mjs';

// Ancho que ocupa la foto en cada pantalla (para que el navegador baje el tamaño justo).
const TAMANOS = {
  grilla: '(min-width: 1000px) 25vw, (min-width: 640px) 33vw, 50vw',
  vitrina: '(min-width: 1100px) 16vw, (min-width: 640px) 33vw, 50vw',
  fila: '(min-width: 1000px) 17vw, (min-width: 640px) 22vw, 42vw',
  mini: '(min-width: 900px) 120px, 25vw',
};

/**
 * Foto del producto desde la tienda de la marca. Mientras carga se ve el fondo liso;
 * si no carga, queda la inicial de la marca.
 */
export default function Foto({ src, alt, inicial, prioridad = false, uso = 'grilla' }) {
  const [rota, setRota] = useState(!src);
  const ref = useRef(null);
  // Si la foto falló antes de que la página se volviera interactiva, onError no llega a dispararse.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setRota(true);
  }, []);
  const srcSet = src ? variantes(src) : null;
  return (
    <div className="foto">
      {rota ? (
        <span className="foto-inicial" aria-hidden="true">
          {inicial}
        </span>
      ) : (
        <img
          ref={ref}
          src={enAncho(src, 480) || src}
          srcSet={srcSet || undefined}
          sizes={srcSet ? TAMANOS[uso] || TAMANOS.grilla : undefined}
          alt={alt}
          loading={prioridad ? 'eager' : 'lazy'}
          fetchPriority={prioridad ? 'high' : undefined}
          decoding="async"
          referrerPolicy="no-referrer"
          width="480"
          height="600"
          onError={() => setRota(true)}
        />
      )}
    </div>
  );
}
