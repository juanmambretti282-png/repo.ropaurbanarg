'use client';
import { useEffect, useRef, useState } from 'react';
import { ORDENES } from '@/lib/ordenes.mjs';

/** Filtros del buscador. Se aplican solos al cambiar; sin JavaScript queda el botón "Aplicar". */
export default function Filtros({ valores, conVistas }) {
  const form = useRef(null);
  const [js, setJs] = useState(false);
  useEffect(() => setJs(true), []);
  const enviar = () => form.current?.requestSubmit();
  // No mandamos campos vacíos ("max=") para que la dirección quede limpia.
  const limpiarVacios = (e) => {
    for (const el of e.currentTarget.elements) if (el.name && el.value === '' && !el.disabled) {
      el.disabled = true;
      setTimeout(() => (el.disabled = false), 0);
    }
  };
  return (
    <form ref={form} action="/buscar" method="get" className="filtros" aria-label="Filtros" onSubmit={limpiarVacios}>
      {valores.q ? <input type="hidden" name="q" value={valores.q} /> : null}
      {valores.marca ? <input type="hidden" name="marca" value={valores.marca} /> : null}
      {valores.cat ? <input type="hidden" name="cat" value={valores.cat} /> : null}
      {valores.vista ? <input type="hidden" name="vista" value={valores.vista} /> : null}
      <label className="filtro">
        Ordenar
        <select className="campo" name="orden" defaultValue={valores.orden} onChange={enviar}>
          {Object.entries(ORDENES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="filtro">
        Estilo
        <select className="campo" name="segmento" defaultValue={valores.segmento || ''} onChange={enviar}>
          <option value="">Todas las marcas</option>
          <option value="urbano">Urbano y streetwear</option>
          <option value="clasico">Clásico y sastrería</option>
        </select>
      </label>
      <label className="filtro">
        Precio máximo
        <input className="campo mono campo-precio" name="max" type="number" inputMode="numeric" min="0" step="1000" placeholder="Sin tope" defaultValue={valores.max || ''} onBlur={(e) => e.currentTarget.defaultValue !== e.currentTarget.value && enviar()} />
      </label>
      <label className="casilla">
        <input type="checkbox" name="oferta" value="1" defaultChecked={valores.oferta} onChange={enviar} />
        Sólo en oferta
      </label>
      <label className="casilla">
        <input type="checkbox" name="sinStock" value="1" defaultChecked={valores.sinStock} onChange={enviar} />
        Incluir sin stock
      </label>
      {!js ? (
        <button type="submit" className="boton boton-chico">
          Aplicar
        </button>
      ) : (
        <button type="submit" className="visualmente-oculto">
          Aplicar filtros
        </button>
      )}
      {conVistas}
    </form>
  );
}
