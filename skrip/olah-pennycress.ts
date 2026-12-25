// Mengolah matriks suhu FLIR0077.csv menjadi berkas kecil untuk situs.
// Sumber: PlantCV thermal image analysis tutorial, DOI 10.5281/zenodo.10552709, CC BY 4.0.
//
// Hasil:
//   public/data/pennycress.bin   suhu per piksel (uint8, langkah 0,05 °C)
//   public/data/termal.webp      citra termal, skala inferno
//   public/data/gambar.webp      gambar tanaman: bentuk dari data, warna hijau digambar
//   src/data/pennycress.json     ukuran, skala, dan suhu tiap tanaman
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { inferno, posisi, jepit } from '../src/lib/termal.ts';

const akar = new URL('..', import.meta.url);
const W = 640, H = 480;
const POTONG = { x: 176, y: 92, w: 352, h: 248 };
const LANGKAH = 0.05;
export const SKALA = { min: 21, maks: 31 };
const PERBESAR = 4;

// Titik tengah tiap tanaman pada citra asli, dibaca dari kiri ke kanan lalu ke bawah.
const PUSAT: [number, number][] = [
  [219, 139], [283, 132], [350, 130], [417, 131], [474, 126],
  [223, 190], [290, 193], [368, 185], [420, 178], [478, 176],
  [229, 249], [291, 257], [367, 256], [418, 248], [487, 248],
  [229, 301], [293, 306], [359, 303], [423, 302], [490, 303],
];

const suhu = Float64Array.from(
  readFileSync(new URL('data/mentah/pennycress/FLIR0077.csv', akar), 'utf8').trim().split(/[\r\n]+/).flatMap((b) => b.split(',').map(Number)),
);
if (suhu.length !== W * H || suhu.some(Number.isNaN)) throw new Error(`Matriks tidak sesuai: ${suhu.length} nilai`);
const T = (x: number, y: number) => suhu[y * W + x];

/** Ambang Otsu: batas yang paling memisahkan daun (dingin) dari alas (hangat). */
function otsu(nilai: number[]) {
  const min = Math.min(...nilai), maks = Math.max(...nilai), n = 128;
  const hist = new Array(n).fill(0);
  for (const v of nilai) hist[Math.min(n - 1, Math.floor(((v - min) / (maks - min)) * n))]++;
  const total = nilai.length, jumlah = hist.reduce((s, h, i) => s + h * i, 0);
  let w0 = 0, s0 = 0, terbaik = -1, batas = 0;
  for (let i = 0; i < n; i++) {
    w0 += hist[i]; s0 += hist[i] * i;
    if (!w0 || w0 === total) continue;
    const beda = s0 / w0 - (jumlah - s0) / (total - w0);
    const antar = w0 * (total - w0) * beda * beda;
    if (antar > terbaik) { terbaik = antar; batas = i + 1; }
  }
  return min + (batas / n) * (maks - min);
}

// 1. Tiap piksel menjadi milik pusat terdekat, lalu dipisahkan dari alas dengan ambang setempat.
const milik = new Int8Array(W * H).fill(-1);
for (let y = POTONG.y; y < POTONG.y + POTONG.h; y++)
  for (let x = POTONG.x; x < POTONG.x + POTONG.w; x++) {
    let dekat = -1, jarak = 45 ** 2;
    PUSAT.forEach(([cx, cy], i) => { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < jarak) { jarak = d; dekat = i; } });
    milik[y * W + x] = dekat;
  }
const label = new Int8Array(W * H).fill(-1);
const ambang: number[] = [];
PUSAT.forEach((_, i) => {
  const piksel: number[] = [];
  milik.forEach((m, k) => { if (m === i) piksel.push(k); });
  // Otsu memisahkan daun dari alas secara kasar. Tanah lembap di sela daun suhunya di antara
  // keduanya, jadi ambang akhir ditarik mendekati median daun.
  const kasar = otsu(piksel.map((k) => suhu[k]));
  const median = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1];
  const daun = median(piksel.map((k) => suhu[k]).filter((v) => v < kasar));
  const sekitar = median(piksel.map((k) => suhu[k]).filter((v) => v >= kasar));
  const batas = daun + 0.27 * (sekitar - daun);
  ambang.push(batas);
  const calon = new Set(piksel.filter((k) => suhu[k] < batas));
  // Simpan hanya bagian yang tersambung dan cukup besar.
  while (calon.size) {
    const awal = calon.values().next().value as number;
    const kelompok = [awal]; calon.delete(awal);
    for (let q = 0; q < kelompok.length; q++)
      for (const d of [1, -1, W, -W]) if (calon.delete(kelompok[q] + d)) kelompok.push(kelompok[q] + d);
    if (kelompok.length >= 30) for (const k of kelompok) label[k] = i;
  }
});

// 2. Suhu daun dihitung dari piksel dalam; piksel tepi bercampur dengan alas yang hangat.
const dalam = (k: number) => [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1].every((d) => label[k + d] === label[k]);
const rata = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const bulat = (x: number, d = 2) => Number(x.toFixed(d));
const tanaman = PUSAT.map(([cx, cy], i) => {
  const semua: number[] = [], inti: number[] = [];
  label.forEach((l, k) => { if (l === i) { semua.push(suhu[k]); if (dalam(k)) inti.push(suhu[k]); } });
  return {
    nomor: i + 1, x: cx - POTONG.x, y: cy - POTONG.y,
    rata: bulat(rata(inti)), denganTepi: bulat(rata(semua)),
    min: bulat(Math.min(...inti)), maks: bulat(Math.max(...inti)), piksel: inti.length, ambang: bulat(ambang[i]),
  };
});
const alas: number[] = [];
for (let y = POTONG.y; y < POTONG.y + POTONG.h; y++)
  for (let x = POTONG.x; x < POTONG.x + POTONG.w; x++) {
    let bersih = true;
    for (let dy = -3; dy <= 3 && bersih; dy++) for (let dx = -3; dx <= 3; dx++) if (label[(y + dy) * W + x + dx] >= 0) { bersih = false; break; }
    if (bersih) alas.push(T(x, y));
  }
alas.sort((a, b) => a - b);

// 3. Matriks suhu ringkas untuk pembacaan di halaman, ditambah nomor tanaman per piksel.
const potongan: number[] = [], nomor: number[] = [];
for (let y = 0; y < POTONG.h; y++) for (let x = 0; x < POTONG.w; x++) {
  const k = (y + POTONG.y) * W + x + POTONG.x;
  potongan.push(suhu[k]); nomor.push(label[k] + 1);
}
const dasar = Math.floor(Math.min(...potongan) * 10) / 10;
const kode = potongan.map((v) => Math.round((v - dasar) / LANGKAH));
if (Math.max(...kode) > 255) throw new Error('Rentang suhu melebihi uint8');
mkdirSync(new URL('public/data/', akar), { recursive: true });
mkdirSync(new URL('src/data/', akar), { recursive: true });
writeFileSync(new URL('public/data/pennycress.bin', akar), Uint8Array.from([...kode, ...nomor]));

// 4. Citra. Suhu diinterpolasi dulu, baru diwarnai, supaya warnanya tetap sesuai skala.
const LB = POTONG.w * PERBESAR, TB = POTONG.h * PERBESAR;
const kubik = (p: number[], t: number) => p[1] + 0.5 * t * (p[2] - p[0] + t * (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3] + t * (3 * (p[1] - p[2]) + p[3] - p[0])));
function perbesar(ambil: (x: number, y: number) => number) {
  const hasil = new Float32Array(LB * TB);
  for (let j = 0; j < TB; j++) for (let i = 0; i < LB; i++) {
    const sx = (i + 0.5) / PERBESAR - 0.5 + POTONG.x, sy = (j + 0.5) / PERBESAR - 0.5 + POTONG.y;
    const x0 = Math.floor(sx), y0 = Math.floor(sy);
    hasil[j * LB + i] = kubik([-1, 0, 1, 2].map((dy) => kubik([-1, 0, 1, 2].map((dx) => ambil(x0 + dx, y0 + dy)), sx - x0)), sy - y0);
  }
  return hasil;
}
const halus = perbesar(T);
const rgb = Buffer.alloc(LB * TB * 3);
halus.forEach((v, k) => rgb.set(inferno(posisi(v, SKALA.min, SKALA.maks)), k * 3));
await sharp(rgb, { raw: { width: LB, height: TB, channels: 3 } }).webp({ quality: 82 }).toFile(new URL('public/data/termal.webp', akar).pathname.replace(/^\/(\w:)/, '$1'));

// Gambar tanaman: beda suhu setempat di dalam daun menjadi guratan, suhu rata-ratanya dibuang.
const jarakTepi = perbesar((x, y) => {
  const l = label[y * W + x], m = milik[y * W + x];
  if (l >= 0) return jepit(ambang[l] - T(x, y), 0.15, 0.6);
  return m >= 0 && T(x, y) >= ambang[m] ? jepit(ambang[m] - T(x, y), -0.6, -0.15) : -0.6;
});
const setempat = perbesar((x, y) => {
  const l = label[y * W + x]; if (l < 0) return 0;
  let s = 0, n = 0;
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) if (label[(y + dy) * W + x + dx] === l) { s += T(x + dx, y + dy); n++; }
  return T(x, y) - s / n;
});
const rgba = Buffer.alloc(LB * TB * 4);
const TUA = [38, 74, 40], MUDA = [104, 146, 78];
jarakTepi.forEach((d, k) => {
  const t = jepit(0.55 - setempat[k] * 0.55, 0, 1);
  rgba.set([0, 1, 2].map((c) => Math.round(TUA[c] + (MUDA[c] - TUA[c]) * t)), k * 4);
  rgba[k * 4 + 3] = Math.round(jepit(d / 0.3 + 0.5, 0, 1) * 255);
});
await sharp(rgba, { raw: { width: LB, height: TB, channels: 4 } }).webp({ quality: 84, alphaQuality: 90 }).toFile(new URL('public/data/gambar.webp', akar).pathname.replace(/^\/(\w:)/, '$1'));

writeFileSync(new URL('src/data/pennycress.json', akar), JSON.stringify({
  potong: POTONG, dasar, langkah: LANGKAH, skala: SKALA,
  alas: { median: bulat(alas[alas.length >> 1]), min: bulat(alas[0]), maks: bulat(alas.at(-1)!) },
  tanaman,
}, null, 1) + '\n');
console.table(tanaman);
console.log({ dasar, alasMedian: alas[alas.length >> 1], n: alas.length });
