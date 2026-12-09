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
  { id: 'blusa', nombre: 'Blusas y camisolas', es: ['blusa', 'camisola', 'tunica', 'musculosa blusa'], en: ['blouse'] },
  { id: 'chomba', nombre: 'Chombas', es: ['chomba'], en: ['polo'] },
  { id: 'buzo', nombre: 'Buzos y hoodies', es: ['buzo', 'canguro', 'poleron', 'frisa', 'sudadera'], en: ['hoodie', 'hoody', 'sweatshirt', 'crewneck', 'hood'] },
  { id: 'sweater', nombre: 'Sweaters y tejidos', es: ['sweater', 'sueter', 'sweter', 'pullover', 'cardigan', 'tejido', 'polera', 'saquito'], en: ['knit', 'knitted', 'jumper', 'knitwear', 'turtleneck'] },
  { id: 'campera', nombre: 'Camperas', es: ['campera', 'chaqueta', 'parka', 'rompeviento', 'anorak', 'chamarra', 'camperon', 'inflable'], en: ['jacket', 'puffer', 'bomber', 'windbreaker', 'varsity', 'shell', 'softshell'] },
  { id: 'tapado', nombre: 'Tapados y pilotos', es: ['tapado', 'abrigo', 'piloto', 'sobretodo', 'montgomery', 'poncho', 'ruana', 'kimono', 'impermeable', 'trinchera'], en: ['coat', 'trench', 'overcoat', 'raincoat'] },
  { id: 'chaleco', nombre: 'Chalecos', es: ['chaleco'], en: ['vest', 'gilet'] },
  { id: 'saco', nombre: 'Sacos y blazers', es: ['saco', 'americana'], en: ['blazer'] },
  { id: 'traje', nombre: 'Trajes', es: ['traje', 'ambo', 'smoking'], en: ['suit', 'tuxedo'] },
  { id: 'jean', nombre: 'Jeans', es: ['jean', 'vaquero'], en: ['denim', 'bootcut'] },
  { id: 'pantalon', nombre: 'Pantalones', es: ['pantalon', 'babucha', 'chino', 'jogger', 'palazzo', 'jogging', 'bombacha', 'jog'], en: ['pant', 'trouser', 'sweatpant', 'chinos', 'cargopant', 'track'] },
  { id: 'bermuda', nombre: 'Bermudas', es: ['bermuda'], en: [] },
  { id: 'short', nombre: 'Shorts', es: ['short'], en: ['jort'] },
  { id: 'malla', nombre: 'Mallas', es: ['malla', 'bikini', 'trikini', 'enteriza', 'entero'], en: ['swim', 'swimwear', 'swimshort', 'boardshort', 'trunk'] },
  { id: 'vestido', nombre: 'Vestidos', es: ['vestido', 'solero', 'enterito', 'mono'], en: ['dress', 'jumpsuit'] },
  { id: 'pollera', nombre: 'Polleras', es: ['pollera', 'falda', 'minifalda'], en: ['skirt', 'skort'] },
  { id: 'top', nombre: 'Tops y bodies', es: ['top', 'body', 'corset', 'bralette', 'corpino', 'bretelera', 'strapless'], en: ['croptop', 'bra'] },
  { id: 'calza', nombre: 'Calzas', es: ['calza', 'biker', 'ciclista'], en: ['legging', 'leggings'] },
  { id: 'conjunto', nombre: 'Conjuntos', es: ['conjunto'], en: ['tracksuit', 'set'] },
  { id: 'interior', nombre: 'Ropa interior', es: ['boxer', 'calzoncillo', 'slip', 'pijama', 'panty', 'culotte', 'colaless', 'vedetina'], en: ['brief', 'underwear', 'thong'] },
  { id: 'medias', nombre: 'Medias', es: ['media', 'soquete', 'calcetin', 'zoquete'], en: ['sock'] },
  { id: 'gorra', nombre: 'Gorras', es: ['gorra', 'visera'], en: ['cap', 'snapback', 'trucker'] },
  { id: 'gorro', nombre: 'Gorros y pilusos', es: ['gorro', 'piluso', 'boina'], en: ['beanie', 'bucket', 'balaclava'] },
  { id: 'zapatilla', nombre: 'Zapatillas', es: ['zapatilla'], en: ['sneaker', 'trainer'] },
  { id: 'calzado', nombre: 'Calzado', es: ['zapato', 'bota', 'botin', 'borcego', 'mocasin', 'ojota', 'sandalia', 'alpargata', 'nautico', 'zueco', 'pantufla', 'zapatilla urbana'], en: ['boot', 'loafer', 'slide', 'clog', 'derby'] },
  { id: 'accesorio', nombre: 'Accesorios', es: ['rinonera', 'mochila', 'bolso', 'cinturon', 'billetera', 'llavero', 'lente', 'anteojo', 'bufanda', 'cuello', 'guante', 'corbata', 'mono corbata', 'cartera', 'morral', 'neceser', 'collar', 'pulsera', 'anillo', 'cadena', 'tirador', 'panuelo', 'bandolera', 'portacelular', 'tarjetero', 'pin', 'parche', 'toalla', 'paraguas', 'aro'], en: ['tote', 'bag', 'belt', 'wallet', 'keychain', 'scarf', 'glove', 'backpack', 'sunglass', 'necklace', 'bracelet', 'ring', 'chain', 'bandana', 'beltbag'] },
];

// Palabras que sólo deciden la categoría si no aparece ninguna otra ("Cargo Negro" es un pantalón).
const PALABRAS_DEBILES = { cargo: 'pantalon', baggy: 'pantalon', chupin: 'pantalon', mom: 'jean', crop: 'top', midi: 'vestido', maxi: 'vestido', wideleg: 'pantalon', flare: 'pantalon', balloon: 'pantalon' };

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

// ---------- Filtros del buscador: corte, tela, color ----------
// Cada opción: id (va en la dirección), nombre (se muestra) y palabras que la delatan en el nombre del producto.
export const CORTES = [
  { id: 'oversize', nombre: 'Oversize', palabras: ['oversize', 'oversized', 'over'] },
  { id: 'boxy', nombre: 'Boxy', palabras: ['boxy'] },
  { id: 'regular', nombre: 'Regular', palabras: ['regular', 'clasico', 'classic'] },
  { id: 'slim', nombre: 'Slim', palabras: ['slim', 'entallado', 'entallada', 'fitted'] },
  { id: 'skinny', nombre: 'Skinny / chupín', palabras: ['skinny', 'chupin', 'super slim'] },
  { id: 'baggy', nombre: 'Baggy', palabras: ['baggy', 'superbaggy'] },
  { id: 'relaxed', nombre: 'Relaxed / loose', palabras: ['relaxed', 'loose', 'holgado', 'holgada', 'comfort', 'amplio', 'amplia'] },
  { id: 'wideleg', nombre: 'Wide leg', palabras: ['wideleg', 'wide', 'ancho', 'ancha', 'palazzo'] },
  { id: 'recto', nombre: 'Recto', palabras: ['recto', 'recta', 'straight'] },
  { id: 'mom', nombre: 'Mom', palabras: ['mom'] },
  { id: 'bootcut', nombre: 'Bootcut / flare', palabras: ['bootcut', 'flare', 'acampanado', 'acampanada'] },
  { id: 'cropped', nombre: 'Cropped', palabras: ['cropped', 'crop'] },
  { id: 'cargo', nombre: 'Cargo', palabras: ['cargo', 'cargopant'] },
  { id: 'jogger', nombre: 'Jogger', palabras: ['jogger', 'jogging', 'babucha', 'jog'] },
  { id: 'balloon', nombre: 'Balloon / barrel', palabras: ['balloon', 'barrel'] },
  { id: 'tapered', nombre: 'Tapered', palabras: ['tapered'] },
  { id: 'carpenter', nombre: 'Carpenter', palabras: ['carpenter', 'worker', 'workwear'] },
  { id: 'parachute', nombre: 'Parachute', palabras: ['parachute'] },
  { id: 'tiroalto', nombre: 'Tiro alto', palabras: ['tiro alto', 'tiroalto', 'high waist', 'highwaist'] },
];

export const TELAS = [
  { id: 'lino', nombre: 'Lino', palabras: ['lino', 'linen'] },
  { id: 'algodon', nombre: 'Algodón', palabras: ['algodon', 'cotton', 'pima'] },
  { id: 'denim', nombre: 'Denim / jean', palabras: ['denim', 'jean'] },
  { id: 'gabardina', nombre: 'Gabardina', palabras: ['gabardina', 'twill', 'sarga'] },
  { id: 'frisa', nombre: 'Frisa / rústico', palabras: ['frisa', 'friza', 'frizado', 'rustico', 'fleece'] },
  { id: 'polar', nombre: 'Polar', palabras: ['polar'] },
  { id: 'corderoy', nombre: 'Corderoy / pana', palabras: ['corderoy', 'corduroy', 'pana'] },
  { id: 'pique', nombre: 'Piqué', palabras: ['pique'] },
  { id: 'lana', nombre: 'Lana / tejido', palabras: ['lana', 'merino', 'wool', 'cashmere', 'tejido', 'tejida', 'knit', 'knitted', 'hilo'] },
  { id: 'cuero', nombre: 'Cuero / ecocuero', palabras: ['cuero', 'ecocuero', 'leather', 'gamuza', 'suede'] },
  { id: 'nylon', nombre: 'Nylon / técnica', palabras: ['nylon', 'tecnica', 'tecnico', 'impermeable', 'microfibra', 'dryfit'] },
  { id: 'satin', nombre: 'Satén / seda', palabras: ['saten', 'satin', 'seda', 'silk'] },
  { id: 'jersey', nombre: 'Jersey', palabras: ['jersey'] },
  { id: 'waffle', nombre: 'Waffle', palabras: ['waffle'] },
];

export const COLORES = [
  { id: 'negro', nombre: 'Negro', hex: '#141414', palabras: ['negro', 'negra', 'black'] },
  { id: 'blanco', nombre: 'Blanco', hex: '#ffffff', palabras: ['blanco', 'blanca', 'white', 'offwhite'] },
  { id: 'gris', nombre: 'Gris', hex: '#9a9a96', palabras: ['gris', 'grey', 'gray', 'melange', 'topo', 'grafito', 'plomo'] },
  { id: 'azul', nombre: 'Azul', hex: '#1f2f5c', palabras: ['azul', 'blue', 'navy', 'marino', 'indigo'] },
  { id: 'celeste', nombre: 'Celeste', hex: '#9fc3e0', palabras: ['celeste', 'sky', 'lightblue'] },
  { id: 'verde', nombre: 'Verde', hex: '#4b5f34', palabras: ['verde', 'green', 'militar', 'oliva', 'olive', 'khaki', 'kaki', 'musgo'] },
  { id: 'rojo', nombre: 'Rojo / bordó', hex: '#8e1d24', palabras: ['rojo', 'roja', 'red', 'bordo', 'burgundy', 'vino'] },
  { id: 'marron', nombre: 'Marrón / camel', hex: '#7a5232', palabras: ['marron', 'brown', 'chocolate', 'camel', 'tabaco', 'cafe', 'suela'] },
  { id: 'beige', nombre: 'Beige / crudo', hex: '#d8c7a8', palabras: ['beige', 'crema', 'cream', 'arena', 'sand', 'crudo', 'natural', 'hueso', 'vison'] },
  { id: 'rosa', nombre: 'Rosa', hex: '#e6a6b8', palabras: ['rosa', 'pink', 'rosado', 'fucsia'] },
  { id: 'amarillo', nombre: 'Amarillo', hex: '#e8c547', palabras: ['amarillo', 'yellow', 'mostaza'] },
  { id: 'naranja', nombre: 'Naranja', hex: '#e07a2e', palabras: ['naranja', 'orange', 'terracota', 'ladrillo'] },
  { id: 'violeta', nombre: 'Violeta', hex: '#7b5ea7', palabras: ['violeta', 'purple', 'lila', 'lavanda'] },
];

function indiceFacetas(lista) {
  const simples = new Map();
  const compuestas = [];
  for (const op of lista) {
    for (const p of op.palabras) {
      if (p.includes(' ')) compuestas.push({ frase: normalizar(p), id: op.id });
      else simples.set(raiz(normalizar(p)), op.id);
    }
  }
  return { simples, compuestas };
}
const IDX_CORTES = indiceFacetas(CORTES);
const IDX_TELAS = indiceFacetas(TELAS);
const IDX_COLORES = indiceFacetas(COLORES);

function facetasDe(idx, tokens, textoNormalizado) {
  const out = new Set();
  for (const t of tokens) if (idx.simples.has(t)) out.add(idx.simples.get(t));
  for (const { frase, id } of idx.compuestas) if (textoNormalizado.includes(frase)) out.add(id);
  return [...out];
}

/** Cortes, telas y colores que se leen en el nombre de un producto. */
export function atributos(nombre) {
  const n = normalizar(nombre);
  const tokens = n.split(' ').filter(Boolean).map(raiz);
  return { cortes: facetasDe(IDX_CORTES, tokens, n), telas: facetasDe(IDX_TELAS, tokens, n), colores: facetasDe(IDX_COLORES, tokens, n) };
}

// ---------- Para quién es la prenda ----------
export const PARA = [
  { id: 'hombre', nombre: 'Hombre' },
  { id: 'mujer', nombre: 'Mujer' },
  { id: 'unisex', nombre: 'Unisex' },
  { id: 'ninos', nombre: 'Niños' },
];
const RE_NINOS = /\b(ninos?|ninas?|kids?|infantil(es)?|bebes?|baby|junior|teens?|nene|nena|chicos)\b/;
const RE_MUJER = /\b(mujer(es)?|women|woman|womens|dama|damas|femenin[oa]s?|ladies|girls?|she)\b/;
const RE_HOMBRE = /\b(hombres?|men|man|mens|caballeros?|masculin[oa]s?|boys?|he)\b/;
const RE_UNISEX = /\b(unisex|genderless|sin genero|agender)\b/;

/** Devuelve 'ninos' | 'mujer' | 'hombre' | 'unisex' | null a partir del texto (nombre, categorías, dirección). */
export function paraQuien(texto) {
  const n = normalizar(String(texto || '').replace(/[/_-]+/g, ' '));
  if (!n) return null;
  if (RE_NINOS.test(n)) return 'ninos';
  if (RE_UNISEX.test(n)) return 'unisex';
  const m = RE_MUJER.test(n);
  const h = RE_HOMBRE.test(n);
  if (m && h) return 'unisex';
  if (m) return 'mujer';
  if (h) return 'hombre';
  return null;
}

// ---------- Talles ----------
const ORDEN_LETRAS = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XXXXL'];
/** Normaliza un valor de variante a talle ("2XL" -> "XXL", "Talle 42" -> "42"). Devuelve null si no parece talle. */
export function normalizarTalle(valor) {
  let v = String(valor ?? '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\b(TALLE|TALLA|SIZE|T\.)\s*/g, '')
    .trim();
  if (!v || v.length > 8) return null;
  const x = v.match(/^([2-5])\s?XL$/);
  if (x) v = 'X'.repeat(Number(x[1])) + 'L';
  if (ORDEN_LETRAS.includes(v)) return v;
  if (/^(U|TU|UNICO|UNICA|ONE ?SIZE|OS)$/.test(v)) return 'Único';
  if (/^\d{1,2}$/.test(v) && Number(v) >= 1 && Number(v) <= 60) return String(Number(v));
  if (/^\d{1,2}\/\d{1,2}$/.test(v)) return v; // 38/40
  return null;
}

export function ordenarTalles(talles) {
  const peso = (t) => {
    const i = ORDEN_LETRAS.indexOf(t);
    if (i >= 0) return i;
    if (t === 'Único') return 100;
    const n = parseInt(t, 10);
    return Number.isFinite(n) ? 200 + n : 500;
  };
  return [...new Set(talles)].sort((a, b) => peso(a) - peso(b));
}

// ---------- Productos que no son ropa ----------
// Palabras fuertes: se excluye siempre. Débiles: sólo si el nombre no es claramente una prenda.
const NO_ROPA_FUERTE = /\b(perfumes?|fragancias?|eau de|edp|edt|body mist|desodorantes?|colonias?|cremas?|shampoo|acondicionador|velas?|sahumerios?|difusor|parlantes?|auriculares?|cargador|linternas?|impermeabilizante|cuchillos?|cubiertos|rebenques?|riendas?|cabezadas?|estribos?|monturas?|bombillas?|termos?|gift ?card|tarjeta de regalo|giftcard)\b/;
const NO_ROPA_DEBIL = /\b(mates?|tazas?|vasos?|botellas?|carpas?|bolsa de dormir|mantas?|almohadones?|cuadros?|libros?|stickers?|pack de (perfume|fragancia))\b/;

/** true si el producto parece ropa, calzado o accesorio de vestir (y no un perfume, un cuchillo o un mate). */
export function esRopa(nombre, cat = null) {
  const n = normalizar(nombre);
  if (NO_ROPA_FUERTE.test(n)) return false;
  const c = cat ?? clasificar(nombre);
  if (c === 'otro' && NO_ROPA_DEBIL.test(n)) return false;
  return true;
}
