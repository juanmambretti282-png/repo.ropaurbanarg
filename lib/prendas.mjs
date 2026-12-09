// Vocabulario de prendas: normaliza texto, clasifica productos por tipo de prenda
// y arma los sinónimos que usa el buscador. Lo comparten el robot (scraper) y la web.

/** Pasa a minúsculas, saca acentos y símbolos, y unifica algunas grafías. */
export function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/&/g, ' y ')
    .replace(/\bt[\s-]?shirts?\b/g, 'tshirt')
    .replace(/\btraje\s+de\s+bano\b/g, 'malla')
    .replace(/\bpolo\s+shirts?\b/g, 'chomba')
    .replace(/\bshorts?\s+de\s+bano\b/g, 'malla short')
    .replace(/\bbombachas?\s+de\s+campo\b/g, 'pantalon bombacha')
    .replace(/\bsweat[\s-]?shirts?\b/g, 'sweatshirt')
    .replace(/\bsweat[\s-]?pants?\b/g, 'sweatpant')
    .replace(/\bover[\s-]?size(d)?\b/g, 'oversize')
    .replace(/\bwide[\s-]?leg\b/g, 'wideleg')
    .replace(/\bcrew[\s-]?neck\b/g, 'crewneck')
    .replace(/\bmedia\s+cana\b/g, 'mediacana')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

const PLURAL_ES = /(on|or|ol|al|el|il|in|an|en|un|er|ar|ul|ur)es$/;

/** Raíz muy simple para que "remeras" y "remera", o "pantalones" y "pantalón", coincidan. */
export function raiz(palabra) {
  const w = palabra;
  if (w.length <= 3 || /^\d/.test(w)) return w;
  if (PLURAL_ES.test(w) && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
  return w;
}

export function tokenizar(texto) {
  const n = normalizar(texto);
  if (!n) return [];
  return n.split(' ').filter(Boolean).map(raiz);
}

// Cada categoría: palabras en castellano (cuenta la primera que aparece en el nombre)
// y en inglés (cuenta la última, porque en inglés el sustantivo va al final: "Denim Jacket").
export const CATEGORIAS = [
  { id: 'remera', nombre: 'Remeras', es: ['remera', 'remeron', 'camiseta', 'playera'], en: ['tshirt', 'tee'] },
  { id: 'musculosa', nombre: 'Musculosas', es: ['musculosa'], en: ['tank', 'singlet'] },
  { id: 'camisa', nombre: 'Camisas', es: ['camisa', 'sobrecamisa', 'camisaco'], en: ['shirt', 'overshirt'] },
  { id: 'chomba', nombre: 'Chombas', es: ['chomba'], en: ['polo'] },
  { id: 'buzo', nombre: 'Buzos y hoodies', es: ['buzo', 'canguro', 'poleron', 'frisa', 'sudadera'], en: ['hoodie', 'hoody', 'sweatshirt', 'crewneck', 'hood'] },
  { id: 'sweater', nombre: 'Sweaters y tejidos', es: ['sweater', 'sueter', 'sweter', 'pullover', 'cardigan', 'tejido', 'polera', 'chaleco tejido'], en: ['knit', 'jumper', 'knitwear', 'turtleneck'] },
  { id: 'campera', nombre: 'Camperas', es: ['campera', 'chaqueta', 'parka', 'rompeviento', 'anorak', 'chamarra', 'camperon', 'inflable'], en: ['jacket', 'puffer', 'bomber', 'windbreaker', 'varsity', 'shell', 'softshell'] },
  { id: 'tapado', nombre: 'Tapados y pilotos', es: ['tapado', 'abrigo', 'piloto', 'gabardina', 'sobretodo', 'montgomery', 'poncho', 'ruana', 'kimono'], en: ['coat', 'trench', 'overcoat', 'raincoat'] },
  { id: 'chaleco', nombre: 'Chalecos', es: ['chaleco'], en: ['vest', 'gilet'] },
  { id: 'saco', nombre: 'Sacos y blazers', es: ['saco', 'americana'], en: ['blazer'] },
  { id: 'traje', nombre: 'Trajes', es: ['traje', 'ambo', 'smoking'], en: ['suit', 'tuxedo'] },
  { id: 'jean', nombre: 'Jeans', es: ['jean', 'vaquero'], en: ['denim'] },
  { id: 'pantalon', nombre: 'Pantalones', es: ['pantalon', 'babucha', 'chino', 'jogger', 'palazzo', 'jogging', 'bombacha'], en: ['pant', 'trouser', 'sweatpant', 'chinos', 'cargopant', 'track'] },
  { id: 'bermuda', nombre: 'Bermudas', es: ['bermuda'], en: [] },
  { id: 'short', nombre: 'Shorts', es: ['short'], en: ['jort'] },
  { id: 'malla', nombre: 'Mallas', es: ['malla', 'bikini', 'trikini', 'enteriza'], en: ['swim', 'swimwear', 'swimshort', 'boardshort', 'trunk'] },
  { id: 'vestido', nombre: 'Vestidos', es: ['vestido', 'solero', 'enterito', 'mono'], en: ['dress', 'jumpsuit'] },
  { id: 'pollera', nombre: 'Polleras', es: ['pollera', 'falda', 'minifalda'], en: ['skirt', 'skort'] },
  { id: 'top', nombre: 'Tops y bodies', es: ['top', 'body', 'corset', 'bralette', 'corpino'], en: ['croptop', 'bra'] },
  { id: 'calza', nombre: 'Calzas', es: ['calza', 'biker', 'ciclista'], en: ['legging', 'leggings'] },
  { id: 'conjunto', nombre: 'Conjuntos', es: ['conjunto'], en: ['tracksuit', 'set'] },
  { id: 'interior', nombre: 'Ropa interior', es: ['boxer', 'calzoncillo', 'slip', 'pijama'], en: ['brief', 'underwear'] },
  { id: 'medias', nombre: 'Medias', es: ['media', 'soquete', 'calcetin', 'zoquete'], en: ['sock'] },
  { id: 'gorra', nombre: 'Gorras', es: ['gorra', 'visera'], en: ['cap', 'snapback', 'trucker'] },
  { id: 'gorro', nombre: 'Gorros y pilusos', es: ['gorro', 'piluso', 'boina'], en: ['beanie', 'bucket', 'balaclava'] },
  { id: 'zapatilla', nombre: 'Zapatillas', es: ['zapatilla'], en: ['sneaker', 'trainer'] },
  { id: 'calzado', nombre: 'Calzado', es: ['zapato', 'bota', 'botin', 'borcego', 'mocasin', 'ojota', 'sandalia', 'alpargata', 'nautico', 'zueco', 'pantufla'], en: ['boot', 'loafer', 'slide', 'clog'] },
  { id: 'accesorio', nombre: 'Accesorios', es: ['rinonera', 'mochila', 'bolso', 'cinturon', 'billetera', 'llavero', 'lente', 'anteojo', 'bufanda', 'cuello', 'guante', 'corbata', 'mono corbata', 'cartera', 'morral', 'neceser', 'collar', 'pulsera', 'anillo', 'cadena', 'tirador', 'panuelo', 'bandolera', 'portacelular', 'tarjetero', 'pin', 'parche', 'toalla', 'paraguas', 'aro'], en: ['tote', 'bag', 'belt', 'wallet', 'keychain', 'scarf', 'glove', 'backpack', 'sunglass', 'necklace', 'bracelet', 'ring', 'chain', 'bandana', 'beltbag'] },
];

// Palabras que sólo deciden la categoría si no aparece ninguna otra ("Cargo Negro" es un pantalón).
const PALABRAS_DEBILES = { cargo: 'pantalon', baggy: 'pantalon', chupin: 'pantalon', mom: 'jean', crop: 'top' };

const INDICE = new Map(); // raiz -> { cat, ingles }
for (const c of CATEGORIAS) {
  for (const p of c.es) if (!p.includes(' ')) INDICE.set(raiz(p), { cat: c.id, ingles: false });
  for (const p of c.en) if (!p.includes(' ')) INDICE.set(raiz(p), { cat: c.id, ingles: true });
}

export const NOMBRE_CATEGORIA = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.nombre]));
NOMBRE_CATEGORIA.otro = 'Otras prendas';

/** Palabras (ya en raíz) que pertenecen a una categoría, para buscar por sinónimo. */
export function palabrasDeCategoria(id) {
  const c = CATEGORIAS.find((x) => x.id === id);
  if (!c) return [];
  return [...c.es, ...c.en].filter((p) => !p.includes(' ')).map(raiz);
}

/**
 * Devuelve el id de la categoría de un producto a partir de su nombre.
 * `pistas` es texto extra de la tienda (tipo de producto, categorías, tags) y se usa si el nombre no alcanza.
 */
export function clasificar(nombre, pistas = '') {
  const deNombre = clasificarTokens(tokenizar(nombre));
  if (deNombre) return deNombre;
  const dePistas = clasificarTokens(tokenizar(pistas));
  if (dePistas) return dePistas;
  for (const t of tokenizar(`${nombre} ${pistas}`)) if (PALABRAS_DEBILES[t]) return PALABRAS_DEBILES[t];
  return 'otro';
}

export function clasificarTokens(tokens) {
  let es = null;
  let en = null;
  for (const t of tokens) {
    const hit = INDICE.get(t);
    if (!hit) continue;
    if (hit.ingles) en = hit.cat;
    else if (!es) es = hit.cat;
  }
  return es || en || null;
}

// Subtipos: palabras que, además de decir la categoría, la acotan. "buzo canguro" son buzos
// con capucha (no crewnecks) y "riñonera" no es cualquier accesorio. Cada grupo son sinónimos entre sí.
export const SUBTIPOS = [
  ['canguro', 'hoodie', 'hoody', 'hood', 'capucha'],
  ['crewneck', 'crew'],
  ['frisa', 'friza'],
  ['sobrecamisa', 'overshirt', 'camisaco'],
  ['cardigan'],
  ['polera', 'turtleneck'],
  ['puffer', 'inflable'],
  ['bomber'],
  ['parka'],
  ['rompeviento', 'windbreaker'],
  ['anorak'],
  ['varsity'],
  ['shell', 'softshell'],
  ['camperon'],
  ['piloto', 'trench', 'gabardina', 'raincoat'],
  ['montgomery'],
  ['poncho', 'ruana'],
  ['kimono'],
  ['ambo'],
  ['smoking', 'tuxedo'],
  ['jogger', 'jogging', 'babucha', 'sweatpant', 'track'],
  ['chino', 'chinos'],
  ['palazzo'],
  ['bombacha'],
  ['cargopant', 'cargo'],
  ['jort'],
  ['bikini', 'trikini'],
  ['enteriza'],
  ['swimshort', 'boardshort', 'trunk'],
  ['solero'],
  ['enterito', 'mono', 'jumpsuit'],
  ['minifalda'],
  ['skort'],
  ['body'],
  ['corset'],
  ['bralette', 'bra', 'corpino'],
  ['croptop', 'crop'],
  ['biker', 'ciclista'],
  ['boxer', 'brief', 'slip'],
  ['pijama'],
  ['soquete', 'zoquete'],
  ['visera'],
  ['snapback'],
  ['trucker'],
  ['beanie'],
  ['piluso', 'bucket'],
  ['boina'],
  ['balaclava'],
  ['zapato', 'derby'],
  ['bota', 'boot'],
  ['botin'],
  ['borcego'],
  ['mocasin', 'loafer'],
  ['ojota', 'slide'],
  ['sandalia'],
  ['alpargata'],
  ['nautico'],
  ['zueco', 'clog'],
  ['pantufla'],
  ['rinonera', 'beltbag'],
  ['mochila', 'backpack'],
  ['bolso', 'bag'],
  ['tote'],
  ['cinturon', 'belt'],
  ['billetera', 'wallet', 'tarjetero'],
  ['llavero', 'keychain'],
  ['lente', 'anteojo', 'sunglass'],
  ['bufanda', 'scarf'],
  ['cuello'],
  ['guante', 'glove'],
  ['corbata'],
  ['cartera'],
  ['morral', 'bandolera'],
  ['neceser'],
  ['collar', 'necklace', 'cadena', 'chain'],
  ['pulsera', 'bracelet'],
  ['anillo', 'ring'],
  ['tirador'],
  ['panuelo', 'bandana'],
  ['portacelular'],
  ['pin', 'parche'],
  ['toalla'],
  ['paraguas'],
  ['aro'],
];

// Sinónimos sueltos que no son tipos de prenda: colores, calces y materiales.
export const GRUPOS_SINONIMOS = [
  ['negro', 'black', 'negra'],
  ['blanco', 'white', 'blanca', 'off white', 'offwhite'],
  ['gris', 'grey', 'gray', 'melange', 'topo'],
  ['azul', 'blue', 'navy', 'marino'],
  ['celeste', 'light blue', 'sky'],
  ['verde', 'green', 'militar', 'oliva', 'olive', 'khaki'],
  ['rojo', 'red', 'roja', 'bordo', 'burgundy'],
  ['marron', 'brown', 'chocolate', 'camel', 'tabaco'],
  ['beige', 'crema', 'cream', 'arena', 'sand', 'crudo', 'natural'],
  ['rosa', 'pink', 'rosado'],
  ['amarillo', 'yellow'],
  ['naranja', 'orange'],
  ['violeta', 'purple', 'lila'],
  ['oversize', 'oversized'],
  ['wideleg', 'ancho', 'wide'],
  ['slim', 'skinny', 'chupin', 'entallado'],
  ['estampado', 'estampada', 'print', 'graphic', 'grafica'],
  ['liso', 'lisa', 'basic', 'basica', 'basico'],
  ['lino', 'linen'],
  ['algodon', 'cotton'],
  ['cuero', 'leather', 'ecocuero'],
  ['manga larga', 'mangalarga', 'longsleeve', 'long sleeve'],
  ['zip', 'cierre', 'zipper'],
];

const aRaices = (grupo) => grupo.filter((p) => !p.includes(' ')).map((p) => raiz(normalizar(p)));

const SINONIMOS = new Map();
for (const grupo of GRUPOS_SINONIMOS) {
  const raices = aRaices(grupo);
  for (const r of raices) SINONIMOS.set(r, new Set([...(SINONIMOS.get(r) || []), ...raices]));
}
const SUBTIPO = new Map();
for (const grupo of SUBTIPOS) {
  const raices = new Set(aRaices(grupo));
  for (const r of raices) SUBTIPO.set(r, raices);
}

/** true si la palabra es un nombre general de su categoría ("buzo", "hoodie" no). */
export function esGenerica(token) {
  return INDICE.has(token) && !SUBTIPO.has(token);
}

/** Conjunto de raíces equivalentes a una palabra del buscador (ella misma incluida). */
export function equivalentes(token) {
  const out = new Set([token]);
  if (SUBTIPO.has(token)) for (const p of SUBTIPO.get(token)) out.add(p);
  else if (INDICE.has(token)) for (const p of palabrasDeCategoria(INDICE.get(token).cat)) out.add(p);
  for (const s of SINONIMOS.get(token) || []) out.add(s);
  return out;
}

export function categoriaDeToken(token) {
  return INDICE.get(token)?.cat || null;
}

export const PALABRAS_VACIAS = new Set(['de', 'del', 'la', 'el', 'lo', 'los', 'la', 'las', 'con', 'para', 'por', 'y', 'en', 'un', 'una', 'al', 'a', 'o', 'u', 'the', 'of', 'and', 'with', 'for', 'hombre', 'mujer', 'unisex', 'nuevo', 'nueva', 'comprar']);
