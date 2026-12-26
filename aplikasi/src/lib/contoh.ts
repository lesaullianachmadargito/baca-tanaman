import { ambil, MULAI } from '../../../src/lib/rekaman';
import type { ComponentProps } from 'astro/types';
import type Grafik from '../../../src/components/Grafik.astro';
import { potong, type Rentang, type Titik } from '../../../src/lib/grafik';

/** Rekaman yang dipakai untuk Rasakan sinyal, di pelajaran dan di Lab. */
export interface Contoh { nama: string; judul: string; titik: Titik[]; x: Rentang; y: Rentang; langkahX: number; langkahY: number; waktu: 'detik' | 'menit'; warna: ComponentProps<typeof Grafik>['seri'][number]['warna']; uraian: string; penanda: string }
export const CONTOH: Record<'aksi' | 'variasi' | 'sistem', Contoh> = {
  aksi: { nama: 'Potensial aksi', judul: 'Daun jagung, ujungnya diberi es', titik: ambil('jagung-es', 'V'), x: [-40, 150], y: [-160, -50], langkahX: 50, langkahY: 50, waktu: 'detik', warna: 'aksi', uraian: 'Tegangan di dalam sel floem jagung diam di sekitar minus 141 milivolt, melonjak ke sekitar minus 65 milivolt pada detik ke-22, lalu kembali.', penanda: 'es' },
  variasi: { nama: 'Potensial variasi', judul: 'Putri malu, daunnya dipotong', titik: potong(ambil('mimosa-potong', 'E1', MULAI['mimosa-potong']), [-4, 64]), x: [-4, 64], y: [-120, 10], langkahX: 20, langkahY: 50, waktu: 'detik', warna: 'variasi', uraian: 'Sekitar 28 detik setelah daun dipotong muncul satu lonjakan pendek, disusul gelombang kedua yang jauh lebih lama.', penanda: 'dipotong' },
  sistem: { nama: 'Potensial sistem', judul: 'Gandum, satu bagian daunnya dihangatkan', titik: ambil('gandum-panas', 'dU', MULAI['gandum-panas']), x: [-7, 30], y: [0, 20], langkahX: 10, langkahY: 5, waktu: 'menit', warna: 'sistem', uraian: 'Perubahan tegangan naik perlahan dari sekitar 3 milivolt menjadi sekitar 15 milivolt dalam belasan menit setelah pemanasan.', penanda: 'dihangatkan' },
};
