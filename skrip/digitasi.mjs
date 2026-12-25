// Mengubah grafik pada makalah berlisensi CC BY menjadi angka.
// Setiap panel punya kalibrasi sumbu sendiri; warna garis dipakai untuk memisahkan kanal.
import sharp from "sharp";
import fs from "node:fs";

const mentah = "data/mentah/listrik/";
const biru = ([r, g, b]) => b - r > 45 && b > 120 && b - g > 15;
const merah = ([r, g, b]) => r - g > 60 && r - b > 55;
const hijau = ([r, g, b]) => g - b > 45 && g - r > 12 && g > 120;
const gelap = ([r, g, b]) => r + g + b < 330;
const nila = ([r, g, b]) => b > 85 && b - r > 45 && b - g > 45 && r < 110;
const jingga = ([r, g, b]) => r > 150 && r - g > 42 && r - b > 55 && g < 168 && g - b < 58;
const kuning = ([r, g, b]) => r > 190 && g > 135 && r - g < 80 && g - b > 45;
const ungu = ([r, g, b]) => r - g > 30 && b - g > 35 && b > 95 && r < 185;
const birul = ([r, g, b]) => b - r > 70 && b > 130 && g > 75;

/** @type {Record<string, any>} */
const panel = {
  "mimosa-es": { file: "mimosa-gambar2.png", kotak: [1152, 40, 2080, 600], x: [1148.5, 0, 2051, 30], y: [33.5, 20, 602.5, -160], seri: { E1: biru, E2: merah, E3: hijau } },
  "mimosa-api": { file: "mimosa-gambar2.png", kotak: [1152, 775, 2080, 1335], x: [1148.5, 0, 2051, 25], y: [769.5, 20, 1337.5, -160], seri: { E1: biru, E2: merah, E3: hijau } },
  "mimosa-es14": { file: "mimosa-gambar3.png", kotak: [1138, 40, 2080, 610], x: [1134, 0, 2051, 40], y: [34.5, 20, 612.5, -120], seri: { E1: biru, E2: merah, E3: hijau } },
  "mimosa-potong": { file: "mimosa-gambar3.png", kotak: [1138, 765, 2080, 1335], x: [1134, 0, 2051, 80], y: [760.5, 20, 1337.5, -120], seri: { E1: biru, E2: merah, E3: hijau } },
  // Sumbu waktu makalah cahaya tidak persis lurus, jadi waktu dipaskan ke pergantian lampu tiap 10 menit.
  "buncis-cahaya": { file: "buncis-gambar3.jpg", kotak: [40, 262, 295, 455], xs: [[38.5, 0], [105.5, 10], [165, 20], [231.5, 30], [296.5, 40]], y: [266.3, -20, 471.3, -70], seri: { 3: birul, 21: jingga, 58: kuning, 134: ungu }, tutup: [240, 262, 300, 330] },
  "gandum-panas-cahaya": { file: "gandum-gambar14.jpg", kotak: [83, 200, 276, 306], x: [81.5, 0, 273.5, 40], y: [68, 30, 310, 0], seri: { dU: nila } },
  "gandum-kering7": { file: "gandum-gambar14.jpg", kotak: [370, 140, 563, 306], x: [368.5, 0, 560.5, 40], y: [68, 30, 310, 0], seri: { dU: nila } },
  "gandum-kering14": { file: "gandum-gambar14.jpg", kotak: [657, 240, 850, 308], x: [655.5, 0, 847.5, 40], y: [68, 30, 310, 0], seri: { dU: nila } },
  "gandum-cahaya": { file: "gandum-gambar14.jpg", kotak: [205, 600, 398, 688], x: [203, 0, 395, 40], y: [449.5, 30, 691.5, 0], seri: { dU: nila } },
  "gandum-panas": { file: "gandum-gambar14.jpg", kotak: [536, 540, 729, 688], x: [534.5, 0, 726.5, 40], y: [449.5, 30, 691.5, 0], seri: { dU: nila } },
  // Lonjakan jagung terlalu sempit untuk dilacak otomatis, jadi titik awalnya dibaca tangan dari pembesaran gambar.
  // Jagung memakai batang skala: 120 detik = 104 px, 50 mV = 128 px. Garis dasar -141 mV dan -157 mV.
  "jagung-es": { file: "jagung-gambar1.jpg", kotak: [231, 185, 330, 215], awal: [[165, 201], [199, 202], [214, 202], [216, 110], [217.5, 40], [219, 7], [221, 26], [222.5, 80], [224.5, 150], [226, 213], [227.5, 213], [229.5, 199]], x: [200, 0, 304, 120], y: [201, -141, 73, -91], seri: { V: gelap } },
  "jagung-potong": { file: "jagung-gambar1.jpg", kotak: [152, 376, 626, 462], tutup: [248, 0, 262, 467], x: [251, 0, 355, 120], y: [383, -157, 255, -107], seri: { V: gelap } },
};

const cache = new Map();
async function muat(file) {
  if (!cache.has(file)) {
    const { data, info } = await sharp(mentah + file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    cache.set(file, { data, W: info.width, H: info.height });
  }
  return cache.get(file);
}

/**
 * Lacak satu garis. Per kolom diambil gugus piksel yang paling dekat dengan posisi sebelumnya.
 * Titik tengah gugus dipakai, kecuali di puncak dan lembah: di sana ujung gugus yang dipakai,
 * supaya puncak yang sempit tidak terpotong.
 */
export function lacak({ data, W }, [x0, y0, x1, y1], cocok, tutup) {
  const kolom = [];
  let akhir = null;
  for (let x = x0; x <= x1; x++) {
    const gugus = [];
    let mulai = -1;
    for (let y = y0; y <= y1 + 1; y++) {
      const i = (y * W + x) * 3;
      const ya = y <= y1 && !(tutup && x >= tutup[0] && y >= tutup[1] && x <= tutup[2] && y <= tutup[3]) && cocok([data[i], data[i + 1], data[i + 2]]);
      if (ya && mulai < 0) mulai = y;
      if (!ya && mulai >= 0) { gugus.push([mulai, y - 1]); mulai = -1; }
    }
    if (!gugus.length) continue;
    const jarak = ([p, q]) => (akhir == null ? 0 : akhir < p ? p - akhir : akhir > q ? akhir - q : 0);
    gugus.sort((p, q) => jarak(p) - jarak(q) || q[1] - q[0] - (p[1] - p[0]));
    const [p, q] = gugus[0];
    akhir = (p + q) / 2;
    kolom.push([x, p, q]);
  }
  const tebal = kolom.map(([, p, q]) => q - p + 1).sort((p, q) => p - q)[kolom.length >> 1];
  return kolom.map(([x, p, q], i) => {
    if (q - p + 1 > tebal * 1.6) {
      const dekat = kolom.slice(Math.max(0, i - 6), i + 7);
      if (dekat.every((k) => k[2] <= q)) return [x, q - tebal / 2];
      if (dekat.every((k) => k[1] >= p)) return [x, p + tebal / 2];
    }
    return [x, (p + q) / 2];
  });
}

/** Sederhanakan garis (Douglas-Peucker) dengan toleransi piksel. */
export function sederhana(p, tol) {
  if (p.length < 3) return p;
  const simpan = new Uint8Array(p.length); simpan[0] = simpan[p.length - 1] = 1;
  const tumpuk = [[0, p.length - 1]];
  while (tumpuk.length) {
    const [i, j] = tumpuk.pop(); const [ax, ay] = p[i], [bx, by] = p[j];
    let maks = 0, k = -1; const L = Math.hypot(bx - ax, by - ay) || 1;
    for (let m = i + 1; m < j; m++) { const d = Math.abs((by - ay) * p[m][0] - (bx - ax) * p[m][1] + bx * ay - by * ax) / L; if (d > maks) { maks = d; k = m; } }
    if (maks > tol) { simpan[k] = 1; tumpuk.push([i, k], [k, j]); }
  }
  return p.filter((_, i) => simpan[i]);
}

const hasil = {};
for (const [nama, k] of Object.entries(panel)) {
  const img = await muat(k.file);
  const [py0, vy0, py1, vy1] = k.y;
  const simpul = k.xs ?? [[k.x[0], k.x[1]], [k.x[2], k.x[3]]];
  const waktu = (x) => {
    let j = 1; while (j < simpul.length - 1 && x > simpul[j][0]) j++;
    const [a, va] = simpul[j - 1], [b, vb] = simpul[j];
    return va + ((x - a) / (b - a)) * (vb - va);
  };
  const tol = k.file.endsWith(".png") ? 0.8 : 0.35;
  hasil[nama] = {};
  for (const [s, cocok] of Object.entries(k.seri)) {
    const t = sederhana([...(k.awal ?? []), ...lacak(img, k.kotak, cocok, k.tutup)], tol);
    hasil[nama][s] = t.map(([x, y]) => [
      +waktu(x).toFixed(3),
      +(vy0 + ((y - py0) / (py1 - py0)) * (vy1 - vy0)).toFixed(1),
    ]);
  }
}
fs.writeFileSync("src/data/rekaman/grafik.json", JSON.stringify(hasil));
for (const [n, s] of Object.entries(hasil)) console.log(n, Object.entries(s).map(([k, v]) => `${k}: ${v.length} titik, min ${Math.min(...v.map((p) => p[1]))} mV, t ${v[0][0]}–${v.at(-1)[0]}`).join(" | "));
