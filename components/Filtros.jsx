'use client';
import { useEffect, useRef, useState } from 'react';
import { ORDENES } from '@/lib/ordenes.mjs';

const OCULTOS = ['q', 'marca', 'cat', 'vista', 'corte', 'para', 'talle', 'tela', 'color', 'precio'];

/** Orden, estilo de marca y stock. Se aplican solos al cambiar; sin JavaScript queda el botón "Aplicar". */
export default function Filtros({ valores }) {
  const form = useRef(null);
  const [js, setJs] = useState(false);
  useEffect(() => setJs(true), []);
  const enviar = () => form.current?.requestSubmit();
  // No mandamos campos vacíos para que la dirección quede limpia.
  const limpiarVacios = (e) => {
    for (const el of e.currentTarget.elements) {
      if (el.name && el.value === '' && !el.disabled) {
        el.disabled = true;
        setTimeout(() => (el.disabled = false), 0);
      }
    }
  };
  return (
    <form ref={form} action="/buscar" method="get" className="filtros" aria-label="Orden y stock" onSubmit={limpiarVacios}>
      {OCULTOS.map((k) => (valores[k] ? <input key={k} type="hidden" name={k} value={valores[k]} /> : null))}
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
        Estilo de marca
        <select className="campo" name="segmento" defaultValue={valores.segmento || ''} onChange={enviar}>
          <option value="">Todas las marcas</option>
          <option value="urbano">Urbano y streetwear</option>
          <option value="clasico">Clásico y sastrería</option>
        </select>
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
    </form>
  );
}
