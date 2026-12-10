// Fotos de producto en el tamaño justo. Las tiendas grandes (Shopify, Tiendanube, VTEX, WordPress con Jetpack)
// sirven la misma foto en varios anchos cambiando la dirección: así el navegador baja sólo el que necesita.
const ANCHOS = [320, 480, 640];

/** La dirección de la foto en otro ancho, o null si la tienda no lo permite. */
export function enAncho(url, ancho) {
  if (!url) return null;
  try {
    if (/cdn\.shopify\.com|\/cdn\/shop\//.test(url)) {
      const x = new URL(url);
      x.searchParams.set('width', String(ancho));
      return x.toString();
    }
    if (/mitiendanube\.com|tiendanube\.com|nuvemshop\.com/.test(url) && /-\d+-\d+\.(webp|jpe?g|png|gif)(\?|$)/i.test(url)) {
      return url.replace(/-(\d+)-(\d+)\.(webp|jpe?g|png|gif)(\?|$)/i, `-${ancho}-0.$3$4`);
    }
    if (/\/arquivos\/ids\/\d+/.test(url)) {
      return url.replace(/(\/arquivos\/ids\/\d+)(-\d+-(\d+|auto))?\//, `$1-${ancho}-auto/`);
    }
    if (/^https:\/\/i\d\.wp\.com\//.test(url)) {
      const x = new URL(url);
      x.searchParams.delete('fit');
      x.searchParams.set('w', String(ancho));
      return x.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/** srcset para <img>, o null si la tienda no ofrece otros anchos. */
export function variantes(url) {
  if (!enAncho(url, ANCHOS[0])) return null;
  // En srcset los espacios y las comas separan candidatos: algunas tiendas los tienen en el nombre del archivo.
  const seguro = (u) => u.replace(/ /g, '%20').replace(/,/g, '%2C');
  return ANCHOS.map((a) => `${seguro(enAncho(url, a))} ${a}w`).join(', ');
}
