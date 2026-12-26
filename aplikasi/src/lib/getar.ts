import { nilai, type Titik } from '../../../src/lib/grafik.ts';

/**
 * Mengubah rekaman tegangan menjadi pola getar HP.
 * Kuat getar mengikuti jauhnya tegangan dari garis tenang, jadi bentuk sinyalnya bisa dibedakan tanpa melihat layar.
 */
export interface Pola { waktu: number[]; kuat: number[] }

/** Lama satu penggal getar. Motor getar HP tidak sempat mengikuti perubahan yang lebih rapat dari ini. */
export const PENGGAL = 40;
/** Motor getar biasanya tidak bergerak di bawah kuat ini, jadi sinyal terlemah yang masih berarti dimulai dari sini. */
const TERLEMAH = 28;
/** Simpangan di bawah bagian ini dianggap derau dan tidak digetarkan. */
const DERAU = 0.06;

/** Simpangan 0 sampai 1 di sepanjang rekaman, dihitung dari nilai tenang `dasar`. */
export function simpangan(titik: readonly Titik[], x: [number, number], jumlah: number, dasar: number, puncak?: number): number[] {
  const mentah = Array.from({ length: jumlah }, (_, i) => Math.abs(nilai(titik, x[0] + ((x[1] - x[0]) * (i + 0.5)) / jumlah) - dasar));
  const atas = puncak ?? Math.max(...mentah);
  return mentah.map((v) => (atas > 0 ? Math.min(1, v / atas) : 0));
}

export const keKuat = (s: number) => (s < DERAU ? 0 : Math.round(TERLEMAH + (255 - TERLEMAH) * Math.min(1, (s - DERAU) / (1 - DERAU)) ** 1.35));

/** Pola untuk HP yang bisa mengatur kuat getarnya. Penggal berurutan yang sama kuat digabung. */
export function pola(s: readonly number[], penggal = PENGGAL): Pola {
  const waktu: number[] = []; const kuat: number[] = [];
  for (const v of s) {
    const k = keKuat(v);
    if (kuat.length && kuat[kuat.length - 1] === k) waktu[waktu.length - 1] += penggal;
    else { waktu.push(penggal); kuat.push(k); }
  }
  return { waktu, kuat };
}

/** Pola untuk HP yang hanya bisa nyala dan mati: makin kuat sinyalnya, makin lama nyala di tiap penggal. */
export function polaPutus(s: readonly number[], penggal = PENGGAL): Pola {
  const waktu: number[] = []; const kuat: number[] = []; const tiap = penggal * 2;
  const tambah = (lama: number, k: number) => { if (lama <= 0) return; if (kuat.length && kuat[kuat.length - 1] === k) waktu[waktu.length - 1] += lama; else { waktu.push(lama); kuat.push(k); } };
  for (let i = 0; i < s.length; i += 2) {
    const isi = s.slice(i, i + 2); const rata = isi.reduce((a, b) => a + b, 0) / isi.length; const lama = penggal * isi.length;
    // Di bawah 12 ms motor belum sempat berputar
    const nyala = rata < DERAU ? 0 : Math.min(lama, Math.max(12, Math.round((lama / tiap) * tiap * rata)));
    tambah(nyala, 255); tambah(lama - nyala, 0);
  }
  return { waktu, kuat };
}
