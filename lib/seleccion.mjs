// Qué marcas eligió ver cada persona. Se guarda en una cookie del navegador.
import { cookies } from 'next/headers';

export const COOKIE_MARCAS = 'vidriera_ocultas';

export async function marcasOcultas() {
  const valor = (await cookies()).get(COOKIE_MARCAS)?.value || '';
  let texto = valor;
  try {
    texto = decodeURIComponent(valor);
  } catch {}
  return new Set(texto.split(',').filter(Boolean));
}

/** Datos filtrados según la selección de marcas de quien mira. */
export async function datosVisibles(datos) {
  const ocultas = await marcasOcultas();
  if (!ocultas.size) return { ...datos, ocultas, marcasVisibles: datos.marcas };
  return {
    ...datos,
    ocultas,
    marcasVisibles: datos.marcas.filter((m) => !ocultas.has(m.slug)),
    productos: datos.productos.filter((p) => !ocultas.has(p.marca)),
  };
}
