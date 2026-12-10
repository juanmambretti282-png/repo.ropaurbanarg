import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codificar, decodificar, filtrarDatos, leerCookieVieja, PATRON_CODIGO, SIN_FILTRO } from '../lib/seleccion.mjs';

const slugs = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];

test('sin marcas ocultas el código es "todas"', () => {
  assert.equal(codificar(new Set(), slugs), SIN_FILTRO);
  assert.deepEqual(decodificar(SIN_FILTRO, slugs), new Set());
});

test('el código va y vuelve sin perder marcas', () => {
  for (const ocultas of [['a'], ['d'], ['e'], ['i'], ['a', 'i'], ['b', 'c', 'h'], slugs]) {
    const codigo = codificar(new Set(ocultas), slugs);
    assert.match(codigo, new RegExp(`^${PATRON_CODIGO}$`));
    assert.deepEqual(decodificar(codigo, slugs), new Set(ocultas), `ocultas ${ocultas}`);
  }
});

test('cada selección tiene un solo código: sin ceros al final', () => {
  assert.equal(codificar(new Set(['a']), slugs), '1');
  assert.equal(codificar(new Set(['e']), slugs), '01');
  assert.equal(decodificar('10', slugs), null);
});

test('una marca nueva al final no cambia los códigos existentes', () => {
  const codigo = codificar(new Set(['b', 'g']), slugs);
  assert.equal(codificar(new Set(['b', 'g']), [...slugs, 'j']), codigo);
});

test('códigos inválidos se rechazan', () => {
  assert.equal(decodificar('', slugs), null);
  assert.equal(decodificar('zz', slugs), null);
  assert.equal(decodificar('fff', slugs), null); // marca 10, 11 y 12: no existen
  assert.equal(decodificar('1111', slugs), null); // más largo que la lista
  assert.equal(decodificar('002', slugs), null); // bit de una marca que no existe (posición 9)
  assert.equal(decodificar(undefined, slugs), null);
});

test('filtrarDatos saca productos y marcas ocultas', () => {
  const datos = { marcas: [{ slug: 'a' }, { slug: 'b' }], productos: [{ marca: 'a' }, { marca: 'b' }, { marca: 'b' }] };
  const d = filtrarDatos(datos, new Set(['b']));
  assert.deepEqual(d.marcasVisibles, [{ slug: 'a' }]);
  assert.equal(d.productos.length, 1);
  assert.equal(filtrarDatos(datos, new Set()).productos.length, 3);
});

test('leerCookieVieja entiende el formato anterior', () => {
  assert.deepEqual(leerCookieVieja(encodeURIComponent('a,b')), ['a', 'b']);
  assert.deepEqual(leerCookieVieja(''), []);
  assert.deepEqual(leerCookieVieja('%E0%A4%A'), ['%E0%A4%A']);
});

test('marcasUnaVez deja sólo las marcas que no se repiten en la página', async () => {
  const { marcasUnaVez } = await import('../lib/analisis.mjs');
  assert.deepEqual(marcasUnaVez(['a', 'b'], ['b', 'c'], ['d', 'd']), new Set(['a', 'c']));
  assert.deepEqual(marcasUnaVez(), new Set());
});

test('variantes de foto: espacios y comas no rompen el srcset', async () => {
  const { variantes } = await import('../lib/fotos.mjs');
  const srcset = variantes('https://x.vteximg.com.br/arquivos/ids/1-600-auto/p_ Remera, blanca.jpg?v=1');
  assert.ok(srcset);
  for (const candidato of srcset.split(', ')) assert.match(candidato, /^\S+ \d+w$/);
});
