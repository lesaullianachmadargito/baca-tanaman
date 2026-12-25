import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beda, bersihkan, latar, saatGerak } from '../src/lib/gerak.ts';

const L = 100; const T = 60;
const bingkai = (isi: (x: number, y: number) => number) => { const d = new Uint8ClampedArray(L * T * 4); for (let y = 0; y < T; y++) for (let x = 0; x < L; x++) d.fill(isi(x, y), (y * L + x) * 4, (y * L + x) * 4 + 4); return d; };

test('kilatan satu bingkai penuh tidak dianggap gerakan daun', () => {
  const titik = [{ x: 80, y: 30, r: 5 }, { x: 20, y: 30, r: 5 }];
  // Bingkai 3 menjadi hitam, daun kanan menutup di bingkai 12, daun kiri di bingkai 30.
  const nilai = (n: number) => bingkai((x) => (n === 3 ? 0 : (x > 70 && x < 90 && n >= 12) || (x > 10 && x < 30 && n >= 30) ? 90 : 200));
  const t: number[] = []; const m: number[][] = [[], []];
  for (let n = 1; n < 45; n++) { const [a, b] = [nilai(n), nilai(n - 1)]; const g = latar(a, b, L, T); t.push(n / 10); titik.forEach((w, i) => m[i].push(bersihkan(beda(a, b, L, T, w), g))); }
  assert.equal(saatGerak(t, m[0]), 1.2);
  assert.equal(saatGerak(t, m[1]), 3);
});
test('gambar yang diam menghasilkan null', () => {
  assert.equal(saatGerak(Array.from({ length: 40 }, (_, i) => i), Array.from({ length: 40 }, (_, i) => 0.3 + 0.1 * (i % 3))), null);
});
