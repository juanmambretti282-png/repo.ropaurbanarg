const ZONA = 'America/Argentina/Buenos_Aires';
const fmtPrecio = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });

export function precio(n) {
  return n == null ? '' : `$${fmtPrecio.format(n)}`;
}

export function numero(n) {
  return fmtPrecio.format(n ?? 0);
}

export function hace(fecha, ahora = Date.now()) {
  if (!fecha) return '';
  const ms = ahora - new Date(fecha).getTime();
  const min = Math.round(ms / 60000);
  if (min < 2) return 'recién';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d === 1) return 'ayer';
  if (d < 30) return `hace ${d} días`;
  return `el ${fechaCorta(fecha)}`;
}

export function fechaCorta(fecha) {
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', timeZone: ZONA }).format(new Date(fecha));
}

export function fechaHora(fecha, { conHora = true } = {}) {
  const d = new Date(fecha);
  const opciones = { weekday: 'short', day: 'numeric', month: 'short', timeZone: ZONA };
  if (conHora && !esMedianoche(d)) Object.assign(opciones, { hour: '2-digit', minute: '2-digit', hour12: false });
  return new Intl.DateTimeFormat('es-AR', opciones).format(d).replace(',', '');
}

function esMedianoche(d) {
  const partes = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONA }).format(d);
  return partes === '00:00' || partes === '24:00';
}

export function plural(n, uno, varios) {
  return `${numero(n)} ${n === 1 ? uno : varios}`;
}

export const NOMBRE_PLATAFORMA = {
  shopify: 'Shopify',
  tiendanube: 'Tiendanube',
  vtex: 'VTEX',
  woocommerce: 'WooCommerce',
  empretienda: 'Empretienda',
  wix: 'Wix',
  wordpress: 'WordPress',
  magento: 'Magento',
  prestashop: 'PrestaShop',
  otra: 'Otra',
};

/** "20:00" en hora argentina, o null si es medianoche (fecha sin hora). */
export function hora(fecha) {
  const d = new Date(fecha);
  if (esMedianoche(d)) return null;
  return new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONA }).format(d);
}
