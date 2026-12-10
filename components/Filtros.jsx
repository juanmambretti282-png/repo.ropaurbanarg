'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ORDENES } from '@/lib/ordenes.mjs';

const OCULTOS = ['q', 'marca', 'cat', 'vista', 'corte', 'para', 'talle', 'tela', 'color', 'precio'];

/**
 * Orden, estilo de marca y stock. Se aplican solos al cambiar, sin recargar la página (así las tarjetas se
 * reacomodan con la animación de Buscar); sin JavaScript queda el botón "Aplicar" y el formulario común.
 */
export default function Filtros({ valores }) {
  const router = useRouter();
  const form = useRef(null);
  const [js, setJs] = useState(false);
  useEffect(() => setJs(true), []);
  // La página ya no se recarga: si otro enlace cambia estos filtros, el formulario se pone al día.
  useEffect(() => {
    const el = form.current?.elements;
    if (!el) return;
    el.orden.value = valores.orden;
    el.segmento.value = valores.segmento || '';
    el.oferta.checked = Boolean(valores.oferta);
    el.sinStock.checked = Boolean(valores.sinStock);
  }, [valores.orden, valores.segmento, valores.oferta, valores.sinStock]);
  const enviar = () => form.current?.requestSubmit();
  const navegar = (e) => {
    e.preventDefault();
    // No mandamos campos vacíos ni el orden por defecto, para que la dirección quede limpia.
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget)) {
      if (v === '' || (k === 'orden' && v === 'precio-asc')) continue;
      params.append(k, v);
    }
    const consulta = params.toString();
    router.push(consulta ? `/buscar?${consulta}` : '/buscar', { scroll: false, transitionTypes: ['filtro'] });
  };
  return (
    <form ref={form} action="/buscar" method="get" className="filtros" aria-label="Orden y stock" onSubmit={navegar}>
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
