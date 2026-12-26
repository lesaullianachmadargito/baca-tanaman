/** Kemajuan belajar dan pilihan pengguna. Semuanya hanya disimpan di HP. */
export interface Simpanan {
  mulai: boolean;
  tingkat: 'santai' | 'ahli';
  getaran: boolean;
  selesai: string[];
  langkah: Record<string, number>;
  kamera: boolean;
}
export function baca<K extends keyof Simpanan>(k: K, awal: Simpanan[K]): Simpanan[K] {
  try {
    const v = localStorage.getItem(k); if (v === null) return awal;
    // `tingkat` dipakai bersama komponen situs, yang menyimpannya sebagai teks biasa
    return (k === 'tingkat' ? v : JSON.parse(v)) as Simpanan[K];
  } catch { return awal; }
}
export function tulis<K extends keyof Simpanan>(k: K, v: Simpanan[K]) {
  try { localStorage.setItem(k, k === 'tingkat' ? String(v) : JSON.stringify(v)); } catch {}
}
export const tandaiSelesai = (slug: string) => { const s = baca('selesai', []); const baru = !s.includes(slug); if (baru) tulis('selesai', [...s, slug]); return baru; };
export const tulisLangkah = (slug: string, i: number) => tulis('langkah', { ...baca('langkah', {}), [slug]: i });
export function hapusSemua() { try { localStorage.clear(); } catch {} }
