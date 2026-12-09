import Link from 'next/link';
import Ranking from '@/components/Ranking';
import Tarjeta from '@/components/Tarjeta';
import { cargarDatos } from '@/lib/datos.mjs';
import { datosVisibles } from '@/lib/seleccion.mjs';
import { rankingDescuentos } from '@/lib/analisis.mjs';
import { sinRepetidos } from '@/lib/nombres.mjs';

export const metadata = { title: 'Descuentos', description: 'Ranking de marcas argentinas con los descuentos más llamativos y las rebajas más grandes del día.' };

export default async function Descuentos() {
  const ahora = Date.now();
  const d = await datosVisibles(await cargarDatos());
  const filas = rankingDescuentos({ productos: d.productos, marcas: d.marcasVisibles, resumen: d.resumen });
  const grandes = sinRepetidos(d.productos.filter((p) => p.stock && p.desc > 0).sort((a, b) => b.desc - a.desc || a.precio - b.precio)).slice(0, 48);

  return (
    <div className="contenedor">
      <div className="cabeza-pagina">
        <h1>Descuentos</h1>
        <p>Qué tiendas tienen las rebajas más llamativas hoy, según los precios tachados que publica cada marca.</p>
      </div>

      <section aria-labelledby="ranking">
        <div className="seccion-cabeza">
          <div>
            <h2 id="ranking">Ranking de marcas</h2>
            <p>
              El puntaje pesa el descuento promedio de lo rebajado (40 %), qué parte del catálogo con stock está rebajada (25 %), la rebaja más
              grande (20 %) y el % de la promo general de la portada (15 %).
            </p>
          </div>
        </div>
        {filas.length ? <Ranking filas={filas} /> : <p className="suave">Todavía no hay marcas con rebajas detectadas.</p>}
        <p className="chico suave mt-5">
          No cuentan como rebaja los descuentos por pagar con transferencia o efectivo: se muestran aparte porque casi todas las tiendas los tienen.
        </p>
      </section>

      {grandes.length ? (
        <section className="seccion" aria-labelledby="grandes">
          <div className="seccion-cabeza">
            <div>
              <h2 id="grandes">Las rebajas más grandes</h2>
              <p>Productos con stock, ordenados por porcentaje de descuento.</p>
            </div>
            <Link className="link" href="/buscar?oferta=1&orden=descuento&vista=todo">
              Ver todas las ofertas
            </Link>
          </div>
          <ul className="grilla">
            {grandes.map((p) => (
              <li key={p.id}>
                <Tarjeta p={p} marca={d.marcaPorSlug.get(p.marca)} ahora={ahora} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
