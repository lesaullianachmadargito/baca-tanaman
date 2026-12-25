import assert from 'node:assert/strict';
import test from 'node:test';
import { bagianMati, jarakDaun, latarIkut, tandaiDaun, terjauh, type Gambar } from '../src/lib/daun/bentuk.ts';
import { readFileSync } from 'node:fs';
import { bentuk, KISARAN, kisaranTiba, lamanya, LAJU_AKSI, tiba } from '../src/lib/daun/sinyal.ts';

/** Daun lonjong hijau di atas latar, dengan bercak cokelat bila diminta. */
function foto(latar: [number, number, number], bercak: [number, number, number, number][] = []): Gambar {
  const lebar = 120; const tinggi = 80; const data = new Uint8ClampedArray(lebar * tinggi * 4);
  for (let y = 0; y < tinggi; y++) for (let x = 0; x < lebar; x++) {
    let c = ((x - 60) / 50) ** 2 + ((y - 40) / 28) ** 2 < 1 ? [60 + (x % 5), 130 + (y % 6), 50] : latar;
    if (bercak.some(([a, b, r, t]) => Math.abs(x - a) < r && Math.abs(y - b) < t)) c = [110, 70, 40];
    data.set([...c, 255], (y * lebar + x) * 4);
  }
  return { data, lebar, tinggi };
}

test('daun ditemukan dari titik sentuh, latar tidak ikut', () => {
  const p = tandaiDaun(foto([225, 220, 215]), 60, 40)!; let n = 0; for (const v of p) n += +!!v;
  const luas = Math.PI * 50 * 28; assert.ok(Math.abs(n - luas) / luas < 0.06, `luas ${n} dari ${luas}`); assert.equal(p[0], 0);
});
test('menyentuh tembok atau kulit tidak dianggap daun', () => {
  assert.equal(tandaiDaun(foto([225, 220, 215]), 2, 2), null); assert.equal(tandaiDaun(foto([205, 160, 135]), 2, 2), null);
});
test('bercak di tengah daun ditandai mati', () => {
  const p = tandaiDaun(foto([225, 220, 215], [[60, 40, 6, 6]]), 30, 40)!; assert.equal(p[40 * 120 + 60], 2); const b = bagianMati(p); assert.ok(b > 0.015 && b < 0.05, `bagian ${b}`);
});
test('potensial aksi memutari jaringan mati, sinyal luka menembusnya', () => {
  const p = tandaiDaun(foto([225, 220, 215], [[60, 40, 4, 18]]), 30, 40)!; const a = 40 * 120 + 30; const z = 40 * 120 + 90;
  const aksi = jarakDaun(p, 120, 80, a, false)[z]; const luka = jarakDaun(p, 120, 80, a, true)[z]; assert.ok(Math.abs(luka - 60) < 1); assert.ok(aksi > 66 && aksi < 90, `memutar ${aksi}`);
});
test('jarak miring mendekati garis lurus', () => {
  const p = new Uint8Array(100 * 100).fill(1); const d = jarakDaun(p, 100, 100, 0, true); assert.ok(Math.abs(d[60 * 100 + 80] - 100) < 3); assert.equal(terjauh(d), 9999);
});
test('waktu tiba memakai kecepatan yang sama dengan halaman lain', () => {
  const balapan = readFileSync('src/components/jenis/Balapan.astro', 'utf8'); const jagung = balapan.match(/Daun jagung, diberi es', v: ([\d.]+)/);
  assert.equal(Number(jagung?.[1]), LAJU_AKSI, 'kecepatan jagung harus sama dengan halaman Jenis sinyal');
  assert.ok(Math.abs(tiba('es', 90) - 3) < 1e-9); assert.equal(tiba('es', Infinity), Infinity);
  assert.ok(tiba('luka', 80) - tiba('luka', 60) > tiba('luka', 20) - tiba('luka', 0), 'sinyal luka melambat makin jauh');
});
test('perkiraan berada di dalam kisaran yang dilaporkan', () => {
  for (const r of ['es', 'luka'] as const) for (const mm of [10, 40, 90, 110]) { const [a, b] = kisaranTiba(r, mm); assert.ok(a < b && tiba(r, mm) >= a && tiba(r, mm) <= b, `${r} ${mm} mm: ${tiba(r, mm)} di luar ${a} sampai ${b}`); }
  assert.deepEqual(KISARAN.es, [1, 100]);
});
test('bentuk sinyal: luka bertahan jauh lebih lama daripada potensial aksi', () => { assert.equal(bentuk('es', 0), 0); assert.ok(bentuk('es', 30) < 0.02 && bentuk('luka', 30) > 0.6); });
test('waktu ditulis dalam kata-kata', () => { assert.equal(lamanya(0.42), '0,4 detik'); assert.equal(lamanya(12.4), '12 detik'); assert.equal(lamanya(96), '1,6 menit'); });

test('latar hijau yang ikut terbaca dikenali', () => {
  const penuh = new Uint8Array(100).fill(1); assert.equal(latarIkut(penuh, 10, 10), true);
  const tengah = new Uint8Array(100); for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) tengah[y * 10 + x] = 1; assert.equal(latarIkut(tengah, 10, 10), false);
});
