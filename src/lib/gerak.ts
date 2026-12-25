/** Menaksir kapan sebuah titik di video bergerak, dari perubahan kecerahan di sekitarnya. */
export interface Wilayah { x: number; y: number; r: number }

/** Rata-rata beda kecerahan antara dua bingkai RGBA di dalam lingkaran. */
export function beda(a: Uint8ClampedArray, b: Uint8ClampedArray, lebar: number, tinggi: number, w: Wilayah): number {
  let jumlah = 0; let n = 0;
  for (let y = Math.max(0, Math.floor(w.y - w.r)); y < Math.min(tinggi, w.y + w.r); y++)
    for (let x = Math.max(0, Math.floor(w.x - w.r)); x < Math.min(lebar, w.x + w.r); x++) {
      if ((x - w.x) ** 2 + (y - w.y) ** 2 > w.r * w.r) continue;
      const i = (y * lebar + x) * 4;
      jumlah += Math.abs(a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11 - (b[i] * 0.3 + b[i + 1] * 0.59 + b[i + 2] * 0.11)); n++;
    }
  return n ? jumlah / n : 0;
}

/**
 * Saat gerak: waktu ketika separuh gerakan di atas derau sudah terjadi.
 * Mengembalikan null bila tidak ada gerakan yang jelas menonjol.
 */
export function saatGerak(t: number[], m: number[]): number | null {
  if (t.length < 6) return null;
  const urut = [...m].sort((a, b) => a - b);
  const tengah = urut[urut.length >> 1];
  const puncak = urut[urut.length - 1];
  if (puncak < tengah * 3 + 0.8) return null;
  const batas = tengah + (puncak - tengah) * 0.2;
  const k = m.indexOf(puncak);
  let a = k; let b = k;
  while (a > 0 && m[a - 1] > batas) a--;
  while (b < m.length - 1 && m[b + 1] > batas) b++;
  const total = m.slice(a, b + 1).reduce((x, y) => x + y, 0);
  let jumlah = 0;
  for (let i = a; i <= b; i++) { jumlah += m[i]; if (jumlah >= total / 2) return t[i]; }
  return t[k];
}

/** Perubahan di latar: nilai tengah dari kisi 5 × 4 titik di seluruh gambar. Naik bila kamera goyang atau cahaya berubah. */
export function latar(a: Uint8ClampedArray, b: Uint8ClampedArray, lebar: number, tinggi: number): number {
  const v: number[] = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) v.push(beda(a, b, lebar, tinggi, { x: ((i + 0.5) / 5) * lebar, y: ((j + 0.5) / 4) * tinggi, r: lebar * 0.02 }));
  return v.sort((x, y) => x - y)[10];
}

/** Gerak di satu titik tanpa perubahan latar. Bingkai yang berubah seluruhnya dianggap tidak bergerak. */
export const bersihkan = (gerak: number, diLatar: number) => (diLatar > 6 ? 0 : Math.max(0, gerak - diLatar));
