// Íconos propios: trazo de 1,75 px, en currentColor.
const TRAZOS = {
  buscar: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></>,
  salir: <><path d="M14 4h6v6" /><path d="M20 4 11 13" /><path d="M18 14v6H4V6h6" /></>,
  flecha: <><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></>,
  marcas: <><path d="M4 6h16M4 12h16M4 18h10" /></>,
};

export default function Icono({ nombre, tam = 18, titulo }) {
  return (
    <svg
      width={tam}
      height={tam}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      aria-hidden={titulo ? undefined : true}
      role={titulo ? 'img' : undefined}
      focusable="false"
    >
      {titulo ? <title>{titulo}</title> : null}
      {TRAZOS[nombre]}
    </svg>
  );
}
