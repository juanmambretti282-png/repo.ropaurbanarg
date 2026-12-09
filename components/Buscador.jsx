import Icono from './Icono';

/** Formulario de búsqueda. Funciona sin JavaScript (GET a /buscar). */
export default function Buscador({ valor = '', grande = false, ocultos = {}, id = 'q', autoFocus = false }) {
  return (
    <form action="/buscar" method="get" role="search" className={`buscador ${grande ? 'buscador-grande' : ''}`}>
      <label htmlFor={id} className="visualmente-oculto">
        Buscar una prenda
      </label>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={valor}
        placeholder="Ej.: buzo canguro negro"
        autoComplete="off"
        enterKeyHint="search"
        autoFocus={autoFocus}
      />
      {Object.entries(ocultos).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <button type="submit">
        <Icono nombre="buscar" />
        <span>Buscar</span>
      </button>
    </form>
  );
}
