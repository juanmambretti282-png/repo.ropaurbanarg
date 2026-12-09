'use client';
import { useState } from 'react';

/** En el celular los filtros quedan plegados detrás de un botón; en pantallas grandes se ven siempre. */
export default function PanelFiltros({ activos = 0, extra = null, children }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className={`panel-filtros ${abierto ? 'abierto' : ''}`}>
      <div className="panel-barra">
        <button type="button" className="boton boton-secundario boton-chico boton-filtros" aria-expanded={abierto} aria-controls="panel-filtros-cuerpo" onClick={() => setAbierto((x) => !x)}>
          {abierto ? 'Cerrar' : 'Filtrar'}
          {activos ? <span className="contador cifra">{activos}</span> : null}
        </button>
        {extra}
      </div>
      <div id="panel-filtros-cuerpo" className="panel-cuerpo">
        {children}
      </div>
    </div>
  );
}
