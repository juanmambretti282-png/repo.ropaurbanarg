const TEXTO = {
  ok: ['Leída', 'estado-ok'],
  error: ['No se pudo leer', 'estado-error'],
  bloqueado: ['No permite robots', 'estado-error'],
  cerrada: ['Tienda cerrada', 'estado-aviso'],
  pendiente: ['Pendiente', 'estado-aviso'],
  'sin-tienda': ['Sin tienda web', 'estado-neutro'],
};

export default function Estado({ r }) {
  if (!r) return <span className="estado estado-neutro">Sin leer todavía</span>;
  if (r.estado !== 'ok' && r.datosAnteriores) return <span className="estado estado-aviso">Datos de la vez anterior</span>;
  if (r.estado === 'error' && /ENOTFOUND|EAI_AGAIN|Invalid URL/.test(r.error || '')) return <span className="estado estado-error">Dirección no encontrada</span>;
  const [texto, clase] = TEXTO[r.estado] || ['Sin leer todavía', 'estado-neutro'];
  return <span className={`estado ${clase}`}>{texto}</span>;
}
