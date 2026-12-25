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
