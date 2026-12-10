'use client';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { guardarSeleccion } from '@/lib/acciones.mjs';

const SEGMENTOS = [
  { id: 'urbano', nombre: 'Urbano y streetwear' },
  { id: 'clasico', nombre: 'Clásico, sastrería y campo' },
];

function normalizar(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Lista de marcas con casillas. Lo que destildás deja de aparecer en búsquedas, drops y descuentos.
 * La elección se guarda en este navegador (cookie), sin cuentas ni contraseñas. La guarda el servidor
 * (lib/acciones.mjs) para que se descarten las páginas que el navegador ya tenía precargadas.
 */
export default function SelectorMarcas({ marcas, ocultasIniciales, estados }) {
  const router = useRouter();
  const [ocultas, setOcultas] = useState(() => new Set(ocultasIniciales));
  const [filtro, setFiltro] = useState('');
  const [aviso, setAviso] = useState('');
  const [, startTransition] = useTransition();

  const aplicar = (nuevas) => {
    setOcultas(nuevas);
    const vis = marcas.length - nuevas.size;
    startTransition(async () => {
      await guardarSeleccion([...nuevas]);
      setAviso(`Guardado. Vas a ver ${vis} de ${marcas.length} marcas.`);
      router.refresh();
    });
  };
  const alternar = (slug) => {
    const n = new Set(ocultas);
    n.has(slug) ? n.delete(slug) : n.add(slug);
    aplicar(n);
  };
  const todas = (segmento, mostrar) => {
    const n = new Set(ocultas);
    for (const m of marcas) if (!segmento || m.segmento === segmento) mostrar ? n.delete(m.slug) : n.add(m.slug);
    aplicar(n);
  };

  const f = normalizar(filtro.trim());
  const filtradas = useMemo(() => marcas.filter((m) => !f || normalizar(m.nombre).includes(f)), [marcas, f]);

  return (
    <div>
      <div className="selector-barra">
        <label htmlFor="filtro-marcas" className="visualmente-oculto">
          Buscar marca
        </label>
        <input id="filtro-marcas" className="campo" type="search" placeholder="Buscar marca…" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        <button type="button" className="boton boton-chico boton-secundario" onClick={() => todas(null, true)}>
          Mostrar todas
        </button>
        <span className="selector-estado cifra" role="status" aria-live="polite">
          {aviso || `${marcas.length - ocultas.size} de ${marcas.length} marcas`}
        </span>
      </div>
      {SEGMENTOS.map((s) => {
        const lista = filtradas.filter((m) => m.segmento === s.id);
        if (!lista.length) return null;
        const activas = marcas.filter((m) => m.segmento === s.id && !ocultas.has(m.slug)).length;
        const total = marcas.filter((m) => m.segmento === s.id).length;
        return (
          <section key={s.id} className="grupo-selector" aria-labelledby={`seg-${s.id}`}>
            <div className="grupo-selector-cabeza">
              <h2 id={`seg-${s.id}`}>{s.nombre}</h2>
              <span className="cifra chico suave">
                {activas} de {total}
              </span>
              <button type="button" className="boton-texto" onClick={() => todas(s.id, true)}>
                Todas
              </button>
              <button type="button" className="boton-texto" onClick={() => todas(s.id, false)}>
                Ninguna
              </button>
            </div>
            <ul className="lista-marcas">
              {lista.map((m) => {
                const r = estados[m.slug];
                return (
                  <li key={m.slug} className="item-marca">
                    <label>
                      <input type="checkbox" checked={!ocultas.has(m.slug)} onChange={() => alternar(m.slug)} />
                      {m.nombre}
                    </label>
                    <span className="item-marca-datos">
                      {r?.texto ? <span className={`estado ${r.clase}`}>{r.texto}</span> : null}
                      <Link className="link" href={`/marcas/${m.slug}`}>
                        {r?.productos ? `${r.productos} productos` : 'Ver ficha'}
                        <span className="visualmente-oculto"> de {m.nombre}</span>
                      </Link>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!filtradas.length ? <p className="vacio">Ninguna marca coincide con “{filtro}”.</p> : null}
    </div>
  );
}
