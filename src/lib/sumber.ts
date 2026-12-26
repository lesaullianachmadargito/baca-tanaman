import pustaka from '../data/pustaka.json';

export const REPO = 'https://github.com/lesaullianachmadargito/baca-tanaman';
export const APK = `${REPO}/releases/latest/download/baca-tanaman.apk`;
export interface Pustaka { singkat: string; penulis: string; tahun: number; judul: string; wadah: string; url: string }
export type KunciSumber = keyof typeof pustaka;
export const SUMBER = pustaka as Record<KunciSumber, Pustaka>;
export const tautan = (jalur: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${jalur}`;
