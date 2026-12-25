import type { Titik } from './grafik';

/**
 * Model kabel potensial aksi dari Cuin, Dreyer, dan Michard 2018 (doi:10.3390/ijms19040926, Lampiran A).
 * Tegangan dalam mV, waktu dalam detik. Model ini kualitatif: tegangan istirahatnya −70 mV
 * dan ion Ca²⁺ tidak dihitung tersendiri.
 */
export interface OpsiKabel {
  /** Kekuatan rangsang di ujung kabel, mV per detik. */
  rangsang: number;
  /** Lama rangsang, detik. */
  lama?: number;
  /** Kekuatan saluran kalium, per detik. Batas terbit 31,7. */
  kalium?: number;
  durasi?: number;
  ruas?: number;
  /** Titik pengukuran sepanjang kabel. */
  ukur?: number[];
}

const DT = 0.01;
const SAMBUNG = 0.02;
const E_POMPA = -70;
const E_KALIUM = -70;
const E_ANION = 40;
const G_POMPA = 1;
const G_ANION = 120;

export function kabelAksi({ rangsang, lama = 1, kalium = 20, durasi = 40, ruas = 40, ukur = [1, 22] }: OpsiKabel): Titik[][] {
  const v = new Float64Array(ruas).fill(-70);
  const lalu = new Float64Array(ruas);
  const n = new Float64Array(ruas);
  const m = new Float64Array(ruas);
  const h = new Float64Array(ruas);
  const laju = (x: number) => [
    Math.exp(x / 25 - 3), Math.exp((-0.6 * x) / 25 - 2),
    Math.exp(x / 25 - 1), Math.exp((-1.4 * x) / 25 + 1.4),
    Math.exp((0.2 * x) / 25 - 3), Math.exp((-3 * x) / 25 - 6),
  ];
  const [a0, b0, a1, b1, tidur0, pulih0] = laju(-70);
  n.fill(a0 / (a0 + b0));
  m.fill(a1 / (a1 + b1));
  h.fill(pulih0 / (pulih0 + tidur0));
  const hasil: Titik[][] = ukur.map(() => []);
  const langkah = Math.round(durasi / DT);
  // Gerbang dan tegangan diperbarui secara eksponensial; cara Euler biasa tidak stabil pada langkah 10 ms.
  const menuju = (kini: number, naik: number, turun: number) => {
    const akhir = naik / (naik + turun);
    return akhir + (kini - akhir) * Math.exp(-(naik + turun) * DT);
  };
  for (let k = 0; k < langkah; k++) {
    if (k % 10 === 0) ukur.forEach((p, i) => hasil[i].push([k * DT, v[p]]));
    lalu.set(v);
    for (let j = 0; j < ruas; j++) {
      const x = lalu[j];
      const [bukaK, tutupK, bukaA, tutupA, tidur, pulih] = laju(x);
      n[j] = menuju(n[j], bukaK, tutupK);
      m[j] = menuju(m[j], bukaA, tutupA);
      h[j] = menuju(h[j], pulih, tidur);
      const gA = G_ANION * m[j] * h[j];
      const gK = kalium * n[j];
      const g = G_POMPA + gA + gK;
      const kiri = lalu[j ? j - 1 : 0];
      const kanan = lalu[j < ruas - 1 ? j + 1 : j];
      const arus = (j === 0 && k * DT < lama ? rangsang : 0) + (SAMBUNG / DT) * (kiri + kanan - 2 * x);
      const akhir = (G_POMPA * E_POMPA + gA * E_ANION + gK * E_KALIUM + arus) / g;
      v[j] = akhir + (x - akhir) * Math.exp(-g * DT);
    }
  }
  return hasil;
}

/** Potensial Nernst dalam mV pada 20 °C. */
export const nernst = (luar: number, dalam: number, valensi = 1) => ((8.314462 * 293.15) / (96485.332 * valensi)) * Math.log(luar / dalam) * 1000;

/** Bagian tegangan yang sampai ke alat ukur, dari hambatan elektroda dan hambatan masuk alat (ohm). */
export const bagianTerbaca = (elektroda: number, alat: number) => alat / (alat + elektroda);

/**
 * Waktu tiba potensial variasi menurut model tekanan xilem Sukhova dkk. 2021 (doi:10.3390/plants10020372).
 * Jarak dalam mm, hasil dalam detik; tak hingga bila sinyal tidak sampai.
 */
export function tibaVariasi(jarak: number, { panjang = 275, ambang = 0.58, tekanan = 50 } = {}): number {
  const sisa = 1 - ambang / (1 - jarak / panjang);
  return sisa <= 0 ? Infinity : tekanan * (1 - Math.sqrt(sisa));
}

/** Saringan lolos-tinggi orde satu, seperti kopling AC pada penguat. Waktu dalam detik, titik berjarak sama. */
export function lolosTinggi(titik: readonly Titik[], hertz: number): Titik[] {
  if (!hertz || titik.length < 2) return titik.map(([t, v]) => [t, v]);
  const rc = 1 / (2 * Math.PI * hertz);
  const a = rc / (rc + titik[1][0] - titik[0][0]);
  let y = 0;
  return titik.map(([t, v], i) => {
    if (i) y = a * (y + v - titik[i - 1][1]);
    return [t, y];
  });
}
