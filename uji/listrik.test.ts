import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { angka, jalur, nilai, potong, tanda, type Titik } from '../src/lib/grafik.ts';
import { bagianTerbaca, kabelAksi, nernst, tibaVariasi } from '../src/lib/simulasi.ts';

const puncak = (t: Titik[]) => Math.max(...t.map((p) => p[1]));
const baca = (nama: string) => JSON.parse(readFileSync(new URL(`../src/data/${nama}`, import.meta.url), 'utf8'));

test('potensial aksi pada model bersifat semua atau tidak sama sekali', () => {
  const jauh = (rangsang: number) => puncak(kabelAksi({ rangsang })[1]);
  assert.ok(jauh(100) < -65, 'rangsang lemah tidak sampai');
  assert.ok(jauh(400) > 20, 'rangsang cukup sampai');
  assert.ok(Math.abs(jauh(400) - jauh(800)) < 1, 'rangsang dua kali lebih kuat tidak menambah tinggi');
});

test('saluran kalium di atas batas terbit menghentikan perambatan', () => {
  const jauh = (kalium: number) => puncak(kabelAksi({ rangsang: 500, lama: 5, kalium, durasi: 60, ruas: 60, ukur: [1, 30] })[1]);
  assert.ok(jauh(30) > 0);
  assert.ok(jauh(34) < -40);
});

test('potensial Nernst cocok dengan hitungan tangan pada 20 °C', () => {
  assert.equal(Math.round(nernst(0.1, 100)), -175);
  assert.equal(Math.round(nernst(1.3, 10, -1)), 52);
  assert.equal(Math.round(nernst(0.1, 0.00002, 2)), 108);
});

test('model tekanan xilem mendekati kecepatan terukur pada kacang polong', () => {
  const v = 1 / (tibaVariasi(38.5) - tibaVariasi(37.5));
  assert.ok(v > 7 && v < 9.5, `kecepatan ${v}`);
  assert.equal(tibaVariasi(200), Infinity);
});

test('hambatan masuk alat menentukan tegangan yang terbaca', () => {
  assert.equal(Math.round(bagianTerbaca(16e6, 1e6) * 100), 6);
  assert.equal(Math.round(bagianTerbaca(16e6, 1e9) * 100), 98);
});

test('hasil baca grafik cocok dengan Tabel 1 de Bakker dan Coronel 2023', () => {
  const g = baca('rekaman/grafik.json');
  const dasar = (n: string, e: string) => Math.min(...g[n][e].map((p: Titik) => p[1]));
  const dekat = (a: number, b: number) => assert.ok(Math.abs(a - b) < 2.5, `${a} vs ${b}`);
  dekat(dasar('mimosa-es', 'E1'), -137);
  dekat(dasar('mimosa-es', 'E2'), -83);
  dekat(dasar('mimosa-api', 'E1'), -137);
  dekat(dasar('mimosa-api', 'E2'), -87);
  dekat(dasar('mimosa-api', 'E3'), -97);
});

test('waktu tiap rekaman selalu maju', () => {
  const g = baca('rekaman/grafik.json');
  for (const [nama, seri] of Object.entries<Record<string, Titik[]>>(g)) for (const [k, titik] of Object.entries(seri)) for (let i = 1; i < titik.length; i++) assert.ok(titik[i][0] >= titik[i - 1][0], `${nama} ${k} ${i}`);
  for (const [nama, r] of Object.entries<any>(baca('rekaman/dionaea.json'))) assert.equal(r.t.length, r.mV.length, nama);
});

test('alat bantu grafik', () => {
  assert.equal(angka(-1234.5, 1), '−1.234,5');
  assert.equal(angka(-0.01, 1), '0,0');
  assert.deepEqual(tanda([-1, 1], 0.5), [-1, -0.5, 0, 0.5, 1]);
  assert.equal(nilai([[0, 0], [2, 10]], 1), 5);
  assert.deepEqual(potong([[0, 0], [2, 10], [4, 0]], [1, 3]), [[1, 5], [2, 10], [3, 5]]);
  assert.equal(jalur([[0, 0], [1, 1]], [0, 1], [0, 1]), 'M0.0 1000.0L1000.0 0.0');
});
