import grafik from '../data/rekaman/grafik.json';
import dionaea from '../data/rekaman/dionaea.json';
import { geser, type Titik } from './grafik';

type Grafik = typeof grafik;
/** Rekaman hasil baca grafik, digeser supaya rangsang jatuh pada detik (atau menit) ke-0. */
export const ambil = <N extends keyof Grafik>(nama: N, seri: keyof Grafik[N], mulai = 0): Titik[] => geser(grafik[nama][seri] as unknown as Titik[], mulai);

/** Saat rangsang diberikan pada tiap rekaman, dalam satuan waktu rekaman itu. */
export const MULAI = { 'mimosa-es': 7.5, 'mimosa-api': 0.5, 'mimosa-es14': 8.5, 'mimosa-potong': 6.5, 'gandum-panas-cahaya': 6, 'gandum-kering7': 7.7, 'gandum-kering14': 8.6, 'gandum-cahaya': 7.4, 'gandum-panas': 7.3 } as const;

export type SentuhanFlytrap = keyof typeof dionaea;
export interface RekamanFlytrap { t: number[]; mV: number[]; rad: number[]; tutup: number | null; aksi: number }
export const flytrap = dionaea as unknown as Record<SentuhanFlytrap, RekamanFlytrap>;
export const titikFlytrap = (nama: SentuhanFlytrap, besaran: 'mV' | 'rad' = 'mV'): Titik[] => flytrap[nama].t.map((t, i) => [t, flytrap[nama][besaran][i]]);
