import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gabung, HALUS, bacaKepala, kepala, masukan, SISI } from '../src/lib/daun/hitung.ts';
import { baca, KELAS, KONDISI } from '../src/lib/daun/kondisi.ts';

test('masukan dinormalkan per lapis warna', () => {
  const x = masukan(new Uint8ClampedArray(SISI * SISI * 4).fill(255)); const n = SISI * SISI;
  assert.equal(x.length, 3 * n); assert.ok(Math.abs(x[0] - (1 - 0.485) / 0.229) < 1e-5); assert.ok(Math.abs(x[2 * n] - (1 - 0.406) / 0.225) < 1e-5);
});
test('skor kelas sama dengan rata-rata peta pengaruhnya ditambah bias', () => {
  const ciri = 5; const kelas = 3; const isi = Float32Array.from({ length: kelas * (ciri + 1) }, (_, i) => Math.sin(i * 1.7)); const k = bacaKepala(isi.buffer, kelas); assert.equal(k.ciri, ciri);
  const peta = Float32Array.from({ length: ciri * 4 }, (_, i) => Math.abs(Math.cos(i))); const { peluang, pengaruh } = kepala(peta, k); const skor = pengaruh.map((p, q) => p.reduce((a, b) => a + b) / 4 + isi[kelas * ciri + q]);
  assert.ok(Math.abs(peluang.reduce((a, b) => a + b) - 1) < 1e-6); for (let q = 1; q < kelas; q++) assert.ok(Math.abs(Math.log(peluang[q] / peluang[0]) - (skor[q] - skor[0])) < 1e-4);
});
test('peluang tipis dibaca sebagai kurang yakin', () => {
  const b = baca([0.34, 0.33, 0.3, 0.03], { tinggi: 0.7, sedang: 0.45 }); assert.equal(b.kelas, 'sehat'); assert.equal(b.yakin, 'rendah'); assert.equal(b.urut.length, KELAS.length);
  assert.equal(baca([0.05, 0.8, 0.1, 0.05], { tinggi: 0.7, sedang: 0.45 }).yakin, 'tinggi');
});
test('tiap kelas punya penjelasan dan langkah cek', () => { for (const k of KELAS) for (const v of Object.values(KONDISI[k])) assert.ok(v.length > 8, k); });
test('berkas model cocok dengan daftar kelas dan angka yang ditampilkan', () => {
  const m = JSON.parse(readFileSync('src/data/model-daun.json', 'utf8')); const kep = readFileSync('public/model/kepala.bin'); assert.ok(existsSync('public/model/daun.onnx'));
  assert.equal(kep.length, 4 * KELAS.length * (960 + 1)); assert.equal(m.kelas, KELAS.length); assert.equal(m.matriks.length, KELAS.length);
  const jumlah = m.matriks.flat().reduce((a: number, b: number) => a + b, 0); assert.equal(jumlah, m.jumlah, 'semua foto diuji sekali di ujian ketat');
  const benar = m.matriks[0][0] / m.matriks[0].reduce((a: number, b: number) => a + b, 0); assert.ok(benar > 0.3 && benar <= 1); assert.ok(m.uji.yakin.tinggi > m.uji.yakin.sedang && m.uji.yakin.sedang > m.uji.yakin.rendah, 'makin yakin harus makin sering benar');
});

test('enam potongan yang sepakat menghasilkan peluang yang sama', () => {
  const satu = { peluang: [0.7, 0.2, 0.1], pengaruh: [new Float32Array(49).fill(1), new Float32Array(49).fill(2), new Float32Array(49)] };
  const g = gabung(Array.from({ length: 6 }, () => satu)); [0.7, 0.2, 0.1].forEach((v, i) => assert.ok(Math.abs(g.peluang[i] - v) < 1e-5));
  assert.equal(g.pengaruh[0].length, HALUS * HALUS); assert.ok(g.pengaruh[1].every((v) => Math.abs(v - 2) < 1e-6));
});

test('peta dari potongan yang dicerminkan dan diperbesar kembali ke tempat asalnya', () => {
  const peta = new Float32Array(49); peta[0] = 1; // pojok kiri atas pada potongan
  const h = { peluang: [1], pengaruh: [peta] }; const letak = (g: { pengaruh: Float32Array[] }) => { const i = g.pengaruh[0].indexOf(Math.max(...g.pengaruh[0])); return [i % HALUS, Math.floor(i / HALUS)]; };
  assert.deepEqual(letak(gabung([h], [[0, 0, 1, false]])), [0, 0]);
  const [x, y] = letak(gabung([h], [[0, 0, 1, true]])); assert.ok(x >= HALUS - 3 && y === 0);
  assert.deepEqual(letak(gabung([h], [[0.3, 0.3, 0.7, false]])), [6, 6]);
});
