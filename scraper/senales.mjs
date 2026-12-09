// Lee la portada de cada marca buscando avisos de drops y promociones.
// Son señales automáticas: se muestran con el texto original para que se pueda juzgar.
import * as cheerio from 'cheerio';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

export function textoVisible(html) {
  const $ = cheerio.load(html);
  $('script, style, noscript, svg, template, iframe, link, meta').remove();
  // Los menús repiten "New drop", "Nueva colección" como nombres de categoría: no son avisos.
  $('nav, [role="navigation"], footer, [class*="menu"], [id*="menu"], [class*="navigation"], [class*="nav-"], [class*="footer"], [id*="footer"], [class*="breadcrumb"]')
    .not('[class*="announcement"], [class*="anuncio"], [class*="topbar"], [class*="marquee"], [class*="banner"]')
    .remove();
  // Los productos de la grilla repiten "% OFF" de cada prenda: los sacamos para quedarnos con banners y avisos.
  $('.js-item-product, [data-product-id], .product-card, .product-item, .grid-product, .vtex-product-summary-2-x-container').remove();
  const alts = $('img[alt]')
    .map((_, e) => $(e).attr('alt'))
    .get()
    .filter((a) => a && a.length > 6 && a.length < 160);
  const titulos = $('[title]')
    .map((_, e) => $(e).attr('title'))
    .get()
    .filter((a) => a && a.length > 6 && a.length < 160);
  // Separamos los bloques con " · " para que "PRÓXIMO DROP" y el banner de al lado no queden pegados.
  const crudo = ($('body').length ? $('body').html() : $.root().html()) || '';
  const conCortes = crudo
    .replace(/<\/?(h[1-6]|p|div|li|ul|ol|section|article|header|footer|nav|aside|main|br|hr|td|tr|table|button|figcaption|figure|a|label|form)\b[^>]*>/gi, ' · ')
    .replace(/<[^>]+>/g, ' ');
  const cuerpo = cheerio.load(`<body>${conCortes}</body>`)('body').text();
  return [cuerpo, ...alts, ...titulos]
    .join(' · ')
    .replace(/<\/?[a-z][a-z0-9-]*(\s[^<>]*)?>?/gi, ' ') // restos de etiquetas que quedaron como texto
    .replace(/\b[\w-]+="[^"]*"/g, ' ')
    .replace(/["']\s*>|-->|<!--/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/(\s?·\s?)+/g, ' · ')
    .trim();
}

function sinAcentos(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Devuelve el bloque de texto (entre separadores " · ") que contiene la coincidencia. */
function recorte(texto, inicio, fin, margen = 70) {
  const SEP = ' · ';
  let a = texto.lastIndexOf(SEP, inicio);
  a = a < 0 ? 0 : a + SEP.length;
  let b = texto.indexOf(SEP, fin);
  if (b < 0) b = texto.length;
  // Si el bloque es muy corto ("PRÓXIMO DROP"), sumamos el bloque siguiente, que suele tener la fecha.
  if (b - a < 30 && b < texto.length) {
    const b2 = texto.indexOf(SEP, b + SEP.length);
    b = b2 < 0 ? texto.length : b2;
  }
  // Bloques larguísimos: recortamos alrededor de la coincidencia.
  let cortadoIzq = false;
  let cortadoDer = false;
  if (inicio - a > margen + 40) {
    a = texto.lastIndexOf(' ', inicio - margen);
    cortadoIzq = true;
  }
  if (b - fin > margen + 60) {
    b = texto.indexOf(' ', fin + margen);
    if (b < 0) b = texto.length;
    cortadoDer = true;
  }
  let s = texto.slice(a, b).replace(/^[\s·]+|[\s·]+$/g, '').replace(/\s*·\s*/g, ' · ');
  if (cortadoIzq) s = '…' + s;
  if (cortadoDer) s += '…';
  return s;
}

function aIsoArgentina(anio, mes, dia, hora = 0, minuto = 0) {
  const mm = String(mes + 1).padStart(2, '0');
  const dd = String(dia).padStart(2, '0');
  const hh = String(hora).padStart(2, '0');
  const mi = String(minuto).padStart(2, '0');
  const d = new Date(`${anio}-${mm}-${dd}T${hh}:${mi}:00-03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Busca una fecha futura en un texto corto. Devuelve { fecha: Date, aproximada } o null. */
export function extraerFecha(texto, ahora = new Date()) {
  const t = sinAcentos(texto);
  const hm = t.match(/\b(\d{1,2})(?::(\d{2}))?\s?(?:hs|h|horas)\b/) || t.match(/\b(\d{1,2}):(\d{2})\b/);
  const hora = hm ? Math.min(23, Number(hm[1])) : 0;
  const minuto = hm && hm[2] ? Number(hm[2]) : 0;
  const hoyAR = new Date(ahora.getTime() - 3 * 3600e3); // fecha calendario en Argentina
  const anioActual = hoyAR.getUTCFullYear();

  const candidatos = [];
  for (const m of t.matchAll(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\b/g)) {
    const dia = Number(m[1]);
    const mes = Number(m[2]) - 1;
    if (dia < 1 || dia > 31 || mes < 0 || mes > 11) continue;
    // "3/4 jorts", "1/2 manga": fracciones de largo, no fechas.
    const despues = t.slice(m.index + m[0].length, m.index + m[0].length + 12);
    const antes = t.slice(Math.max(0, m.index - 12), m.index);
    if (/(piezas?|talles?|pack|unidad(es)?|x)\s*$/.test(antes)) continue;
    if (!m[3] && /^\s*[a-z]/.test(despues) && !/^\s*(a las|al|hs|h\b|horas|desde|hasta|de|del|y\b)/.test(despues)) continue;
    let anio = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : anioActual;
    let d = aIsoArgentina(anio, mes, dia, hora, minuto);
    if (d && !m[3] && d.getTime() < ahora.getTime() - 86400e3 * 60) d = aIsoArgentina(anio + 1, mes, dia, hora, minuto);
    if (d) candidatos.push({ fecha: d, aproximada: false });
  }
  for (const m of t.matchAll(new RegExp(`\\b(\\d{1,2})\\s+de\\s+(${MESES.join('|')})\\b`, 'g'))) {
    const dia = Number(m[1]);
    const mes = MESES.indexOf(m[2]);
    let d = aIsoArgentina(anioActual, mes, dia, hora, minuto);
    if (d && d.getTime() < ahora.getTime() - 86400e3 * 60) d = aIsoArgentina(anioActual + 1, mes, dia, hora, minuto);
    if (d) candidatos.push({ fecha: d, aproximada: false });
  }
  if (!candidatos.length) {
    const dm = t.match(new RegExp(`\\b(hoy|manana|${DIAS.join('|')})\\b`));
    if (dm) {
      const hoy = hoyAR.getUTCDay();
      let suma = 0;
      if (dm[1] === 'manana') suma = 1;
      else if (dm[1] !== 'hoy') suma = (DIAS.indexOf(dm[1]) - hoy + 7) % 7;
      const base = new Date(hoyAR.getTime() + suma * 86400e3);
      const d = aIsoArgentina(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hora, minuto);
      if (d) candidatos.push({ fecha: d, aproximada: true });
    }
  }
  const futuros = candidatos.filter((c) => c.fecha.getTime() > ahora.getTime() - 6 * 3600e3 && c.fecha.getTime() < ahora.getTime() + 120 * 86400e3);
  if (candidatos.length && !futuros.length) return { pasada: true };
  futuros.sort((a, b) => a.fecha - b.fecha);
  return futuros[0] || null;
}

const PATRONES_DROP = [
  { tipo: 'anuncio', re: /\b(pr[oó]xim[oa]|nuev[oa]|new|next|upcoming)\s+(drop|lanzamiento|ingreso|release|colecci[oó]n|c[aá]psula)\b/gi },
  { tipo: 'anuncio', re: /\b(drop|lanzamiento|release)\b[^·.!?]{0,50}\b(\d{1,2}[/.-]\d{1,2}|\d{1,2}\s+de\s+[a-z]+|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|hoy|ma[ñn]ana|\d{1,2}\s?hs)\b/gi },
  { tipo: 'anuncio', re: /\b(coming soon|pr[oó]ximamente|se viene|muy pronto|lanzamos|sale el|llega el|disponible (?:desde|a partir))\b/gi, requiereContexto: true },
  { tipo: 'preventa', re: /\b(pre[\s-]?venta|pre[\s-]?order|pre[\s-]?sale)\b/gi },
];
const CONTEXTO_DROP = /(drop|colecci[oó]n|c[aá]psula|temporada|release|season|ss\d{2}|fw\d{2}|aw\d{2})/i;

/**
 * Señales de que una marca está por lanzar algo.
 * Devuelve [{ tipo, texto, fecha?, aproximada? }] (máx. 3).
 */
export function detectarDrops(html, { urlFinal = '', ahora = new Date() } = {}) {
  const senales = [];
  if (/\/password\/?($|\?)/.test(urlFinal) || /template-password|password-page|shopify-section-password|storefront-password/i.test(html.slice(0, 200000))) {
    senales.push({ tipo: 'tienda-cerrada', texto: 'La tienda está cerrada con contraseña. Muchas marcas lo hacen justo antes de un drop.' });
  }

  const cuentaRegresiva = /(countdown|cuenta[-_\s]?regresiva|data-countdown|flipdown|flip-?clock|timer-(?:wrapper|container|block))/i.exec(html);
  if (cuentaRegresiva) {
    const zona = html.slice(Math.max(0, cuentaRegresiva.index - 1500), cuentaRegresiva.index + 3000);
    let fecha = null;
    const m =
      zona.match(/data-(?:date|countdown|end|deadline|target|time|fecha)[\w-]*\s*=\s*["']([^"']{8,40})["']/i) ||
      zona.match(/new Date\(\s*["']([^"']{8,40})["']\s*\)/i) ||
      zona.match(/["'](20\d{2}-\d{2}-\d{2}[T ][\d:]{5,8}(?:[+-]\d{2}:?\d{2}|Z)?)["']/);
    if (m) {
      const d = new Date(/^\d+$/.test(m[1]) ? Number(m[1]) * (m[1].length <= 10 ? 1000 : 1) : m[1].replace(' ', 'T'));
      if (!Number.isNaN(d.getTime()) && d.getTime() > ahora.getTime()) fecha = d;
    }
    // Sólo cuenta si se pudo leer la fecha y no es el reloj de una promo.
    const esPromo = /(oferta|sale|descuento|off|cyber|black|hot|termina|finaliza|ultimas horas|últimas horas)/i.test(zona.replace(/<[^>]+>/g, ' ').slice(0, 2500));
    if (fecha && !esPromo && fecha.getTime() < ahora.getTime() + 60 * 86400e3) {
      senales.push({ tipo: 'cuenta-regresiva', texto: 'Hay una cuenta regresiva en la portada de la tienda.', fecha: fecha.toISOString() });
    }
  }

  const texto = textoVisible(html);
  const vistos = new Set();
  for (const { tipo, re, requiereContexto } of PATRONES_DROP) {
    re.lastIndex = 0;
    for (const m of texto.matchAll(re)) {
      const snippet = recorte(texto, m.index, m.index + m[0].length);
      if (requiereContexto && !CONTEXTO_DROP.test(snippet)) continue;
      const clave = sinAcentos(snippet).replace(/[^a-z0-9]/g, '').slice(0, 60);
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      if (/[<>{}]|=["']/.test(snippet)) continue; // código, no texto
      const f = extraerFecha(snippet, ahora);
      if (f?.pasada) continue; // aviso viejo que quedó publicado
      // Etiquetas cortas sin fecha ("NEW DROP · SHOP ALL") suelen ser nombres de categoría.
      if (!f?.fecha && snippet.replace(/[\s·]+/g, ' ').length < 28) continue;
      senales.push({ tipo, texto: snippet, fecha: f?.fecha?.toISOString() || null, aproximada: f?.aproximada || false });
      if (senales.length >= 4) break;
    }
  }
  const orden = { 'tienda-cerrada': 0, 'cuenta-regresiva': 1, anuncio: 2, preventa: 3 };
  return senales.sort((a, b) => (orden[a.tipo] - orden[b.tipo]) || (b.fecha ? 1 : 0) - (a.fecha ? 1 : 0)).slice(0, 3);
}

const MEDIO_DE_PAGO = /(transferencia|efectivo|d[eé]bito|mercado\s?pago|dep[oó]sito|cbu|bancari|cuenta\s?dni|modo\b|tarjeta|banco|visa|master)/i;
const BIENVENIDA = /(primera compra|newsletter|suscrib|registr|cup[oó]n de bienvenida)/i;

/**
 * Promos visibles en la portada. Devuelve [{ tipo, texto, porcentaje? }]
 * tipo: general | medio-de-pago | bienvenida | evento | cuotas | envio
 */
export function detectarPromos(html) {
  const texto = textoVisible(html);
  const promos = [];
  const agregar = (p) => {
    if (/[<>{}]|=["']/.test(p.texto)) return;
    const clave = `${p.tipo}:${p.porcentaje ?? sinAcentos(p.texto).slice(0, 40)}`;
    if (promos.some((x) => x.clave === clave || x.texto === p.texto)) return;
    promos.push({ ...p, clave });
  };
  for (const m of texto.matchAll(/(?:hasta\s+(?:un\s+)?)?(?<!\d)(\d{1,2})\s?%\s?(?:de\s+)?(off|desc(?:uento)?|dto\.?|ahorro)?/gi)) {
    const pct = Number(m[1]);
    if (pct < 5 || pct > 80) continue;
    // El tipo se decide con el bloque de texto donde aparece (no con lo que hay alrededor en la página).
    const ini = texto.lastIndexOf(' · ', m.index);
    const finB = texto.indexOf(' · ', m.index + m[0].length);
    const ventana = texto.slice(ini < 0 ? 0 : ini, finB < 0 ? texto.length : finB);
    if (!m[2] && !/(off|descuento|dto|sale|rebaja|promo|ahorr)/i.test(ventana)) continue;
    const tipo = MEDIO_DE_PAGO.test(ventana) ? 'medio-de-pago' : BIENVENIDA.test(ventana) ? 'bienvenida' : 'general';
    agregar({ tipo, porcentaje: pct, texto: recorte(texto, m.index, m.index + m[0].length, 45) });
  }
  for (const m of texto.matchAll(/\b([2-6])\s?x\s?([1-5])\b/gi)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (b >= a) continue;
    agregar({ tipo: 'general', porcentaje: Math.round((1 - b / a) * 100), texto: recorte(texto, m.index, m.index + m[0].length, 45) });
  }
  for (const m of texto.matchAll(/\b(hot\s?sale|cyber\s?(?:monday|week|days)|black\s?(?:friday|week)|summer\s?sale|winter\s?sale|mid\s?season\s?sale|end\s?of\s?season|liquidaci[oó]n|rebajas|segunda\s+unidad|2da\s+unidad|sale\s+final|final\s+sale)\b/gi)) {
    agregar({ tipo: 'evento', texto: recorte(texto, m.index, m.index + m[0].length, 45) });
  }
  const cuotas = texto.match(/\b(\d{1,2})\s+cuotas\s+sin\s+inter[eé]s/i);
  if (cuotas && Number(cuotas[1]) >= 3) agregar({ tipo: 'cuotas', texto: `${cuotas[1]} cuotas sin interés` });
  const orden = { general: 0, evento: 1, 'medio-de-pago': 2, cuotas: 3, bienvenida: 4 };
  return promos
    .sort((a, b) => orden[a.tipo] - orden[b.tipo] || (b.porcentaje || 0) - (a.porcentaje || 0))
    .slice(0, 4)
    .map(({ clave, ...p }) => p);
}
