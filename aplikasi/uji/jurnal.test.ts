import assert from 'node:assert/strict';
import test from 'node:test';
import { kapan, perTanaman, perubahan, type Catatan } from '../src/lib/jurnal.ts';

const c = (tanaman: string, waktu: number, kelas: Catatan['kelas'] = 'sehat', ragu = false) => ({ id: String(waktu), tanaman, waktu, kelas, yakin: 'tinggi', ragu, foto: null as unknown as Blob, tulisan: '' }) as Catatan;
const KINI = new Date(2026, 11, 26, 9).getTime();

test('nama yang hanya beda huruf besar atau spasi digabung', () => {
  const t = perTanaman([c('Cabai  depan', 3), c('cabai depan ', 2), c('Sirih', 1)]);
  assert.deepEqual(t.map((x) => [x.nama, x.catatan.length]), [['Cabai  depan', 2], ['Sirih', 1]]);
});
test('hari dihitung dari tanggal, bukan dari 24 jam', () => {
  assert.equal(kapan(new Date(2026, 11, 26, 0, 5).getTime(), KINI), 'Hari ini');
  assert.equal(kapan(new Date(2026, 11, 25, 23, 55).getTime(), KINI), 'Kemarin');
  assert.equal(kapan(new Date(2026, 11, 22, 12).getTime(), KINI), '4 hari lalu');
  assert.equal(kapan(new Date(2026, 10, 3).getTime(), KINI), '3 November');
  assert.equal(kapan(new Date(2025, 10, 3).getTime(), KINI), '3 November 2025');
});
test('perubahan tidak menyimpulkan dari foto yang meragukan', () => {
  assert.match(perubahan([c('a', 2)]), /pembandingnya/); assert.match(perubahan([c('a', 2, 'sehat'), c('a', 1, 'rusak')]), /membaik/);
  assert.match(perubahan([c('a', 2, 'rusak'), c('a', 1, 'sehat')]), /berubah/); assert.match(perubahan([c('a', 2, 'rusak', true), c('a', 1)]), /belum bisa dipastikan/);
});
