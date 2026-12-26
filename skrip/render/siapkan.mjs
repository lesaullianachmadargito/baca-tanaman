// Memotong tepi kosong, memudarkan bayangan di tepi, mengecilkan, lalu menulis public/gambar/render/*.webp dan src/data/gambar.json.
// node skrip/render/siapkan.mjs <map PNG> [lebar terbesar]
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
const [dari, lebar = 1000] = process.argv.slice(2); const ke = 'public/gambar/render'; fs.mkdirSync(ke, { recursive: true });
const catatan = 'src/data/gambar.json'; const daftar = fs.existsSync(catatan) ? JSON.parse(fs.readFileSync(catatan, 'utf8')) : {};
for (const f of fs.readdirSync(dari).filter((x) => x.endsWith('.png'))) {
  const { data, info } = await sharp(path.join(dari, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const { width: w, height: h } = info; let [x0, y0, x1, y1] = [w, h, 0, 0];
  // Bayangan tersimpan sebagai hitam tembus. Haluskan deraunya sendiri, tanpa menyentuh bendanya.
  const n = w * h; const bayang = new Uint8Array(n); const A = new Float32Array(n); const B = new Float32Array(n);
  for (let i = 0; i < n; i++) if (Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < 10) { bayang[i] = 1; A[i] = data[i * 4 + 3]; B[i] = 1; }
  const kabur = (S, r) => { for (const [m, k, lm, lk] of [[1, w, w, h], [w, 1, h, w]]) for (let q = 0; q < lk; q++) { const o = q * k; const T = new Float64Array(lm + 1); for (let i = 0; i < lm; i++) T[i + 1] = T[i] + S[o + i * m]; for (let i = 0; i < lm; i++) { const p = Math.max(0, i - r); const t = Math.min(lm, i + r + 1); S[o + i * m] = (T[t] - T[p]) / (t - p); } } };
  for (let k = 0; k < 2; k++) { kabur(A, 4); kabur(B, 4); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = y * w + x; const i = j * 4;
    if (bayang[j]) { const t = Math.min(1, Math.min(x / w, 1 - x / w, y / h, 1 - y / h) / 0.16); data[i] = 11; data[i + 1] = 59; data[i + 2] = 52; data[i + 3] = Math.max(0, (A[j] / Math.max(B[j], 1e-3)) * 0.68 * t * t * (3 - 2 * t) - 9); }
    if (data[i + 3] > (bayang[j] ? 1 : 6)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  const nama = f.replace('.png', ''); if (nama.startsWith('engsel')) [x0, y0, x1, y1] = [0, 0, w - 1, h - 1]; // dua keadaan, satu bingkai
  const hasil = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).resize({ width: +lebar, withoutEnlargement: true }).webp({ quality: 84, alphaQuality: 88, effort: 5 }).toFile(`${ke}/${nama}.webp`);
  daftar[nama] = [hasil.width, hasil.height]; console.log(nama, hasil.width, hasil.height, Math.round(hasil.size / 1024) + ' KB');
}
fs.writeFileSync(catatan, JSON.stringify(Object.fromEntries(Object.entries(daftar).sort()), null, 1) + '\n');
