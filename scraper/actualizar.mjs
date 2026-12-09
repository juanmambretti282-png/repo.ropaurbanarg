#!/usr/bin/env node
// Robot de actualización: lee la tienda de cada marca y escribe data/productos.json,
// data/resumen.json y data/historial.json.
//
// Uso:  node scraper/actualizar.mjs                 (todas las marcas)
//       node scraper/actualizar.mjs bullbenny vcp   (sólo esas; el resto queda como estaba)
import { readFile, writeFile, appendFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from './config.mjs';
import { pedir, BloqueadoPorRobots } from './http.mjs';
import { imagenChica, iconoDeTienda } from './extraer.mjs';
import { detectarPlataforma, esPaginaDeBloqueo } from './plataformas/detectar.mjs';
import { leerShopify } from './plataformas/shopify.mjs';
import { leerTiendanube } from './plataformas/tiendanube.mjs';
import { leerVtex } from './plataformas/vtex.mjs';
import { leerWooCommerce } from './plataformas/woocommerce.mjs';
import { leerGenerico } from './plataformas/generico.mjs';
import { detectarDrops, detectarPromos } from './senales.mjs';
import { clasificar, esRopa, paraQuien, normalizarTalle, ordenarTalles } from '../lib/prendas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(RAIZ, 'data');
const DIA = 86400e3;

const LECTORES = { shopify: leerShopify, tiendanube: leerTiendanube, vtex: leerVtex, woocommerce: leerWooCommerce };

async function leerJson(nombre, porDefecto) {
  try {
    return JSON.parse(await readFile(path.join(DATA, nombre), 'utf8'));
  } catch {
    return porDefecto;
  }
}

const mensaje = (e) => (e?.message || String(e)).slice(0, 180);

export function variantesDeUrl(url) {
  const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
  const host = u.host.toLowerCase();
  if (/^[\d.]+(:\d+)?$|^localhost/.test(host)) return [`https://${host}`, `http://${host}`];
  const otro = host.startsWith('www.') ? host.slice(4) : `www.${host}`;
  return [...new Set([`https://${host}`, `https://${otro}`, `http://${host}`])];
}

async function abrirPortada(url, señal) {
  let ultimo = null;
  for (const cand of variantesDeUrl(url)) {
    let r;
    try {
      r = await pedir(`${cand}/`, { señal, intentos: 1 });
    } catch (e) {
      if (e instanceof BloqueadoPorRobots) throw e;
      ultimo = { error: mensaje(e) };
      continue;
    }
    const esPassword = /\/password/.test(r.url) || (r.status === 401 && /password/i.test(r.texto));
    if ((r.ok || esPassword) && r.texto) {
      return { base: new URL(r.url).origin, html: r.texto, urlFinal: r.url, headers: r.headers, cerrada: esPassword };
    }
    ultimo = r;
    if (señal?.aborted) break;
  }
  throw new Error(ultimo?.error ? `la tienda no responde (${ultimo.error})` : `la tienda respondió con error ${ultimo?.status}`);
}

async function procesarMarca(marca, previos) {
  const t0 = Date.now();
  const res = { estado: 'error', plataforma: null, items: [], senales: [], promos: [], nota: null, error: null, url: marca.url || null };
  if (!marca.url) {
    res.estado = 'sin-tienda';
    res.nota = marca.instagram ? 'Vende por Instagram: no hay catálogo web para leer.' : 'No tiene tienda online cargada.';
    return res;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), CONFIG.segundosPorMarca * 1000);
  try {
    const portada = await abrirPortada(marca.url, ctrl.signal);
    res.url = portada.base;
    res.titulo = (portada.html.match(/<title[^>]*>([^<]{0,120})/i)?.[1] || '').replace(/\s+/g, ' ').trim() || null;
    if (esPaginaDeBloqueo(portada.html)) {
      res.estado = 'bloqueado';
      res.error = 'La tienda muestra una verificación anti-robots: no deja leer su catálogo de forma automática.';
      return res;
    }
    res.plataforma = marca.plataforma || detectarPlataforma(portada.html, portada.headers);
    res.icono = iconoDeTienda(portada.html, portada.urlFinal || portada.base);
    res.senales = detectarDrops(portada.html, { urlFinal: portada.urlFinal });
    res.promos = detectarPromos(portada.html);
    if (portada.cerrada) {
      res.estado = 'cerrada';
      res.nota = 'La tienda está cerrada con contraseña.';
      return res;
    }
    const opciones = {
      max: CONFIG.maxProductosPorMarca,
      señal: ctrl.signal,
      maxPaginas: CONFIG.maxPaginasListado,
      maxPaginasProducto: CONFIG.maxPaginasProductoPorCorrida,
      previos,
      portada: portada.html,
    };
    let items = [];
    // Si la plataforma es conocida se usa su lector; si no, se prueban los catálogos públicos más comunes.
    const candidatos = LECTORES[res.plataforma]
      ? [res.plataforma]
      : res.plataforma === 'magento'
        ? []
        : ['shopify', 'vtex', 'woocommerce'];
    const fallas = [];
    for (const nombre of candidatos) {
      if (ctrl.signal.aborted) break;
      try {
        items = await LECTORES[nombre](portada.base, opciones);
        if (items.length) {
          if (nombre !== res.plataforma) res.plataforma = nombre;
          break;
        }
      } catch (e) {
        fallas.push(`${nombre}: ${mensaje(e)}`);
      }
    }
    if (!items.length && fallas.length && LECTORES[res.plataforma]) res.nota = `El lector de ${res.plataforma} falló (${fallas[0]}); se usó el lector genérico.`;
    if (!items.length && !ctrl.signal.aborted) items = await leerGenerico(portada.base, opciones);
    if (!items.length) throw new Error('no se encontraron productos');
    res.items = items;
    res.estado = 'ok';
    if (ctrl.signal.aborted) res.nota = `Lectura parcial: se cortó a los ${CONFIG.segundosPorMarca} s.`;
  } catch (e) {
    res.estado = e instanceof BloqueadoPorRobots ? 'bloqueado' : 'error';
    res.error = e instanceof BloqueadoPorRobots ? `La tienda no permite robots (${mensaje(e)}).` : ctrl.signal.aborted ? `Se pasó del tiempo máximo (${CONFIG.segundosPorMarca} s).` : mensaje(e);
  } finally {
    clearTimeout(timer);
    res.duracion = Math.round((Date.now() - t0) / 100) / 10;
  }
  return res;
}

/**
 * Arma los productos de una marca a partir de lo leído y del historial.
 * Un producto cuenta como "nuevo" si la tienda da su fecha de publicación, o si no estaba en la corrida
 * anterior. Esto último tiene dos excepciones, porque si no aparecen drops que no existieron:
 * - `puedeSerNuevo(item)` devuelve false (por ejemplo, el lector genérico abre pocas páginas por corrida
 *   y va descubriendo productos viejos de a poco);
 * - aparecen de golpe muchos productos respecto de los que ya se conocían: casi siempre es que el robot
 *   empezó a leer partes del catálogo que antes no veía (una "puesta al día"), no un lanzamiento.
 */
function construirProductos(marca, items, historial, ahora, marcaConocida, { puedeSerNuevo = () => true } = {}) {
  const ahoraIso = ahora.toISOString();
  const salida = new Map();
  const aparecidos = []; // [id, h] de los que no estaban antes y no traen fecha de la tienda
  let conocidos = 0;
  for (const it of items) {
    if (!it?.nombre || !it.url || !(it.precio > 0)) continue;
    if (it.precio < 300 || it.precio > 50_000_000) continue; // precios absurdos: dato roto
    let clave = it.idPlataforma;
    if (!clave) {
      try {
        clave = new URL(it.url).pathname;
      } catch {
        continue;
      }
    }
    const id = `${marca.slug}:${clave}`;
    if (salida.has(id)) continue;

    const precio = Math.round(it.precio);
    const antes = it.antes && it.antes > it.precio * 1.03 && it.antes < it.precio * 10 ? Math.round(it.antes) : null;

    const h = historial.productos[id] || {};
    const yaVisto = Boolean(h.u);
    let visto = h.v ?? null;
    const fechaPlataforma = it.fecha ? new Date(it.fecha) : null;
    if (fechaPlataforma && !Number.isNaN(fechaPlataforma.getTime()) && fechaPlataforma <= ahora) {
      const iso = fechaPlataforma.toISOString();
      if (!visto || iso < visto) visto = iso;
    }
    if (yaVisto) conocidos++;
    if (!visto && marcaConocida && !yaVisto && puedeSerNuevo(it)) aparecidos.push([id, h]); // apareció entre esta corrida y la anterior

    // Seguimiento de precio: si bajó desde la última vez, se recuerda el precio anterior por 14 días.
    if (h.p != null && precio !== h.p) {
      if (precio < h.p) {
        h.pa = h.p;
        h.fa = ahoraIso;
      } else {
        delete h.pa;
        delete h.fa;
      }
    }
    h.p = precio;
    h.u = ahoraIso;
    if (visto) h.v = visto;
    historial.productos[id] = h;

    let bajo = null;
    if (!antes && h.pa && h.pa > precio * 1.03 && ahora - new Date(h.fa) < 14 * DIA) bajo = h.pa;

    let cat = clasificar(it.nombre, it.pistas || '');
    if (cat === 'otro' && it.catPrevia) cat = it.catPrevia;
    if (!esRopa(it.nombre, cat)) continue; // perfumes, cuchillos, mates…
    let rutaUrl = '';
    try {
      rutaUrl = new URL(it.url).pathname;
    } catch {}
    const para = it.para || paraQuien(`${it.pistas || ''} ${it.nombre} ${rutaUrl}`) || marca.para || null;
    const talles = ordenarTalles((it.talles || []).map(normalizarTalle).filter(Boolean));

    const p = {
      id,
      marca: marca.slug,
      nombre: it.nombre.replace(/\s+/g, ' ').trim().slice(0, 140),
      url: it.url,
      img: imagenChica(it.img) || null,
      precio,
      stock: it.stock !== false,
      cat,
    };
    if (antes) p.antes = antes;
    if (bajo) p.bajo = bajo;
    if (visto) p.visto = visto;
    if (it.preventa) p.preventa = true;
    if (para) p.para = para;
    if (talles.length) p.talles = talles;
    if (it.leido) p.leido = it.leido;
    salida.set(id, p);
  }
  const puestaAlDia = aparecidos.length > Math.max(CONFIG.minimoPuestaAlDia, conocidos * CONFIG.parteSospechosa);
  if (!puestaAlDia) {
    for (const [id, h] of aparecidos) {
      h.v = ahoraIso;
      const p = salida.get(id);
      if (p) p.visto = ahoraIso;
    }
  }
  const lista = [...salida.values()]
    .sort((a, b) => (b.visto || '').localeCompare(a.visto || ''))
    .slice(0, CONFIG.maxProductosPorMarca);
  if (puestaAlDia) lista.puestaAlDia = aparecidos.length;
  return lista;
}

/** Huella corta de una dirección, para recordar qué productos tenía el sitemap sin guardar las URLs enteras. */
function huella(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

async function enParalelo(items, n, fn) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        await fn(items[idx], idx);
      }
    }),
  );
}

function lineaConsola(marca, r, cantidad) {
  const ok = r.estado === 'ok';
  const icono = ok ? '✓' : r.estado === 'sin-tienda' ? '·' : '✗';
  const detalle = ok ? `${cantidad} productos` : r.error || r.nota || r.estado;
  return `${icono} ${marca.nombre.padEnd(28)} ${(r.plataforma || '-').padEnd(12)} ${String(detalle).slice(0, 90)}  ${r.duracion ?? 0}s`;
}

async function main() {
  const inicio = Date.now();
  const ahora = new Date();
  const limite = inicio + CONFIG.minutosPorCorrida * 60e3;
  const soloEstas = new Set(process.argv.slice(2).filter((a) => !a.startsWith('-')));

  const marcas = await leerJson('marcas.json', []);
  const anterior = await leerJson('productos.json', { productos: [] });
  const resumenAnterior = await leerJson('resumen.json', { marcas: {} });
  const historial = await leerJson('historial.json', { marcas: {}, productos: {} });
  historial.marcas ||= {};
  historial.productos ||= {};

  const previosPorMarca = new Map();
  for (const p of anterior.productos || []) {
    if (!previosPorMarca.has(p.marca)) previosPorMarca.set(p.marca, []);
    previosPorMarca.get(p.marca).push(p);
  }

  const resultados = new Map();
  // Primero las marcas que hace más tiempo que no se intentan: si una corrida se queda sin tiempo,
  // la próxima arranca por las que quedaron pendientes.
  const aProcesar = marcas
    .filter((m) => !soloEstas.size || soloEstas.has(m.slug))
    .sort((a, b) => (resumenAnterior.marcas?.[a.slug]?.intento || '').localeCompare(resumenAnterior.marcas?.[b.slug]?.intento || ''));
  console.log(`Leyendo ${aProcesar.length} marcas…\n`);

  await enParalelo(aProcesar, CONFIG.marcasEnParalelo, async (marca) => {
    if (Date.now() > limite) {
      resultados.set(marca.slug, { estado: 'pendiente', error: 'No entró en el tiempo de esta corrida.', items: [], senales: [], promos: [] });
      return;
    }
    const r = await procesarMarca(marca, previosPorMarca.get(marca.slug) || []);
    resultados.set(marca.slug, r);
  });

  const productos = [];
  const resumen = { generado: ahora.toISOString(), duracionSegundos: 0, marcas: {} };
  const tabla = [];

  for (const marca of marcas) {
    const previos = previosPorMarca.get(marca.slug) || [];
    const prevRes = resumenAnterior.marcas?.[marca.slug] || {};
    const r = resultados.get(marca.slug);
    if (!r) {
      // No se procesó en esta corrida (se pidió sólo un subconjunto): queda todo como estaba.
      productos.push(...previos);
      if (resumenAnterior.marcas?.[marca.slug]) resumen.marcas[marca.slug] = prevRes;
      continue;
    }
    const hm = historial.marcas[marca.slug] || {};
    let lista = [];
    let datosAnteriores = false;
    if (r.estado === 'ok') {
      // Con el lector genérico, sólo es nuevo lo que no figuraba en el sitemap de la corrida anterior.
      const mapa = r.items.mapa;
      const mapaPrevio = mapa && hm.mapa ? new Set(hm.mapa) : null;
      const puedeSerNuevo = mapa ? (it) => Boolean(mapaPrevio) && !mapaPrevio.has(huella(it.url)) : undefined;
      lista = construirProductos(marca, r.items, historial, ahora, Boolean(hm.primera), { puedeSerNuevo });
      if (mapa) hm.mapa = mapa.map(huella);
      else delete hm.mapa;
      if (lista.puestaAlDia) {
        const aviso = `${lista.puestaAlDia} productos aparecieron de golpe: se tomaron como catálogo que antes no se leía, no como drop.`;
        r.nota = r.nota ? `${r.nota} ${aviso}` : aviso;
      }
      hm.primera ||= ahora.toISOString();
      hm.ultimoOk = ahora.toISOString();
    } else if (previos.length && hm.ultimoOk && ahora - new Date(hm.ultimoOk) < CONFIG.diasDeGracia * DIA) {
      lista = previos;
      datosAnteriores = true;
    }
    historial.marcas[marca.slug] = hm;
    productos.push(...lista);

    const preventas = lista.filter((p) => p.preventa).length;
    const senales = [...(r.senales || [])];
    if (preventas && !senales.some((s) => s.tipo === 'preventa')) {
      senales.push({ tipo: 'preventa', texto: `${preventas} ${preventas === 1 ? 'producto' : 'productos'} en preventa en la tienda.` });
    }

    resumen.marcas[marca.slug] = {
      estado: r.estado,
      plataforma: r.plataforma || prevRes.plataforma || null,
      url: r.url || marca.url || null,
      icono: r.icono || prevRes.icono || null,
      productos: lista.length,
      datosAnteriores,
      error: r.error || null,
      nota: r.nota || null,
      titulo: r.estado !== 'ok' ? r.titulo || null : undefined,
      senales: r.estado === 'pendiente' ? prevRes.senales || [] : senales,
      promos: r.estado === 'pendiente' ? prevRes.promos || [] : r.promos || [],
      ultimoOk: hm.ultimoOk || null,
      intento: r.estado === 'pendiente' ? prevRes.intento || null : ahora.toISOString(),
      duracion: r.duracion ?? null,
    };
    tabla.push(lineaConsola(marca, r, lista.length));
  }

  // Limpieza del historial.
  const corte = ahora - CONFIG.diasHistorial * DIA;
  for (const [id, h] of Object.entries(historial.productos)) {
    if (!h.u || new Date(h.u).getTime() < corte) delete historial.productos[id];
  }

  resumen.duracionSegundos = Math.round((Date.now() - inicio) / 1000);
  resumen.totalProductos = productos.length;

  const lineas = productos.map((p) => JSON.stringify(p)).join(',\n');
  await writeFile(path.join(DATA, 'productos.json'), `{"generado":${JSON.stringify(ahora.toISOString())},"productos":[\n${lineas}\n]}\n`);
  await writeFile(path.join(DATA, 'resumen.json'), JSON.stringify(resumen, null, 1) + '\n');
  const lineasHist = Object.entries(historial.productos)
    .map(([id, h]) => `${JSON.stringify(id)}:${JSON.stringify(h)}`)
    .join(',\n');
  await writeFile(path.join(DATA, 'historial.json'), `{"marcas":${JSON.stringify(historial.marcas)},\n"productos":{\n${lineasHist}\n}}\n`);

  const okCount = Object.values(resumen.marcas).filter((m) => m.estado === 'ok').length;
  console.log(tabla.join('\n'));
  console.log(`\nListo: ${productos.length} productos de ${okCount} marcas leídas bien, en ${resumen.duracionSegundos} s.`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = [
      `## Actualización de datos`,
      `${productos.length} productos · ${okCount} de ${marcas.length} marcas leídas bien · ${resumen.duracionSegundos} s`,
      '',
      '```',
      ...tabla,
      '```',
    ].join('\n');
    await appendFile(process.env.GITHUB_STEP_SUMMARY, md + '\n');
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

export { construirProductos, procesarMarca, huella };
