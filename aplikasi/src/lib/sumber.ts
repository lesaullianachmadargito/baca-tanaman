import pustaka from '../../../src/data/pustaka.json';

export const REPO = 'https://github.com/lesaullianachmadargito/baca-tanaman';
export interface Pustaka { singkat: string; penulis: string; tahun: number; judul: string; wadah: string; url: string }
export type KunciSumber = keyof typeof pustaka;
export const SUMBER = pustaka as Record<KunciSumber, Pustaka>;

/** Halaman situs dan layar aplikasi yang isinya sama. Kuncinya jalur yang ditulis komponen situs. */
const LAYAR: Record<string, string> = {
  '': 'index', 'pustaka/': 'sumber', 'kamera/': 'kamera', 'kamera/#model': 'ketepatan', 'lab/': 'lab', 'lab/#kecepatan': 'lab/gerak', 'lab/#triase': 'lab/gangguan', 'lab/#baca': 'lab/rekaman', 'kuis/': 'lab/tebak',
  'dasar/': 'belajar/listrik', 'jenis/': 'belajar/jenis', 'jenis/#lama': 'belajar/jenis#lama', 'jenis/#lokal': 'belajar/jenis#lokal', 'jenis/#ambang': 'belajar/berjalan#ambang', 'jenis/#rintangan': 'belajar/berjalan#rintangan', 'jenis/#balapan': 'belajar/berjalan#balapan',
  'kasus/': 'belajar/menghitung', 'kasus/#putri-malu': 'belajar/kenalan', 'kasus/#indonesia': 'belajar/manfaat#sekitar', 'mengukur/': 'belajar/mengukur', 'pemanfaatan/': 'belajar/manfaat',
};
export function tautan(jalur: string): string {
  if (/^(gambar|model|ikon|font)/.test(jalur)) return `/${jalur}`;
  const [halaman, jangkar] = jalur.split('#'); const pas = LAYAR[jalur]; const ke = pas ?? LAYAR[halaman];
  if (ke === undefined) throw new Error(`Belum ada layar aplikasi untuk ${jalur}`);
  const [layar, bagian] = ke.split('#'); const b = bagian ?? (pas === undefined ? jangkar : undefined);
  return `/${layar}.html${b ? `#${b}` : ''}`;
}
