import { registerPlugin, Capacitor } from '@capacitor/core';
import { baca } from './simpan';
import { pola, polaPutus, type Pola } from './getar';

interface Perangkat {
  kemampuan(): Promise<{ getar: boolean; kuat: boolean }>;
  getar(p: Pola): Promise<void>;
  henti(): Promise<void>;
  latar(o: { atas: string; bawah: string }): Promise<void>;
  pembaca(): Promise<{ nyala: boolean }>;
}
const alat = registerPlugin<Perangkat>('Perangkat');
export const diHP = Capacitor.isNativePlatform();

let mampu: Promise<{ getar: boolean; kuat: boolean }> | null = null;
/** Di peramban, dipakai saat pengembangan, getaran memakai Vibration API yang hanya bisa nyala dan mati. */
export const kemampuan = () => (mampu ??= diHP ? alat.kemampuan().catch(() => ({ getar: false, kuat: false })) : Promise.resolve({ getar: 'vibrate' in navigator, kuat: false }));
export const getarNyala = () => baca('getaran', true);

async function mainkan(p: Pola) {
  if (diHP) { await alat.getar(p).catch(() => {}); return; }
  // Vibration API selalu mulai dari nyala, jadi pola yang mulai dari diam diberi nyala 0 di depannya
  try { navigator.vibrate?.(p.kuat[0] ? p.waktu : [0, ...p.waktu]); } catch {}
}
/** Getarkan sinyal: deret simpangan 0 sampai 1. */
export async function rasakan(s: readonly number[]) {
  if (!getarNyala()) return;
  const m = await kemampuan(); if (m.getar) await mainkan(m.kuat ? pola(s) : polaPutus(s));
}
export const hentikan = () => { if (diHP) alat.henti().catch(() => {}); else navigator.vibrate?.(0); };

const KETUK = { halus: [[14], [90]], benar: [[18, 70, 34], [130, 0, 220]], salah: [[60], [70]], rana: [[10, 40, 16], [120, 0, 200]], tumbuh: [[20, 60, 26, 50, 40, 40, 90], [60, 0, 110, 0, 170, 0, 235]] } as const;
/** Ketukan pendek untuk menjawab tindakan pengguna. */
export async function ketuk(jenis: keyof typeof KETUK) {
  if (!getarNyala()) return;
  const m = await kemampuan(); if (!m.getar) return; const [waktu, kuat] = KETUK[jenis];
  await mainkan({ waktu: [...waktu], kuat: [...kuat] });
}
/** Warna di balik bilah status dan bilah navigasi. Ikon bilahnya ikut menjadi terang atau gelap. */
export const latarBilah = (atas: string, bawah = atas) => { if (diHP) alat.latar({ atas, bawah }).catch(() => {}); };
/** TalkBack atau layanan aksesibilitas lain sedang menyala. */
export const pembacaNyala = () => (diHP ? alat.pembaca().then((h) => h.nyala, () => false) : Promise.resolve(false));
