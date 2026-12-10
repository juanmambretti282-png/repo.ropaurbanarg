'use server';
// Guarda qué marcas ocultar. Se hace en el servidor para que Next.js descarte las páginas que el navegador
// ya tenía precargadas con la selección anterior.
import { cookies } from 'next/headers';
import { cargarDatos } from './datos.mjs';
import { codificar, COOKIE_SELECCION, COOKIE_VIEJA, SIN_FILTRO } from './seleccion.mjs';

const UN_ANIO = 60 * 60 * 24 * 365;

export async function guardarSeleccion(ocultas) {
  const datos = await cargarDatos();
  const slugs = datos.marcas.map((m) => m.slug);
  const conocidas = new Set(slugs);
  const elegidas = new Set((Array.isArray(ocultas) ? ocultas : []).filter((s) => typeof s === 'string' && conocidas.has(s)));
  const codigo = codificar(elegidas, slugs);
  const almacen = await cookies();
  if (codigo === SIN_FILTRO) almacen.delete(COOKIE_SELECCION);
  else almacen.set(COOKIE_SELECCION, codigo, { path: '/', maxAge: UN_ANIO, sameSite: 'lax' });
  if (almacen.has(COOKIE_VIEJA)) almacen.delete(COOKIE_VIEJA);
  return codigo;
}
