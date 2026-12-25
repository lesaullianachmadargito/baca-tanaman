/**
 * Membaca bentuk daun dari satu foto, tanpa model AI.
 * Daun dicari dari titik yang disentuh, lalu jarak dihitung lewat jaringan daun, bukan garis lurus.
 */
export interface Gambar { data: Uint8ClampedArray; lebar: number; tinggi: number }
/** 0 bukan daun, 1 jaringan hidup, 2 jaringan yang tampak mati. */
export type Peta = Uint8Array;

/** RGB ke Lab (D65), cukup teliti untuk membandingkan warna. */
export function keLab(r: number, g: number, b: number): [number, number, number] {
  const l = (c: number) => (c /= 255) > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92;
  const [R, G, B] = [l(r), l(g), l(b)];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047); const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B); const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** Rona yang mungkin milik daun: hijau, kuning, sampai cokelat bercak. */
const hijau = (L: number, a: number, b: number) => a < -4 && b > 2 && L > 8;
/** Daun gelap mengilap. Hanya dipakai bila titik yang disentuh juga gelap, supaya bayangan di latar tidak ikut. */
const gelap = (L: number, a: number, b: number) => a < -2.5 && b > 0.5 && L > 2.5 && L <= 14;
const menguning = (L: number, a: number, b: number) => a < 8 && b > 22 && L > 35;
const mati = (L: number, a: number, b: number) => a >= -1 && b > 3 && L < 66 && L > 4 && !(a < 6 && b > 34);

/**
 * Tandai daun yang memuat titik (x, y). Mengembalikan null bila titik itu tidak tampak seperti daun.
 * Bercak hanya dianggap bagian daun bila dikelilingi jaringan daun.
 */
export function tandaiDaun(g: Gambar, x: number, y: number): Peta | null {
  const { lebar: w, tinggi: h, data } = g; const n = w * h; const L = new Float32Array(n); const A = new Float32Array(n); const B = new Float32Array(n);
  for (let i = 0; i < n; i++) [L[i], A[i], B[i]] = keLab(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const sentuh = Math.min(h - 1, Math.max(0, Math.round(y))) * w + Math.min(w - 1, Math.max(0, Math.round(x))); const bolehGelap = L[sentuh] < 35;
  const jenis = new Uint8Array(n); for (let i = 0; i < n; i++) jenis[i] = hijau(L[i], A[i], B[i]) || menguning(L[i], A[i], B[i]) ? 1 : bolehGelap && gelap(L[i], A[i], B[i]) ? 1 : mati(L[i], A[i], B[i]) ? 2 : 0;
  const mulai = terdekat(jenis, w, h, x, y, Math.round(Math.min(w, h) * 0.06)); if (mulai < 0) return null;
  // Tumbuh dari titik sentuh, berhenti di tepi yang warnanya berubah tajam
  const daun = new Uint8Array(n); const antre = new Int32Array(n); let a = 0; let b = 0; antre[b++] = mulai; daun[mulai] = 1; const L0 = L[mulai]; const A0 = A[mulai]; const B0 = B[mulai];
  while (a < b) {
    const i = antre[a++]; const ix = i % w;
    for (const j of [ix > 0 ? i - 1 : -1, ix < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n || daun[j] || jenis[j] !== 1) continue;
      const beda = Math.abs(L[i] - L[j]) * 0.7 + Math.abs(A[i] - A[j]) + Math.abs(B[i] - B[j]) * 0.7; if (beda > 17 || Math.abs(L[j] - L0) > 46 || Math.abs(A[j] - A0) + Math.abs(B[j] - B0) > 42) continue;
      daun[j] = 1; antre[b++] = j;
    }
  }
  if (b < n * 0.012) return null;
  const tutup = morfologi(morfologi(daun, w, h, 2, true), w, h, 2, false);
  // Lubang di dalam daun: yang cokelat jadi jaringan mati, sisanya kembali jadi daun
  const luar = new Uint8Array(n); a = b = 0; const masuk = (i: number) => { if (!luar[i] && !tutup[i]) { luar[i] = 1; antre[b++] = i; } };
  for (let i = 0; i < w; i++) { masuk(i); masuk(n - 1 - i); } for (let j = 0; j < h; j++) { masuk(j * w); masuk(j * w + w - 1); }
  while (a < b) { const i = antre[a++]; const ix = i % w; if (ix > 0) masuk(i - 1); if (ix < w - 1) masuk(i + 1); if (i >= w) masuk(i - w); if (i < n - w) masuk(i + w); }
  const peta = new Uint8Array(n); for (let i = 0; i < n; i++) if (!luar[i]) peta[i] = jenis[i] === 2 && !(daun[i] && jenis[i] === 1) ? 2 : 1;
  return peta;
}

function terdekat(jenis: Uint8Array, w: number, h: number, x: number, y: number, jari: number): number {
  for (let r = 0; r <= jari; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const px = Math.round(x) + dx; const py = Math.round(y) + dy; if (px >= 0 && py >= 0 && px < w && py < h && jenis[py * w + px] === 1) return py * w + px; }
  return -1;
}

function morfologi(m: Uint8Array, w: number, h: number, r: number, tumbuh: boolean): Uint8Array {
  let a = m; for (let k = 0; k < r; k++) { const b = new Uint8Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; const t = [a[i], x ? a[i - 1] : a[i], x < w - 1 ? a[i + 1] : a[i], y ? a[i - w] : a[i], y < h - 1 ? a[i + w] : a[i]]; b[i] = tumbuh ? +t.some(Boolean) : +t.every(Boolean); } a = b; } return a;
}

/** Benar bila daunnya menyentuh hampir separuh tepi foto. Biasanya berarti latar yang hijau ikut terbaca. */
export function latarIkut(p: Peta, w: number, h: number): boolean { let n = 0; for (let i = 0; i < w; i++) n += +!!p[i] + +!!p[(h - 1) * w + i]; for (let j = 0; j < h; j++) n += +!!p[j * w] + +!!p[j * w + w - 1]; return n > (w + h) * 0.9; }

/** Bagian daun yang tampak mati, 0 sampai 1. */
export const bagianMati = (p: Peta) => { let d = 0; let m = 0; for (const v of p) { if (v) d++; if (v === 2) m++; } return d ? m / d : 0; };

/**
 * Jarak terpendek lewat jaringan daun dari satu titik, dalam piksel. Tak hingga berarti tidak terjangkau.
 * `lewatMati` benar untuk sinyal luka, yang menumpang aliran di pembuluh kayu.
 */
export function jarakDaun(p: Peta, w: number, h: number, mulai: number, lewatMati: boolean): Float32Array {
  const d = new Float32Array(p.length).fill(Infinity); const boleh = (i: number) => p[i] === 1 || (lewatMati && p[i] === 2); if (!boleh(mulai) && !p[mulai]) return d;
  // Tumpukan biner sederhana
  const isi: number[] = [mulai]; d[mulai] = 0; const naik = (k: number) => { while (k) { const q = (k - 1) >> 1; if (d[isi[q]] <= d[isi[k]]) break; [isi[q], isi[k]] = [isi[k], isi[q]]; k = q; } };
  const ambil = () => { const a = isi[0]; const z = isi.pop()!; if (isi.length) { isi[0] = z; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= isi.length) break; if (c + 1 < isi.length && d[isi[c + 1]] < d[isi[c]]) c++; if (d[isi[c]] >= d[isi[k]]) break; [isi[c], isi[k]] = [isi[k], isi[c]]; k = c; } } return a; };
  const beres = new Uint8Array(p.length); const T = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2], [2, 1, 2.236], [2, -1, 2.236], [-2, 1, 2.236], [-2, -1, 2.236], [1, 2, 2.236], [1, -2, 2.236], [-1, 2, 2.236], [-1, -2, 2.236]];
  while (isi.length) { const i = ambil(); if (beres[i]) continue; beres[i] = 1; const x = i % w; const y = (i / w) | 0; for (const [dx, dy, c] of T) { const nx = x + dx; const ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (beres[j] || !boleh(j)) continue; const baru = d[i] + c; if (baru < d[j]) { d[j] = baru; isi.push(j); naik(isi.length - 1); } } }
  return d;
}

/** Titik daun yang paling jauh dari sentuhan, untuk menaruh elektroda. */
export function terjauh(d: Float32Array): number { let t = -1; let m = 0; for (let i = 0; i < d.length; i++) if (d[i] !== Infinity && d[i] > m) { m = d[i]; t = i; } return t; }
