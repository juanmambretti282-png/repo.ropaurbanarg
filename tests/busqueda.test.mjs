import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscar, agruparPorMarca, interpretar } from '../lib/busqueda.mjs';
import { tokenizar, clasificar } from '../lib/prendas.mjs';
import { descuento } from '../lib/datos.mjs';
import { rankingDescuentos, dropsRecientes, proximosDrops, avisosSinFecha, variado } from '../lib/analisis.mjs';

const marcas = [
  { slug: 'a', nombre: 'Marca A', segmento: 'urbano' },
  { slug: 'b', nombre: 'Marca B', segmento: 'clasico' },
];
const marcaPorSlug = new Map(marcas.map((m) => [m.slug, m]));
let n = 0;
const prod = (marca, nombre, precio, extra = {}) => {
  const p = { id: `${marca}:${n++}`, marca, nombre, precio, stock: true, cat: clasificar(nombre), ...extra };
  return { ...p, desc: descuento(p), tokens: tokenizar(nombre), t: p.visto ? Date.parse(p.visto) : 0 };
};
const productos = [
  prod('a', 'Buzo Canguro Negro', 50000),
  prod('a', 'Hoodie Boxy Black', 62000, { antes: 80000 }),
  prod('a', 'Crewneck Gris', 45000),
  prod('b', 'Buzo Capucha Negro', 48000, { stock: false }),
  prod('b', 'Campera de Jean', 90000),
  prod('b', 'Jean Recto Azul', 70000),
  prod('a', 'Riñonera Negra', 20000),
  prod('a', 'Mochila Urbana', 35000),
];

const ids = (r) => r.resultados.map((p) => p.nombre);

test('buzo canguro negro: sólo buzos con capucha y negros, con sinónimos', () => {
  const r = buscar(productos, { q: 'buzo canguro negro', orden: 'precio-asc' }, marcaPorSlug);
  assert.deepEqual(ids(r), ['Buzo Canguro Negro', 'Hoodie Boxy Black']);
});

test('hoodie incluye buzos con capucha pero no crewnecks', () => {
  const r = buscar(productos, { q: 'hoodies', orden: 'precio-asc' }, marcaPorSlug);
  assert.deepEqual(ids(r), ['Buzo Canguro Negro', 'Hoodie Boxy Black']);
});

test('sin stock se excluye salvo que se pida', () => {
  const r = buscar(productos, { q: 'buzo capucha', orden: 'precio-asc', sinStock: true }, marcaPorSlug);
  assert.ok(ids(r).includes('Buzo Capucha Negro'));
});

test('jean no trae camperas de jean, y campera de jean no trae jeans', () => {
  assert.deepEqual(ids(buscar(productos, { q: 'jean' }, marcaPorSlug)), ['Jean Recto Azul']);
  assert.deepEqual(ids(buscar(productos, { q: 'campera de jean' }, marcaPorSlug)), ['Campera de Jean']);
});

test('riñonera no trae mochilas', () => {
  assert.deepEqual(ids(buscar(productos, { q: 'riñonera' }, marcaPorSlug)), ['Riñonera Negra']);
});

test('filtros de oferta y segmento', () => {
  assert.deepEqual(ids(buscar(productos, { q: 'buzo', oferta: true }, marcaPorSlug)), ['Hoodie Boxy Black']);
  assert.deepEqual(ids(buscar(productos, { q: '', segmento: 'clasico' }, marcaPorSlug)), ['Jean Recto Azul', 'Campera de Jean']);
});

test('si ninguna coincide con todas las palabras, muestra parecidos', () => {
  const r = buscar(productos, { q: 'buzo negro violeta' }, marcaPorSlug);
  assert.equal(r.parecidos, true);
  assert.ok(r.resultados.length > 0);
});

test('agrupa por marca ordenando por el precio más bajo con stock', () => {
  const r = buscar(productos, { q: 'buzo', sinStock: true }, marcaPorSlug);
  const g = agruparPorMarca(r.resultados, marcaPorSlug, 'precio-asc');
  assert.deepEqual(g.map((x) => [x.marca.slug, x.desde]), [['a', 45000], ['b', 48000]]);
});

test('interpretar deja las palabras específicas como filtro', () => {
  assert.deepEqual(interpretar('pantalón cargo').resto, ['cargo']);
  assert.equal(interpretar('remeras').categoria, 'remera');
});

test('ranking de descuentos y drops recientes', () => {
  const ahora = Date.parse('2026-12-09T00:00:00Z');
  const lista = [
    prod('a', 'Remera 1', 10000, { antes: 20000 }),
    prod('a', 'Remera 2', 10000, { antes: 20000 }),
    prod('a', 'Remera 3', 15000, { antes: 20000 }),
    prod('b', 'Camisa 1', 30000, { visto: '2026-12-08T10:00:00Z' }),
    prod('b', 'Camisa 2', 30000, { visto: '2026-12-08T11:00:00Z' }),
    prod('b', 'Camisa 3', 30000, { visto: '2026-12-07T11:00:00Z' }),
  ];
  const ranking = rankingDescuentos({ productos: lista, marcas, resumen: { marcas: {} } });
  assert.equal(ranking[0].marca.slug, 'a');
  assert.equal(ranking[0].promedio, 42);
  const drops = dropsRecientes(lista, marcaPorSlug, { ahora });
  assert.equal(drops.length, 1);
  assert.equal(drops[0].marca.slug, 'b');
  assert.equal(drops[0].cantidad, 3);
});

test('próximos drops: vencidos afuera, avisos sin fecha aparte, nada de código ni fechas absurdas', () => {
  const ahora = Date.parse('2026-12-09T00:00:00Z');
  const datos = {
    marcaPorSlug,
    manuales: [
      { marca: 'a', titulo: 'Viejo', fecha: '2026-12-01T20:00:00-03:00' },
      { marca: 'b', titulo: 'Nuevo', fecha: '2026-12-12T20:00:00-03:00' },
    ],
    resumen: {
      marcas: {
        a: {
          senales: [
            { tipo: 'anuncio', texto: 'Próximo drop' },
            { tipo: 'anuncio', texto: 'Drop viernes 20hs', fecha: '2026-12-11T23:00:00Z' },
            { tipo: 'preventa', texto: 'PREVENTA "> · Mujer' },
            { tipo: 'cuenta-regresiva', texto: 'Cuenta', fecha: '2027-06-01T00:00:00Z' },
          ],
        },
      },
    },
  };
  assert.deepEqual(proximosDrops(datos, { ahora }).map((x) => x.texto), ['Drop viernes 20hs', 'Nuevo']);
  assert.deepEqual(avisosSinFecha(datos, { ahora }).map((x) => x.texto), ['Próximo drop']);
});

test('variado: como mucho N productos por marca', () => {
  const lista = [{ marca: 'a' }, { marca: 'a' }, { marca: 'a' }, { marca: 'b' }];
  assert.equal(variado(lista, 2).length, 3);
});
