// Pedidos HTTP educados: respeta robots.txt, espacia los pedidos a un mismo sitio,
// reintenta errores temporales y se identifica como robot.
import { gunzipSync } from 'node:zlib';
import { CONFIG } from './config.mjs';

const REPO = process.env.GITHUB_REPOSITORY ? `https://github.com/${process.env.GITHUB_REPOSITORY}` : 'https://github.com';
export const USER_AGENT = `Mozilla/5.0 (compatible; VidrieraBot/1.0; +${REPO})`;
const TOKEN_ROBOT = 'vidrierabot';

const ultimoPedido = new Map(); // host -> timestamp
const colaPorHost = new Map(); // host -> promesa en curso (serializa los pedidos al mismo host)
const robotsCache = new Map(); // origen -> Promise<{ reglas, sitemaps }>

export class BloqueadoPorRobots extends Error {
  constructor(url) {
    super(`robots.txt no permite leer ${new URL(url).pathname}`);
    this.name = 'BloqueadoPorRobots';
  }
}

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function turnoDelHost(host) {
  const anterior = colaPorHost.get(host) || Promise.resolve();
  let liberar;
  const actual = new Promise((r) => (liberar = r));
  colaPorHost.set(host, anterior.then(() => actual));
  await anterior;
  const espera = (ultimoPedido.get(host) || 0) + CONFIG.pausaEntrePedidosMs - Date.now();
  if (espera > 0) await dormir(espera);
  ultimoPedido.set(host, Date.now());
  return liberar;
}

/**
 * Pide una URL y devuelve { ok, status, url, texto, headers }.
 * Nunca tira excepción por errores de red: devuelve ok=false con `error`.
 */
export async function pedir(url, { aceptar = 'text/html,application/xhtml+xml', respetarRobots = true, intentos = 2, señal } = {}) {
  if (respetarRobots && !(await permitido(url))) throw new BloqueadoPorRobots(url);
  const host = new URL(url).host;
  let ultimoError = null;
  for (let intento = 0; intento <= intentos; intento++) {
    const liberar = await turnoDelHost(host);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CONFIG.timeoutPedidoMs);
    const onAbort = () => ctrl.abort();
    señal?.addEventListener('abort', onAbort);
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: ctrl.signal,
        headers: {
          'user-agent': USER_AGENT,
          accept: aceptar,
          'accept-language': 'es-AR,es;q=0.9,en;q=0.6',
        },
      });
      let texto;
      if (/\.gz($|\?)/.test(url) || /gzip/.test(res.headers.get('content-type') || '')) {
        const buf = Buffer.from(await res.arrayBuffer());
        try {
          texto = gunzipSync(buf).toString('utf8');
        } catch {
          texto = buf.toString('utf8');
        }
      } else {
        texto = await res.text();
      }
      const reintentable = res.status === 429 || res.status >= 500;
      if (reintentable && intento < intentos) {
        ultimoError = `HTTP ${res.status}`;
        await dormir(2000 * (intento + 1));
        continue;
      }
      return { ok: res.ok, status: res.status, url: res.url || url, texto, headers: res.headers };
    } catch (e) {
      ultimoError = e?.name === 'AbortError' ? 'tiempo de espera agotado' : e?.cause?.code || e?.message || String(e);
      if (señal?.aborted) break;
      if (intento < intentos) await dormir(1500 * (intento + 1));
    } finally {
      clearTimeout(timer);
      señal?.removeEventListener('abort', onAbort);
      liberar();
    }
  }
  return { ok: false, status: 0, url, texto: '', headers: new Headers(), error: ultimoError };
}

export async function pedirJson(url, opciones = {}) {
  const r = await pedir(url, { aceptar: 'application/json,text/plain;q=0.8,*/*;q=0.5', ...opciones });
  if (!r.ok) return { ...r, datos: null };
  try {
    return { ...r, datos: JSON.parse(r.texto) };
  } catch {
    return { ...r, ok: false, datos: null, error: 'la respuesta no es JSON' };
  }
}

// ---------- robots.txt ----------

export function parsearRobots(texto) {
  const grupos = [];
  let actual = null;
  let ultimaFueAgente = false;
  const sitemaps = [];
  for (const crudo of texto.split(/\r?\n/)) {
    const linea = crudo.replace(/#.*$/, '').trim();
    if (!linea) continue;
    const i = linea.indexOf(':');
    if (i < 0) continue;
    const campo = linea.slice(0, i).trim().toLowerCase();
    const valor = linea.slice(i + 1).trim();
    if (campo === 'sitemap') {
      if (valor) sitemaps.push(valor);
      continue;
    }
    if (campo === 'user-agent') {
      if (!actual || !ultimaFueAgente) {
        actual = { agentes: [], reglas: [] };
        grupos.push(actual);
      }
      actual.agentes.push(valor.toLowerCase());
      ultimaFueAgente = true;
      continue;
    }
    ultimaFueAgente = false;
    if (!actual) continue;
    if (campo === 'allow' || campo === 'disallow') actual.reglas.push({ permitir: campo === 'allow', patron: valor });
  }
  const propio = grupos.filter((g) => g.agentes.some((a) => a !== '*' && TOKEN_ROBOT.includes(a)));
  const elegidos = propio.length ? propio : grupos.filter((g) => g.agentes.includes('*'));
  const reglas = elegidos.flatMap((g) => g.reglas).filter((r) => r.patron || r.permitir === false);
  return { reglas, sitemaps };
}

function patronARegex(patron) {
  const fin = patron.endsWith('$');
  const cuerpo = (fin ? patron.slice(0, -1) : patron)
    .split('*')
    .map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp('^' + cuerpo + (fin ? '$' : ''));
}

export function rutaPermitida(reglas, ruta) {
  let mejor = null;
  for (const r of reglas) {
    if (!r.patron) continue; // "Disallow:" vacío = permitir todo
    if (!patronARegex(r.patron).test(ruta)) continue;
    const largo = r.patron.length;
    if (!mejor || largo > mejor.largo || (largo === mejor.largo && r.permitir)) mejor = { largo, permitir: r.permitir };
  }
  return mejor ? mejor.permitir : true;
}

async function robotsDe(origen) {
  if (!robotsCache.has(origen)) {
    robotsCache.set(
      origen,
      (async () => {
        const r = await pedir(`${origen}/robots.txt`, { respetarRobots: false, aceptar: 'text/plain,*/*', intentos: 1 });
        if (r.status >= 500) return { reglas: [{ permitir: false, patron: '/' }], sitemaps: [] };
        if (!r.ok || /<html/i.test(r.texto.slice(0, 500))) return { reglas: [], sitemaps: [] };
        return parsearRobots(r.texto);
      })(),
    );
  }
  return robotsCache.get(origen);
}

export async function permitido(url) {
  const u = new URL(url);
  const { reglas } = await robotsDe(u.origin);
  return rutaPermitida(reglas, u.pathname + u.search);
}

export async function sitemapsDeRobots(origen) {
  const { sitemaps } = await robotsDe(origen);
  return sitemaps;
}
