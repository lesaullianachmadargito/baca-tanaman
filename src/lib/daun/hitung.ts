/** Hitungan di sekitar jaringan saraf. Murni, supaya bisa diuji tanpa peramban. */
export const SISI = 224;
const RATA = [0.485, 0.456, 0.406];
const SEBAR = [0.229, 0.224, 0.225];

/** RGBA 224×224 menjadi masukan jaringan: tiga lapis warna yang dinormalkan. */
export function masukan(rgba: ArrayLike<number>): Float32Array {
  const n = SISI * SISI; const x = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (rgba[i * 4 + c] / 255 - RATA[c]) / SEBAR[c];
  return x;
}

export interface Kepala { bobot: Float32Array; kelas: number; ciri: number }

/** Berkas kepala: bobot tiap kelas berurutan, lalu bias tiap kelas. */
export const bacaKepala = (isi: ArrayBuffer, kelas: number): Kepala => { const bobot = new Float32Array(isi); return { bobot, kelas, ciri: bobot.length / kelas - 1 }; };

/**
 * Peluang tiap kelas dan peta pengaruhnya.
 * Karena kepalanya linear di atas rata-rata peta ciri, skor kelas sama persis dengan rata-rata petanya ditambah bias.
 */
export function kepala(peta: Float32Array, k: Kepala, sisi = Math.sqrt(peta.length / k.ciri)): { peluang: Float32Array; pengaruh: Float32Array[] } {
  const luas = sisi * sisi; const skor = new Float32Array(k.kelas); const pengaruh: Float32Array[] = [];
  for (let q = 0; q < k.kelas; q++) {
    const p = new Float32Array(luas);
    for (let c = 0; c < k.ciri; c++) { const w = k.bobot[q * k.ciri + c]; for (let i = 0; i < luas; i++) p[i] += w * peta[c * luas + i]; }
    let j = 0; for (const v of p) j += v; skor[q] = j / luas + k.bobot[k.kelas * k.ciri + q]; pengaruh.push(p);
  }
  const m = Math.max(...skor); let j = 0; const peluang = skor.map((s) => Math.exp(s - m)); for (const v of peluang) j += v; return { peluang: peluang.map((v) => v / j), pengaruh };
}

/** Foto dinilai dari enam potongan: utuh, cerminnya, dan empat sudut yang diperbesar. [x, y, sisi, cermin], sebagai bagian dari foto. */
export const PANDANG = [[0, 0, 1, false], [0, 0, 1, true], [0, 0, 0.7, false], [0.3, 0, 0.7, true], [0, 0.3, 0.7, true], [0.3, 0.3, 0.7, false]] as const;
/** Sisi peta pengaruh gabungan. */
export const HALUS = 20;

type Hasil = { peluang: ArrayLike<number>; pengaruh: ArrayLike<number>[] };

/** Rata-ratakan skor semua potongan, lalu susun peta pengaruhnya di tempat yang benar pada foto utuh. */
export function gabung(hasil: readonly Hasil[], pandang: readonly (readonly [number, number, number, boolean])[] = PANDANG): { peluang: Float32Array; pengaruh: Float32Array[] } {
  const kelas = hasil[0].peluang.length; const skor = new Float32Array(kelas);
  for (const h of hasil) for (let q = 0; q < kelas; q++) skor[q] += Math.log(Math.max(1e-9, h.peluang[q])) / hasil.length;
  const m = Math.max(...skor); let j = 0; const peluang = skor.map((s) => Math.exp(s - m)); for (const v of peluang) j += v;
  const pengaruh = Array.from({ length: kelas }, (_, q) => {
    const p = new Float32Array(HALUS * HALUS); const n = new Uint8Array(HALUS * HALUS);
    hasil.forEach((h, v) => {
      const [x0, y0, luas, cermin] = pandang[v]; const peta = h.pengaruh[q]; const s = Math.sqrt(peta.length);
      for (let y = 0; y < HALUS; y++) for (let x = 0; x < HALUS; x++) {
        const u = ((x + 0.5) / HALUS - x0) / luas; const w = ((y + 0.5) / HALUS - y0) / luas; if (u < 0 || u >= 1 || w < 0 || w >= 1) continue;
        const kx = Math.floor(u * s); p[y * HALUS + x] += peta[Math.floor(w * s) * s + (cermin ? s - 1 - kx : kx)]; n[y * HALUS + x]++;
      }
    });
    return p.map((v, i) => v / Math.max(1, n[i]));
  });
  return { peluang: peluang.map((v) => v / j), pengaruh };
}
