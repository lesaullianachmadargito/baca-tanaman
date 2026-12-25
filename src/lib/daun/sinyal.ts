import { tibaVariasi } from '../simulasi.ts';

/** Rangsang yang bisa dicoba di foto daun. Es memicu potensial aksi, luka memicu potensial variasi. */
export type Rangsang = 'es' | 'luka';

/** Potensial aksi pada daun jagung yang diberi air es: 3 cm per detik (Fromm dkk. 2013, doi:10.3389/fpls.2013.00239). */
export const LAJU_AKSI = 30;
/** Kisaran kecepatan yang dilaporkan antarspesies, mm per detik. Sama dengan tabel di halaman Jenis sinyal. */
export const KISARAN = { es: [1, 100], luka: [0.2, 20] } as const;

/** Perkiraan waktu tiba di jarak tertentu (mm), dalam detik. Tak hingga berarti tidak sampai. */
export const tiba = (r: Rangsang, mm: number) => (mm === Infinity ? Infinity : r === 'es' ? mm / LAJU_AKSI : tibaVariasi(mm));

/** Tercepat dan terlambat menurut kisaran kecepatan di atas, dalam detik. */
export const kisaranTiba = (r: Rangsang, mm: number): [number, number] => [mm / KISARAN[r][1], mm / KISARAN[r][0]];

/** Bentuk tegangan permukaan setelah sinyal tiba, 0 sampai 1. Bentuknya skema, bukan taksiran milivolt. */
export function bentuk(r: Rangsang, sejak: number): number {
  if (sejak <= 0) return 0;
  const [naik, pulih] = r === 'es' ? [1.6, 5.5] : [6, 70];
  return Math.min(1, sejak / naik) * Math.exp(-Math.max(0, sejak - naik) / pulih);
}

/** Waktu dalam kata-kata: 0,4 detik, 12 detik, 1,5 menit. */
export function lamanya(s: number): string {
  const a = (v: number, d: number) => v.toLocaleString('id-ID', { maximumFractionDigits: d });
  return s < 9.5 ? `${a(s, 1)} detik` : s < 90 ? `${a(s, 0)} detik` : `${a(s / 60, 1)} menit`;
}
