import type { Kelas, Yakin } from '../../../src/lib/daun/kondisi';

/** Jurnal daun disimpan di IndexedDB milik aplikasi. Tidak ada yang dikirim keluar. */
export interface Catatan { id: string; tanaman: string; waktu: number; kelas: Kelas; yakin: Yakin; ragu: boolean; foto: Blob; tulisan: string }

let buka: Promise<IDBDatabase> | null = null;
const basis = () => (buka ??= new Promise((beres, gagal) => {
  const r = indexedDB.open('jurnal-daun', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('catatan', { keyPath: 'id' }).createIndex('waktu', 'waktu');
  r.onsuccess = () => beres(r.result); r.onerror = () => { buka = null; gagal(r.error); };
}));
async function jalankan<T>(cara: IDBTransactionMode, kerja: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const t = (await basis()).transaction('catatan', cara); const r = kerja(t.objectStore('catatan'));
  return new Promise((beres, gagal) => { t.oncomplete = () => beres(r.result); t.onerror = t.onabort = () => gagal(t.error); });
}
export const simpanCatatan = (c: Catatan) => jalankan('readwrite', (s) => s.put(c));
export const hapusCatatan = (id: string) => jalankan('readwrite', (s) => s.delete(id));
export const kosongkan = () => jalankan('readwrite', (s) => s.clear());
/** Terbaru lebih dulu. */
export const semuaCatatan = async () => (await jalankan<Catatan[]>('readonly', (s) => s.getAll())).sort((a, b) => b.waktu - a.waktu);

export interface Tanaman { nama: string; catatan: Catatan[] }
/** Nama yang hanya beda huruf besar atau spasi dianggap tanaman yang sama. */
export const kunciNama = (n: string) => n.trim().replace(/\s+/g, ' ').toLocaleLowerCase('id');
export function perTanaman(semua: readonly Catatan[]): Tanaman[] {
  const peta = new Map<string, Tanaman>();
  for (const c of semua) { const k = kunciNama(c.tanaman); const t = peta.get(k); if (t) t.catatan.push(c); else peta.set(k, { nama: c.tanaman, catatan: [c] }); }
  return [...peta.values()];
}
const HARI = 86_400_000; const awalHari = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export function kapan(t: number, kini = Date.now()): string {
  const beda = Math.round((awalHari(kini) - awalHari(t)) / HARI);
  if (beda === 0) return 'Hari ini'; if (beda === 1) return 'Kemarin'; if (beda > 1 && beda < 7) return `${beda} hari lalu`;
  return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: new Date(t).getFullYear() === new Date(kini).getFullYear() ? undefined : 'numeric' });
}
/** Satu kalimat tentang perubahan sejak catatan sebelumnya. Hanya membandingkan tebakan kamera, jadi bukan diagnosis. */
export function perubahan(c: readonly Pick<Catatan, 'kelas' | 'waktu' | 'ragu'>[]): string {
  if (c.length < 2) return 'Foto lagi dua atau tiga hari kemudian, supaya ada pembandingnya.';
  const [baru, lama] = c; if (baru.ragu || lama.ragu) return 'Salah satu fotonya belum bisa dipastikan. Coba foto lebih dekat.';
  if (baru.kelas === lama.kelas) return baru.kelas === 'sehat' ? 'Masih tampak sehat seperti foto sebelumnya.' : 'Tebakannya sama seperti foto sebelumnya. Bandingkan luas bagian yang rusak.';
  return baru.kelas === 'sehat' ? 'Tebakannya membaik sejak foto sebelumnya.' : 'Tebakannya berubah sejak foto sebelumnya. Periksa daunnya langsung.';
}
