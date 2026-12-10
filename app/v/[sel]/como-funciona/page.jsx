import Link from 'next/link';
import { SITIO } from '@/lib/sitio.mjs';
import { cargarDatos } from '@/lib/datos.mjs';

export const metadata = { title: 'Cómo funciona', description: `De dónde salen los datos de ${SITIO.nombre}, cada cuánto se actualizan y qué límites tienen.` };

const EJEMPLO = `[
  {
    "marca": "bullbenny",
    "titulo": "Drop de verano",
    "fecha": "2026-12-20T20:00:00-03:00",
    "fuente": "https://www.instagram.com/p/XXXXXXXX/",
    "nota": "Remeras y bermudas. Sale por la web."
  }
]`;

export default async function ComoFunciona() {
  const datos = await cargarDatos();
  const sinWeb = datos.marcas.filter((m) => !m.url).map((m) => m.nombre);
  return (
    <div className="contenedor">
      <div className="cabeza-pagina">
        <h1>Cómo funciona</h1>
        <p>{SITIO.nombre} no vende nada: junta lo que cada marca publica en su tienda y te lleva a ella para comprar.</p>
      </div>
      <div className="texto ancho-texto">
        <h2>De dónde salen los datos</h2>
        <p>
          Un robot entra a la tienda online de cada marca a las {SITIO.horarios} (hora argentina). Reconoce sola la plataforma de la tienda
          (Tiendanube, Shopify, VTEX, WooCommerce u otra) y lee el catálogo público: nombre, foto, precio, precio tachado y stock. Respeta las
          reglas de cada sitio para robots (robots.txt), espacia los pedidos para no cargar las tiendas y se identifica como VidrieraBot.
        </p>
        <p>
          Cada producto se clasifica por tipo de prenda a partir de su nombre. Por eso el buscador entiende que “hoodie” y “buzo canguro” son
          buzos, o que una “Denim Jacket” es una campera y no un jean.
        </p>

        <h2>Descuentos</h2>
        <p>
          Un producto está en oferta cuando la tienda muestra un precio tachado, o cuando el robot ve que bajó de precio desde la lectura
          anterior (en ese caso dice “bajó de $…”). Los descuentos por pagar con transferencia no cuentan como rebaja porque los tienen casi
          todas las tiendas; aparecen aparte en el ranking.
        </p>

        <h2>Drops</h2>
        <p>
          Un drop que ya salió se detecta comparando lecturas: si una marca suma 3 o más productos nuevos, aparece en “Acaba de salir”. Los
          drops que se vienen salen de avisos en la portada de la tienda (“próximo drop”, “preventa”, cuentas regresivas, tienda cerrada con
          contraseña) y de los que se cargan a mano.
        </p>

        <h2 id="drops-a-mano">Cargar un drop a mano</h2>
        <p>
          Muchas marcas anuncian sus drops sólo en Instagram, que no se puede leer automáticamente. Para sumarlos, editá el archivo{' '}
          <code>data/drops-manuales.json</code> en GitHub (el lápiz arriba a la derecha del archivo) y guardá. En un minuto aparece en la
          página. El campo <code>marca</code> es el identificador que figura en la dirección de la ficha de cada marca (por ejemplo{' '}
          <code>/marcas/bullbenny</code>). La fecha va con la hora argentina (<code>-03:00</code>). Pasadas 12 horas de la fecha, el aviso
          desaparece solo.
        </p>
        <pre>{EJEMPLO}</pre>

        <h2>Lo que no se puede ver</h2>
        <p>
          {sinWeb.length ? `${sinWeb.join(', ')} ${sinWeb.length === 1 ? 'vende' : 'venden'} sólo por Instagram, así que no ${sinWeb.length === 1 ? 'tiene' : 'tienen'} productos acá. ` : ''}
          Algunas tiendas no permiten robots o bloquean los pedidos automáticos; en{' '}
          <Link className="link" href="/marcas#estado">
            el estado de cada tienda
          </Link>{' '}
          figura qué pasó con cada una. Si una tienda falla, se siguen mostrando sus productos de la lectura anterior durante unos días.
        </p>

        <h2>Tus datos</h2>
        <p>
          No hay cuentas. Lo único que se guarda es la lista de marcas que elegís ver, en una cookie de tu navegador. Los links a productos
          te llevan directo a la tienda de la marca.
        </p>
      </div>
    </div>
  );
}
