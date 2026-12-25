import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { cwsi, inferno, posisi, derajat } from '../src/lib/termal.ts';

const baca = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url));
const data = JSON.parse(baca('src/data/pennycress.json').toString());
const bin = baca('public/data/pennycress.bin');
const { w, h, x: x0, y: y0 } = data.potong;

test('CWSI bernilai 0 di acuan basah, 1 di acuan kering, dan linear di antaranya', () => {
  assert.equal(cwsi(20, 20, 30), 0);
  assert.equal(cwsi(30, 20, 30), 1);
  assert.equal(cwsi(25, 20, 30), 0.5);
  assert.ok(cwsi(32, 20, 30)! > 1);
});

test('CWSI menolak acuan kering yang tidak lebih panas', () => {
  assert.equal(cwsi(25, 30, 30), null);
  assert.equal(cwsi(25, 31, 30), null);
});

test('Warna inferno makin terang saat suhu naik', () => {
  const terang = (t: number) => { const [r, g, b] = inferno(t); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (let i = 1; i <= 50; i++) assert.ok(terang(i / 50) >= terang((i - 1) / 50), `turun di ${i / 50}`);
  assert.equal(posisi(5, 21, 31), 0);
  assert.equal(posisi(99, 21, 31), 1);
});

test('Suhu ditulis dengan koma desimal', () => assert.equal(derajat(22.04), '22,0 °C'));

test('Matriks ringkas lengkap dan memuat 20 tanaman', () => {
  assert.equal(bin.length, w * h * 2);
  assert.deepEqual([...new Set(bin.subarray(w * h))].sort((a, b) => a - b), Array.from({ length: 21 }, (_, i) => i));
});

const mentah = new URL('../data/mentah/pennycress/FLIR0077.csv', import.meta.url);
test('Setiap piksel ringkas cocok dengan FLIR0077.csv', { skip: !existsSync(mentah) && 'data mentah belum diunduh' }, () => {
  const csv = readFileSync(mentah, 'utf8').trim().split(/[\r\n]+/).map((b) => b.split(',').map(Number));
  assert.deepEqual([csv.length, csv[0].length], [480, 640]);
  let terburuk = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    terburuk = Math.max(terburuk, Math.abs(data.dasar + bin[y * w + x] * data.langkah - csv[y + y0][x + x0]));
  assert.ok(terburuk <= data.langkah / 2 + 1e-9, `selisih terbesar ${terburuk} °C`);
});
