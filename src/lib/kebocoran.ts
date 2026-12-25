/** Simulasi kebocoran data: potongan rekaman dari tanaman yang sama masuk ke data latih dan data uji. */
export interface Jendela { x: number; y: number; tanaman: number; kering: boolean }
export interface Atur { stres: number; ciri: number; benih?: number; tanaman?: number; jendela?: number }

function pengacak(benih: number) {
  let s = (benih * 2654435761 + 12345) >>> 0;
  const seragam = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => Math.sqrt(-2 * Math.log(1 - seragam())) * Math.cos(2 * Math.PI * seragam());
}

/** Setiap tanaman punya ciri bawaan sendiri. Kekeringan menggeser separuh tanaman ke satu arah. */
export function buatData({ stres, ciri, benih = 1, tanaman = 8, jendela = 12 }: Atur): Jendela[] {
  const n = pengacak(benih); const hasil: Jendela[] = [];
  for (let p = 0; p < tanaman; p++) {
    const kering = p % 2 === 1; const px = n() * ciri + (kering ? stres : -stres) / 2; const py = n() * ciri;
    for (let j = 0; j < jendela; j++) hasil.push({ x: px + n() * 0.35, y: py + n() * 0.35, tanaman: p, kering });
  }
  return hasil;
}

/** Tebakan dari tiga tetangga terdekat. */
export function tebak(latih: Jendela[], u: Jendela): boolean {
  const dekat = [Infinity, Infinity, Infinity]; const label = [false, false, false];
  for (const l of latih) {
    const d = (l.x - u.x) ** 2 + (l.y - u.y) ** 2;
    for (let i = 0; i < 3; i++) if (d < dekat[i]) { dekat.splice(i, 0, d); dekat.pop(); label.splice(i, 0, l.kering); label.pop(); break; }
  }
  return label.filter(Boolean).length >= 2;
}

export type CaraUji = 'acak' | 'tanaman';
/** Indeks data uji. `acak` mengambil seperempat jendela, `tanaman` menyisihkan sepasang tanaman utuh. */
export const dataUji = (d: Jendela[], cara: CaraUji, putaran = 0) => d.map((_, i) => i).filter((i) => (cara === 'acak' ? (i * 7 + putaran) % 4 === 0 : d[i].tanaman >> 1 === putaran % 4));

export function nilaiUji(d: Jendela[], cara: CaraUji): number {
  let benar = 0; let n = 0;
  for (let k = 0; k < 4; k++) { const uji = new Set(dataUji(d, cara, k)); const latih = d.filter((_, i) => !uji.has(i)); for (const i of uji) { n++; if (tebak(latih, d[i]) === d[i].kering) benar++; } }
  return benar / n;
}

/** Rata-rata dari banyak percobaan tiruan supaya angkanya tidak bergantung pada kebetulan. */
export const rataUji = (a: Atur, cara: CaraUji, ulang = 60) => Array.from({ length: ulang }, (_, i) => nilaiUji(buatData({ ...a, benih: i + 1 }), cara)).reduce((x, y) => x + y, 0) / ulang;
