/** Rumus dan pewarnaan termal. Dipakai oleh skrip pengolah data, halaman, dan uji. */

export type RGB = [number, number, number];

// Pendekatan polinomial untuk peta warna inferno (seragam secara persepsi).
const INFERNO: RGB[] = [
  [0.0002189403691192265, 0.001651004631001012, -0.01948089843709184],
  [0.1065134194856116, 0.5639564367884091, 3.932712388889277],
  [11.60249308247187, -3.972853965665698, -15.9423941062914],
  [-41.70399613139459, 17.43639888205313, 44.35414519872813],
  [77.162935699427, -33.40235894210092, -81.80730925738993],
  [-71.31942824499214, 32.62606426397723, 73.20951985803202],
  [25.13112622477341, -12.24266895238567, -23.07032500287172],
];

export const jepit = (x: number, min: number, maks: number) => Math.min(maks, Math.max(min, x));

/** Warna inferno untuk t antara 0 dan 1, sebagai RGB 0–255. */
export function inferno(t: number): RGB {
  const x = jepit(t, 0, 1);
  return [0, 1, 2].map((k) => {
    let nilai = 0;
    for (let i = INFERNO.length - 1; i >= 0; i--) nilai = nilai * x + INFERNO[i][k];
    return Math.round(jepit(nilai, 0, 1) * 255);
  }) as RGB;
}

/** Posisi suhu di dalam rentang skala warna, dijepit ke 0–1. */
export const posisi = (suhu: number, min: number, maks: number) => jepit((suhu - min) / (maks - min), 0, 1);

export const warnaSuhu = (suhu: number, min: number, maks: number) => `rgb(${inferno(posisi(suhu, min, maks)).join(' ')})`;

/**
 * Crop Water Stress Index: 0 saat daun sedingin acuan basah, 1 saat sepanas acuan kering.
 * Mengembalikan null jika acuan kering tidak lebih panas daripada acuan basah.
 */
export function cwsi(suhuDaun: number, acuanBasah: number, acuanKering: number): number | null {
  if (!(acuanKering > acuanBasah)) return null;
  return (suhuDaun - acuanBasah) / (acuanKering - acuanBasah);
}

const format1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const format2 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const derajat = (suhu: number) => `${format1.format(suhu)} °C`;
export const angka1 = (x: number) => format1.format(x);
export const angka2 = (x: number) => format2.format(x);
