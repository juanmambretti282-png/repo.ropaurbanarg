// Datos de una página según la selección de marcas que viene en la ruta (/v/<código>/...).
import { notFound } from 'next/navigation';
import { cargarDatos } from './datos.mjs';
import { decodificar, filtrarDatos } from './seleccion.mjs';

/** Devuelve los datos completos, las marcas ocultas y los datos filtrados. Un código inválido da 404. */
export async function cargarVista(params) {
  const { sel } = await params;
  const datos = await cargarDatos();
  const ocultas = decodificar(sel, datos.marcas.map((m) => m.slug));
  if (!ocultas) notFound();
  return { datos, ocultas, d: filtrarDatos(datos, ocultas) };
}
