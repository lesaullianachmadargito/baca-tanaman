import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buatData, dataUji, rataUji } from '../src/lib/kebocoran.ts';

test('tanpa pengaruh kekeringan, hanya uji acak yang tampak hebat', () => {
  const a = { stres: 0, ciri: 2.5 };
  assert.ok(rataUji(a, 'acak') > 0.93, `acak ${rataUji(a, 'acak')}`);
  const t = rataUji(a, 'tanaman', 200);
  assert.ok(t > 0.42 && t < 0.58, `tanaman ${t}`);
});
test('pengaruh yang nyata tetap terbaca pada tanaman baru', () => {
  assert.ok(rataUji({ stres: 6, ciri: 0.8 }, 'tanaman') > 0.93);
});
test('uji per tanaman tidak mencampur tanaman yang sama', () => {
  const d = buatData({ stres: 1, ciri: 1 }); const u = new Set(dataUji(d, 'tanaman', 2));
  const uji = new Set([...u].map((i) => d[i].tanaman)); const latih = new Set(d.filter((_, i) => !u.has(i)).map((x) => x.tanaman));
  assert.ok([...uji].every((p) => !latih.has(p)));
  assert.equal(uji.size, 2);
});
