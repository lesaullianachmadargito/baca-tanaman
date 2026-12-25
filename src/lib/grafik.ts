export type Titik = [number, number];
export type Rentang = [number, number];
export type Warna = 'aksi' | 'variasi' | 'sistem' | 'cahaya' | 'tinta';

export interface Seri {
  id: string;
  nama: string;
  warna: Warna;
  titik: Titik[];
}

/** Ubah deret waktu menjadi atribut `d` pada bidang 1000 × 1000. */
export function jalur(titik: readonly Titik[], x: Rentang, y: Rentang): string {
  let d = '';
  for (let i = 0; i < titik.length; i++) {
    const px = ((titik[i][0] - x[0]) / (x[1] - x[0])) * 1000;
    const py = (1 - (titik[i][1] - y[0]) / (y[1] - y[0])) * 1000;
    d += `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
  }
  return d;
}

/** Nilai pada waktu t dengan interpolasi lurus; di luar rentang memakai titik ujung. */
export function nilai(titik: readonly Titik[], t: number): number {
  if (t <= titik[0][0]) return titik[0][1];
  let a = 0;
  let b = titik.length - 1;
  if (t >= titik[b][0]) return titik[b][1];
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (titik[m][0] <= t) a = m;
    else b = m;
  }
  const [t0, v0] = titik[a];
  const [t1, v1] = titik[b];
  return t1 === t0 ? v1 : v0 + ((t - t0) / (t1 - t0)) * (v1 - v0);
}

/** Ambil bagian deret di dalam rentang waktu, lengkap dengan titik di kedua tepinya. */
export function potong(titik: readonly Titik[], x: Rentang): Titik[] {
  const dalam = titik.filter(([t]) => t > x[0] && t < x[1]);
  return [[x[0], nilai(titik, x[0])], ...dalam, [x[1], nilai(titik, x[1])]];
}

export const geser = (titik: readonly Titik[], dt: number): Titik[] => titik.map(([t, v]) => [t - dt, v]);

export function tanda(r: Rentang, langkah: number): number[] {
  const hasil: number[] = [];
  for (let k = Math.ceil(r[0] / langkah - 1e-9); k * langkah <= r[1] + 1e-9; k++) hasil.push(+(k * langkah).toFixed(6));
  return hasil;
}

const pemformat = new Map<number, Intl.NumberFormat>();
/** Angka gaya Indonesia dengan tanda minus yang benar. */
export function angka(n: number, desimal = 0): string {
  let f = pemformat.get(desimal);
  if (!f) {
    f = new Intl.NumberFormat('id-ID', { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
    pemformat.set(desimal, f);
  }
  const s = f.format(Math.abs(n));
  return n < 0 && /[1-9]/.test(s) ? `−${s}` : s;
}

/** Jarak garis bantu yang mudah dibaca (1, 2, atau 5 kali pangkat sepuluh). */
export function langkahRapi(lebar: number, jumlah = 5): number {
  const kasar = lebar / jumlah;
  const p = 10 ** Math.floor(Math.log10(kasar));
  const k = kasar / p;
  return (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * p;
}
