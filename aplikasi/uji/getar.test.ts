import assert from 'node:assert/strict';
import test from 'node:test';
import { keKuat, pola, polaPutus, simpangan, PENGGAL } from '../src/lib/getar.ts';
import type { Titik } from '../../src/lib/grafik.ts';

const denyut: Titik[] = [[0, -140], [4, -140], [5, -60], [6, -100], [9, -140], [10, -140]];
const jumlah = (a: number[]) => a.reduce((x, y) => x + y, 0);

test('simpangan memuncak di puncak denyut dan nol saat tenang', () => {
  const s = simpangan(denyut, [0, 10], 100, -140);
  assert.equal(s[10], 0); assert.equal(Math.max(...s), 1);
  assert.ok(Math.abs(s.indexOf(1) - 50) <= 1);
});
test('arah sinyal tidak mengubah getarannya', () => {
  const turun = denyut.map(([t, v]) => [t, -v]) as Titik[];
  assert.deepEqual(simpangan(turun, [0, 10], 50, 140), simpangan(denyut, [0, 10], 50, -140));
});
test('derau tidak digetarkan, sinyal lemah tetap terasa', () => {
  assert.equal(keKuat(0.05), 0); assert.ok(keKuat(0.08) >= 28); assert.equal(keKuat(1), 255);
});
test('lama pola sama dengan lama rekaman yang diputar', () => {
  const s = simpangan(denyut, [0, 10], 75, -140);
  assert.equal(jumlah(pola(s).waktu), 75 * PENGGAL); assert.equal(jumlah(polaPutus(s).waktu), 75 * PENGGAL);
});
test('pola putus hanya nyala penuh atau mati, dan bergantian', () => {
  const { kuat, waktu } = polaPutus(simpangan(denyut, [0, 10], 80, -140));
  assert.ok(kuat.every((k) => k === 0 || k === 255)); assert.ok(kuat.every((k, i) => i === 0 || k !== kuat[i - 1])); assert.ok(waktu.every((w) => w > 0));
});
test('sinyal yang lebih kuat membuat nyala lebih lama', () => {
  const nyala = (v: number) => { const { waktu, kuat } = polaPutus(Array(20).fill(v)); return jumlah(waktu.filter((_, i) => kuat[i] > 0)); };
  assert.ok(nyala(0.2) < nyala(0.5) && nyala(0.5) < nyala(1)); assert.equal(nyala(0), 0);
});
test('rekaman datar tidak menghasilkan pembagian dengan nol', () => {
  assert.deepEqual(simpangan([[0, 5], [1, 5]], [0, 1], 4, 5), [0, 0, 0, 0]);
});
