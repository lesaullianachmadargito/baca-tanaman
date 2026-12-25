import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { analisis, bacaCsv, bacaWav, bagian50, type Deret } from '../src/lib/analisis.ts';
import { beda, saatGerak } from '../src/lib/gerak.ts';
import { lolosTinggi } from '../src/lib/simulasi.ts';

const baca = (nama: string) => JSON.parse(readFileSync(new URL(`../src/data/rekaman/${nama}.json`, import.meta.url), 'utf8'));
const grafik = baca('grafik');
const dionaea = baca('dionaea');
const deret = (p: [number, number][], k = 1): Deret => ({ t: p.map(([t]) => (t - p[0][0]) * k), v: p.map(([, v]) => v) });
const buat = (detik: number, laju: number, f: (t: number) => number): Deret => { const t = Array.from({ length: detik * laju }, (_, i) => i / laju); return { t, v: t.map(f) }; };

test('rekaman asli dikenali sesuai jenisnya', () => {
  const es = analisis(deret(grafik['mimosa-es'].E1));
  assert.equal(es.dugaan, 'aksi');
  assert.ok(Math.abs(es.kejadian[0].tinggi + 137) < 4, `tinggi ${es.kejadian[0].tinggi}`);
  const kuat = analisis({ t: dionaea.kuat.t, v: dionaea.kuat.mV });
  assert.equal(kuat.dugaan, 'aksi');
  assert.equal(kuat.kejadian[0].jumlahPuncak, 2);
  assert.equal(analisis({ t: dionaea.lemah.t, v: dionaea.lemah.mV }).dugaan, 'tenang');
  assert.equal(analisis(deret(grafik['gandum-kering7'].dU, 60)).dugaan, 'lambat');
});

test('gangguan dikenali', () => {
  const acak = (i: number) => (((Math.sin(i * 12.9898) * 43758.5453) % 1) - 0.5) * 0.6;
  assert.equal(analisis(buat(4, 1000, (t) => 5 * Math.sin(2 * Math.PI * 50 * t))).dugaan, 'dengung');
  assert.ok(bagian50(buat(4, 1000, (t) => 5 * Math.sin(2 * Math.PI * 3 * t))) < 0.05);
  assert.equal(analisis(buat(600, 5, (t) => 0.2 * t + acak(t))).dugaan, 'hanyut');
  assert.equal(analisis(buat(10, 200, (t) => (Math.abs(t - 5) < 0.02 ? 40 : acak(t)))).dugaan, 'kilat');
  assert.equal(analisis(buat(60, 20, (t) => acak(t))).dugaan, 'tenang');
});

test('CSV dari berbagai aplikasi terbaca', () => {
  const a = bacaCsv('waktu (detik),mV\n0,1.5\n0.5,2\n1,3\n1.5,4\n2,5');
  assert.deepEqual(a.waktu, [0, 0.5, 1, 1.5, 2]);
  const b = bacaCsv('\uFEFFwaktu (menit);E1;E2\r\n0;1,5;0\r\n1;2,5;0\r\n2;3,5;0\r\n3;4;1\r\n4;5;1\r\n');
  assert.equal(b.waktu![1], 60);
  assert.equal(b.kolom[0].v[0], 1.5);
  assert.equal(b.kolom.length, 2);
  assert.equal(bacaCsv('1\n2\n3\n4\n5\n6').waktu, null);
  assert.throws(() => bacaCsv('halo'));
  assert.throws(() => bacaCsv('a,b\nx,y\nx,y\nx,y\nx,y\nx,y'));
  assert.throws(() => bacaCsv('5,1\n4,1\n3,1\n2,1\n1,1'));
});

test('WAV 16 bit dua kanal terbaca', () => {
  const n = 100; const b = new ArrayBuffer(44 + n * 4); const d = new DataView(b);
  const tulis = (o: number, s: string) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  tulis(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); tulis(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true);
  d.setUint32(24, 10000, true); d.setUint32(28, 40000, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); tulis(36, 'data'); d.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { d.setInt16(44 + i * 4, i * 100, true); d.setInt16(46 + i * 4, -i * 100, true); }
  const w = bacaWav(b);
  assert.equal(w.laju, 10000); assert.equal(w.kanal.length, 2); assert.equal(w.kanal[0].length, 100);
  assert.ok(Math.abs(w.kanal[1][50] + 5000 / 32768) < 1e-9);
  assert.throws(() => bacaWav(new ArrayBuffer(50)));
});

test('saringan menghapus sinyal lambat, bukan yang cepat', () => {
  const tinggi = (lama: number, hz: number) => Math.max(...lolosTinggi(Array.from({ length: 4000 }, (_, i) => { const t = (i / 4000) * lama * 4; return [t, 10 * Math.exp(-(((t - lama * 2) / (lama / 3)) ** 2))] as [number, number]; }), hz).map((p) => Math.abs(p[1])));
  assert.ok(tinggi(1200, 0.07) < 0.5, 'potensial sistem 20 menit hilang');
  assert.ok(tinggi(2, 0.07) > 7, 'potensial aksi 2 detik tersisa');
  assert.equal(tinggi(2, 0), 10);
});

test('gerak di video ditemukan pada waktunya', () => {
  const t = Array.from({ length: 60 }, (_, i) => i / 15);
  assert.ok(Math.abs(saatGerak(t, t.map((x) => 0.3 + 12 * Math.exp(-(((x - 2.4) / 0.15) ** 2))))! - 2.4) < 0.1);
  assert.equal(saatGerak(t, t.map((_, i) => 0.3 + (i % 3) * 0.1)), null);
  const a = new Uint8ClampedArray(40 * 40 * 4); const b = a.slice().fill(100);
  assert.ok(Math.abs(beda(a, b, 40, 40, { x: 20, y: 20, r: 5 }) - 100) < 1);
});
