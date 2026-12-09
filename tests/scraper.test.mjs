import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parsePrecio, imagenChica, limpiarUrl } from '../scraper/extraer.mjs';
import { parsearListadoTiendanube } from '../scraper/plataformas/tiendanube.mjs';
import { convertirShopify } from '../scraper/plataformas/shopify.mjs';
import { convertirVtex } from '../scraper/plataformas/vtex.mjs';
import { convertirWoo } from '../scraper/plataformas/woocommerce.mjs';
import { parsearPaginaProducto, esUrlDeProducto } from '../scraper/plataformas/generico.mjs';
import { detectarPlataforma } from '../scraper/plataformas/detectar.mjs';
import { parsearRobots, rutaPermitida } from '../scraper/http.mjs';
import { detectarDrops, detectarPromos, extraerFecha } from '../scraper/senales.mjs';
import { construirProductos, variantesDeUrl, huella } from '../scraper/actualizar.mjs';
import { clasificar } from '../lib/prendas.mjs';

const fixture = (n) => readFile(new URL(`./fixtures/${n}`, import.meta.url), 'utf8');

test('parsePrecio entiende formatos argentinos y de API', () => {
  assert.equal(parsePrecio('$33.200'), 33200);
  assert.equal(parsePrecio('$ 72.500,00'), 72500);
  assert.equal(parsePrecio('58000.00'), 58000);
  assert.equal(parsePrecio('1.250.000'), 1250000);
  assert.equal(parsePrecio(19990), 19990);
  assert.equal(parsePrecio('$0'), null);
  assert.equal(parsePrecio(''), null);
});

test('Tiendanube: lee la grilla con variantes, JSON-LD y precio tachado', async () => {
  const items = parsearListadoTiendanube(await fixture('tiendanube-listado.html'), 'https://www.tienda-prueba.com.ar');
  assert.equal(items.length, 3);
  const [remera, buzo, jean] = items;
  assert.equal(remera.idPlataforma, '111');
  assert.equal(remera.nombre, 'Remera Oversize - Militar');
  assert.equal(remera.precio, 33200);
  assert.equal(remera.antes, 39000);
  assert.equal(remera.stock, true);
  assert.equal(remera.url, 'https://www.tienda-prueba.com.ar/productos/remera-oversize-militar-tb57s/');
  assert.match(remera.img, /^https:\/\/acdn-us\.mitiendanube\.com/);
  assert.equal(buzo.precio, 58000);
  assert.equal(buzo.antes, null, 'el precio tachado oculto no cuenta');
  assert.equal(buzo.stock, false);
  assert.equal(jean.precio, 72500);
  assert.equal(jean.url, 'https://www.tienda-prueba.com.ar/productos/jean-baggy-celeste/');
  assert.equal(jean.stock, true);
});

test('Shopify: elige el precio más bajo con stock y lee precio anterior y fecha', () => {
  const p = convertirShopify(
    {
      id: 42,
      title: 'Hoodie Boxy Black',
      handle: 'hoodie-boxy-black',
      product_type: 'Buzos',
      tags: ['drop-12', 'preventa'],
      published_at: '2026-12-01T19:00:00-03:00',
      variants: [
        { price: '89000.00', compare_at_price: '110000.00', available: true },
        { price: '85000.00', compare_at_price: null, available: false },
      ],
      images: [{ src: 'https://cdn.shopify.com/s/files/1/x.jpg?v=1' }],
    },
    'https://tienda.com',
  );
  assert.equal(p.precio, 89000);
  assert.equal(p.antes, 110000);
  assert.equal(p.stock, true);
  assert.equal(p.preventa, true);
  assert.equal(p.url, 'https://tienda.com/products/hoodie-boxy-black');
});

test('VTEX: usa Price, ListPrice y stock del vendedor', () => {
  const p = convertirVtex(
    {
      productId: '900',
      productName: 'Camisa Oxford Blanca',
      linkText: 'camisa-oxford-blanca',
      link: 'https://www.marca.com.ar/camisa-oxford-blanca/p',
      releaseDate: '2026-11-20T00:00:00',
      categories: ['/Hombre/Camisas/'],
      items: [
        {
          images: [{ imageUrl: 'https://marca.vteximg.com.br/arquivos/ids/155555/camisa.jpg?v=1' }],
          sellers: [{ commertialOffer: { Price: 64000, ListPrice: 80000, PriceWithoutDiscount: 80000, AvailableQuantity: 3 } }],
        },
      ],
    },
    'https://www.marca.com.ar',
  );
  assert.equal(p.precio, 64000);
  assert.equal(p.antes, 80000);
  assert.equal(p.stock, true);
  assert.equal(imagenChica(p.img), 'https://marca.vteximg.com.br/arquivos/ids/155555-600-auto/camisa.jpg?v=1');
});

test('WooCommerce: convierte precios en unidades mínimas', () => {
  const p = convertirWoo({ id: 5, name: 'Bermuda Cargo', permalink: 'https://x.com/p/bermuda', prices: { price: '4500000', regular_price: '5000000', currency_minor_unit: 2 }, images: [], is_in_stock: true });
  assert.equal(p.precio, 45000);
  assert.equal(p.antes, 50000);
});

test('Lector genérico: lee JSON-LD de una página de producto', () => {
  const html = `<html><head><meta property="og:image" content="https://x.com/og.jpg">
  <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"BreadcrumbList"},{"@type":"Product","name":"Piloto Clásico Beige","sku":"PIL-1","image":["https://x.com/1.jpg"],"offers":{"@type":"AggregateOffer","lowPrice":"250000","highPrice":"260000","priceCurrency":"ARS","offers":[{"@type":"Offer","price":"250000","availability":"https://schema.org/InStock","priceSpecification":{"@type":"UnitPriceSpecification","priceType":"https://schema.org/ListPrice","price":"300000"}}]}}]}</script>
  </head><body><h1>Piloto</h1></body></html>`;
  const p = parsearPaginaProducto(html, 'https://x.com/piloto-clasico-beige/p?utm_source=x');
  assert.equal(p.nombre, 'Piloto Clásico Beige');
  assert.equal(p.precio, 250000);
  assert.equal(p.antes, 300000);
  assert.equal(p.stock, true);
  assert.equal(p.url, 'https://x.com/piloto-clasico-beige/p');
  assert.equal(p.idPlataforma, 'PIL-1');
});

test('reconoce URLs de producto de distintas plataformas', () => {
  assert.ok(esUrlDeProducto('https://a.com.ar/productos/remera-x/'));
  assert.ok(esUrlDeProducto('https://a.com/products/hoodie'));
  assert.ok(esUrlDeProducto('https://a.com/camisa-oxford/p'));
  assert.ok(!esUrlDeProducto('https://a.com/hombre/camisas'));
});

test('detecta la plataforma desde la portada', async () => {
  assert.equal(detectarPlataforma(await fixture('tiendanube-listado.html')), 'tiendanube');
  assert.equal(detectarPlataforma('<link href="//cdn.shopify.com/s/x.css">'), 'shopify');
  assert.equal(detectarPlataforma('<img src="https://x.vteximg.com.br/a.jpg">'), 'vtex');
  assert.equal(detectarPlataforma('<html></html>'), 'otra');
});

test('robots.txt: respeta Disallow, Allow y comodines', () => {
  const { reglas, sitemaps } = parsearRobots(`User-agent: *\nDisallow: /search/\nDisallow: /api/\nAllow: /api/publica$\nDisallow: /*?*sort_by\nSitemap: https://a.com/sitemap.xml`);
  assert.equal(rutaPermitida(reglas, '/productos/'), true);
  assert.equal(rutaPermitida(reglas, '/search/?q=x'), false);
  assert.equal(rutaPermitida(reglas, '/api/catalog_system/pub/products/search'), false);
  assert.equal(rutaPermitida(reglas, '/api/publica'), true);
  assert.equal(rutaPermitida(reglas, '/productos/?sort_by=created-descending'), false);
  assert.deepEqual(sitemaps, ['https://a.com/sitemap.xml']);
});

test('señales de drop: anuncio con fecha, cuenta regresiva y filtro de contexto', async () => {
  const html = await fixture('portada-drop.html');
  const ahora = new Date('2026-12-08T15:00:00-03:00'); // martes
  const senales = detectarDrops(html, { ahora });
  const anuncio = senales.find((s) => s.tipo === 'anuncio');
  assert.ok(anuncio, 'detecta "PRÓXIMO DROP"');
  assert.match(anuncio.texto, /PRÓXIMO DROP/);
  assert.equal(anuncio.fecha, new Date('2026-12-11T20:00:00-03:00').toISOString(), 'viernes 20hs');
  assert.ok(!senales.some((s) => /Palermo/.test(s.texto)), '"Próximamente local" no es un drop');
});

test('detectarDrops: tienda Shopify cerrada con contraseña', () => {
  const s = detectarDrops('<body class="template-password">Opening soon</body>', { urlFinal: 'https://x.com/password' });
  assert.equal(s[0].tipo, 'tienda-cerrada');
});

test('extraerFecha descarta avisos viejos', () => {
  const ahora = new Date('2026-12-08T12:00:00-03:00');
  assert.deepEqual(extraerFecha('drop 10/11', ahora), { pasada: true });
  assert.equal(extraerFecha('drop 15/12 a las 19hs', ahora).fecha.toISOString(), new Date('2026-12-15T19:00:00-03:00').toISOString());
  assert.equal(extraerFecha('lanzamiento 5 de enero', ahora).fecha.toISOString(), new Date('2027-01-05T00:00:00-03:00').toISOString());
});

test('promos: separa descuento general, medio de pago y evento; ignora % de la grilla y 100% algodón', async () => {
  const promos = detectarPromos(await fixture('portada-drop.html'));
  const general = promos.find((p) => p.tipo === 'general');
  assert.equal(general?.porcentaje, 40);
  assert.ok(promos.some((p) => p.tipo === 'medio-de-pago' && p.porcentaje === 15));
  assert.ok(promos.some((p) => /HOT SALE/.test(p.texto)), 'menciona el evento');
  assert.ok(!promos.some((p) => p.porcentaje === 50), 'el 50% OFF de un producto de la grilla no es promo de portada');
  assert.ok(!promos.some((p) => p.porcentaje === 0 || p.porcentaje === 100));
});

test('construirProductos: detecta productos nuevos y bajas de precio entre corridas', () => {
  const marca = { slug: 'prueba' };
  const historial = { productos: {}, marcas: {} };
  const t1 = new Date('2026-12-01T12:00:00Z');
  const base = { nombre: 'Remera Oversize Negra', url: 'https://p.com/productos/r/', precio: 30000, stock: true, idPlataforma: '1' };
  // Primera corrida de la marca: no sabemos cuándo apareció, no se marca como nuevo.
  let [p] = construirProductos(marca, [base], historial, t1, false);
  assert.equal(p.visto, undefined);
  assert.equal(p.cat, 'remera');
  // Segunda corrida: aparece un producto nuevo y el primero baja de precio.
  const t2 = new Date('2026-12-02T12:00:00Z');
  const lista = construirProductos(marca, [{ ...base, precio: 24000 }, { ...base, idPlataforma: '2', nombre: 'Buzo Hoodie', url: 'https://p.com/productos/b/' }], historial, t2, true);
  const remera = lista.find((x) => x.id === 'prueba:1');
  const buzo = lista.find((x) => x.id === 'prueba:2');
  assert.equal(buzo.visto, t2.toISOString());
  assert.equal(buzo.cat, 'buzo');
  assert.equal(remera.bajo, 30000);
  assert.equal(remera.visto, undefined);
});

test('construirProductos: muchos productos de golpe son catálogo que antes no se leía, no un drop', () => {
  const marca = { slug: 'grande' };
  const historial = { productos: {}, marcas: {} };
  const item = (i) => ({ idPlataforma: String(i), nombre: `Remera ${i}`, url: `https://g.com/productos/${i}/`, precio: 20000, stock: true });
  const viejos = Array.from({ length: 40 }, (_, i) => item(i));
  construirProductos(marca, viejos, historial, new Date('2026-12-01T12:00:00Z'), false);
  // Segunda corrida: el robot ve 60 más (antes no llegaba a leerlos). No es un drop.
  const t2 = new Date('2026-12-02T12:00:00Z');
  const lista = construirProductos(marca, [...viejos, ...Array.from({ length: 60 }, (_, i) => item(100 + i))], historial, t2, true);
  assert.equal(lista.filter((p) => p.visto).length, 0);
  assert.equal(lista.puestaAlDia, 60);
  // Tercera corrida: salen 5 productos de verdad nuevos, y esos sí cuentan.
  const t3 = new Date('2026-12-03T12:00:00Z');
  const todos = [...viejos, ...Array.from({ length: 60 }, (_, i) => item(100 + i)), ...Array.from({ length: 5 }, (_, i) => item(500 + i))];
  const lista3 = construirProductos(marca, todos, historial, t3, true);
  assert.equal(lista3.filter((p) => p.visto === t3.toISOString()).length, 5);
  assert.equal(lista3.puestaAlDia, undefined);
});

test('construirProductos: puedeSerNuevo deja afuera lo que ya estaba (lector genérico)', () => {
  const marca = { slug: 'gen' };
  const historial = { productos: {}, marcas: {} };
  const a = { idPlataforma: 'a', nombre: 'Camisa Lino', url: 'https://x.com/a', precio: 50000, stock: true };
  const b = { idPlataforma: 'b', nombre: 'Saco Lino', url: 'https://x.com/b', precio: 90000, stock: true };
  construirProductos(marca, [a], historial, new Date('2026-12-01T12:00:00Z'), false);
  const lista = construirProductos(marca, [a, b], historial, new Date('2026-12-02T12:00:00Z'), true, { puedeSerNuevo: (it) => it.url !== 'https://x.com/b' });
  assert.equal(lista.find((p) => p.id === 'gen:b').visto, undefined);
});

test('huella: corta, estable y distinta para direcciones distintas', () => {
  assert.equal(huella('https://x.com/a'), huella('https://x.com/a'));
  assert.notEqual(huella('https://x.com/a'), huella('https://x.com/b'));
  assert.ok(huella('https://x.com/productos/remera-larga-con-nombre/').length <= 7);
});

test('construirProductos descarta precios absurdos y precios anteriores inválidos', () => {
  const lista = construirProductos({ slug: 'x' }, [
    { idPlataforma: 'a', nombre: 'Medias', url: 'https://x/a', precio: 5, stock: true },
    { idPlataforma: 'b', nombre: 'Gorra', url: 'https://x/b', precio: 20000, antes: 20100, stock: true },
  ], { productos: {}, marcas: {} }, new Date(), false);
  assert.equal(lista.length, 1);
  assert.equal(lista[0].antes, undefined);
});

test('variantes de URL: prueba con y sin www', () => {
  assert.deepEqual(variantesDeUrl('https://bruder.com.ar/'), ['https://bruder.com.ar', 'https://www.bruder.com.ar', 'http://bruder.com.ar']);
});

test('limpiarUrl saca parámetros de seguimiento', () => {
  assert.equal(limpiarUrl('https://a.com/productos/x/?entry_path=category&utm_source=ig'), 'https://a.com/productos/x/');
});

test('clasificación de prendas', () => {
  assert.equal(clasificar('Campera de Jean'), 'campera');
  assert.equal(clasificar('Denim Jacket'), 'campera');
  assert.equal(clasificar('Hoodie Crop Black'), 'buzo');
  assert.equal(clasificar('Cargo Baggy'), 'pantalon');
  assert.equal(clasificar('Articulo 123', 'Remeras'), 'remera');
});

// ---------- Mejoras de la segunda versión ----------
import { atributos, paraQuien, normalizarTalle, ordenarTalles, esRopa } from '../lib/prendas.mjs';
import { esPaginaDeBloqueo } from '../scraper/plataformas/detectar.mjs';
import { categoriasDeGenero } from '../scraper/plataformas/tiendanube.mjs';

test('detector: "image/" ya no se confunde con Magento', () => {
  assert.equal(detectarPlataforma('<img src="/image/logo.png">'), 'otra');
  assert.equal(detectarPlataforma('<script type="text/x-magento-init">{"*":{"mage/cookies":{}}}</script>'), 'magento');
});

test('reconoce páginas de verificación anti-robots', () => {
  assert.ok(esPaginaDeBloqueo('<html><head><title>Just a moment...</title></head></html>'));
  assert.ok(!esPaginaDeBloqueo('<html><head><title>Remeras</title></head></html>'));
});

test('cortes, telas y colores desde el nombre', () => {
  const a = atributos('Jean Baggy Celeste Tiro Alto');
  assert.deepEqual(a.cortes.sort(), ['baggy', 'tiroalto']);
  assert.deepEqual(a.colores, ['celeste']);
  assert.deepEqual(atributos('Camisa Oxford Slim Lino Blanca').telas, ['lino']);
  assert.ok(!atributos('Camisa Oxford Slim').cortes.includes('bootcut'), 'oxford en camisas no es un corte');
});

test('para quién y talles', () => {
  assert.equal(paraQuien('Canguro Over Kids Negro'), 'ninos');
  assert.equal(paraQuien('/Hombre/Remeras/'), 'hombre');
  assert.equal(paraQuien('Remera mujer'), 'mujer');
  assert.equal(paraQuien('Remera'), null);
  assert.deepEqual(['2XL', 'talle 42', 'U', 'Rojo'].map(normalizarTalle), ['XXL', '42', 'Único', null]);
  assert.deepEqual(ordenarTalles(['XL', 'S', '42', 'M', '38']), ['S', 'M', 'XL', '38', '42']);
});

test('no-ropa: perfumes, cuchillos y mates afuera; "Mate Hoodie" adentro', () => {
  assert.equal(esRopa('Perfume Bross London Gold'), false);
  assert.equal(esRopa('u40101 – rebenque de cuero crudo'), false);
  assert.equal(esRopa('mate de calabaza con virola'), false);
  assert.equal(esRopa('Mate Hoodie'), true);
  assert.equal(esRopa('Riñonera de cuero'), true);
});

test('señales: ignora menús, código y fracciones como "3/4"', () => {
  const ahora = new Date('2026-12-09T01:00:00-03:00');
  const html = `<body><nav><a>NEW DROP</a><a>SHOP ALL</a></nav><div class="announcement-bar">Nuevo drop · Hoy 20 hs</div>
    <p>(PREVENTA) EMBER 3/4 JORTS BERMUDA</p><p>Lanzamos nuestro nuevo canal de WhatsApp, un espacio exclusivo</p>
    <p>30% Off</p>&lt;/script&gt; &lt;lord-icon src="https://cdn.lordicon.com/x.json"&gt;<footer>Nueva colección · Descuentos</footer></body>`;
  const s = detectarDrops(html, { ahora });
  assert.equal(s[0].texto, 'Nuevo drop · Hoy 20 hs');
  assert.ok(!s.some((x) => /WhatsApp|SHOP ALL|Descuentos/.test(x.texto)));
  assert.ok(!s.some((x) => x.fecha && /JORTS/.test(x.texto)), '3/4 no es una fecha');
  assert.equal(extraerFecha('Nueva colección · Piezas 1/1', ahora), null, '"piezas 1/1" no es una fecha');
  assert.ok(detectarPromos(html).every((p) => !/[<>]/.test(p.texto)), 'sin código en las promos');
});

test('Tiendanube: encuentra las categorías de Hombre y Mujer en el menú', () => {
  const c = categoriasDeGenero('<nav><a href="/hombre/">Hombre</a><a href="/mujer">MUJER</a><a href="/sale/">Sale</a><a href="https://otro.com/kids/">Kids</a></nav>', 'https://t.com.ar');
  assert.deepEqual(c, [
    { para: 'hombre', ruta: '/hombre/' },
    { para: 'mujer', ruta: '/mujer/' },
  ]);
});

test('Shopify: talles disponibles de la opción "Talle"', () => {
  const p = convertirShopify(
    { id: 1, title: 'Camisa', handle: 'c', options: [{ name: 'Color' }, { name: 'Talle' }], variants: [{ price: '1000', option1: 'Crudo', option2: 'M', available: true }, { price: '1000', option1: 'Crudo', option2: 'XL', available: false }] },
    'https://t.com',
  );
  assert.deepEqual(p.talles, ['M']);
});

test('iconoDeTienda prefiere el apple-touch-icon y arma la dirección completa', async () => {
  const { iconoDeTienda } = await import('../scraper/extraer.mjs');
  const html = '<head><link rel="icon" href="/favicon.ico"><link rel="icon" sizes="32x32" href="/f32.png"><link rel="apple-touch-icon" href="/apple.png"></head>';
  assert.equal(iconoDeTienda(html, 'https://tienda.com.ar/'), 'https://tienda.com.ar/apple.png');
  assert.equal(iconoDeTienda('<link rel="shortcut icon" href="//cdn.x.com/i.png">', 'https://t.com'), 'https://cdn.x.com/i.png');
  assert.equal(iconoDeTienda('<p>sin ícono</p>', 'https://t.com'), null);
});
