/** Putri malu yang digambar dengan kode. Bentuk dan geraknya skema; warna tangkai mengikuti tegangan rekaman. */

type P = { x: number; y: number };
const LEBAR = 680;
const TINGGI = 716;
const rad = (d: number) => (d * Math.PI) / 180;
const campur = (a: number, b: number, t: number) => a + (b - a) * t;
const halus = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Bilangan acak tetap supaya gambar selalu sama. */
function acak(benih: number) {
  let s = benih;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const bezier = (a: P, b: P, c: P, d: P, t: number): P => {
  const u = 1 - t;
  return {
    x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
    y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
  };
};

const BATANG: [P, P, P, P] = [{ x: 476, y: 668 }, { x: 452, y: 470 }, { x: 512, y: 290 }, { x: 474, y: 66 }];
const diBatang = (s: number) => bezier(...BATANG, s);

interface Daun {
  s: number;
  tangkai: number;
  sudut: number;
  turun: number;
  sirip: number;
  pasang: number;
  helai: number;
  redup: number;
}

/** Daun pertama adalah daun yang dirangsang. */
const DAUN: Daun[] = [
  { s: 0.4, tangkai: 190, sudut: 198, turun: -58, sirip: 156, pasang: 19, helai: 25, redup: 0 },
  { s: 0.57, tangkai: 86, sudut: -30, turun: 62, sirip: 96, pasang: 14, helai: 17, redup: 0.12 },
  { s: 0.74, tangkai: 104, sudut: 212, turun: -60, sirip: 100, pasang: 14, helai: 17, redup: 0.1 },
  { s: 0.9, tangkai: 52, sudut: -52, turun: 58, sirip: 72, pasang: 11, helai: 13, redup: 0.05 },
  { s: 0.17, tangkai: 74, sudut: -20, turun: 52, sirip: 92, pasang: 13, helai: 16, redup: 0.22 },
];
const BUKAAN = [-46, -15, 16, 47];

export interface Keadaan {
  /** 0 terbuka, 1 terkulai, untuk tiap daun. */
  kulai: number[];
  /** Perubahan tegangan relatif 0–1 di E1, E2, dan E3. */
  tegangan: [number, number, number];
  warna: string;
  rangsang: { jenis: 'es' | 'api'; kemajuan: number } | null;
}

export const DIAM: Keadaan = { kulai: [0, 0, 0, 0, 0], tegangan: [0, 0, 0], warna: '#1d4e9e', rangsang: null };
export const JUMLAH_DAUN = DAUN.length;

export class PutriMalu {
  private ctx: CanvasRenderingContext2D;
  private helai: Path2D;
  private separuh: Path2D;
  private skala = 1;
  private geserX = 0;
  private corak: number[] = [];
  elektroda: P[] = [];

  constructor(private kanvas: HTMLCanvasElement) {
    this.ctx = kanvas.getContext('2d')!;
    // Helai daun sepanjang 1 satuan, sedikit tidak simetris seperti aslinya.
    this.helai = new Path2D('M0 0C.12 -.2 .5 -.27 .86 -.2C.98 -.16 1.03 -.04 1 .03C.95 .16 .6 .2 .34 .18C.16 .16 .05 .1 0 0Z');
    this.separuh = new Path2D('M0 0C.12 -.2 .5 -.27 .86 -.2C.98 -.16 1.03 -.04 1 .03C.7 .0 .3 -.01 0 0Z');
    const a = acak(7);
    this.corak = Array.from({ length: 900 }, () => a());
    this.ukur();
  }

  ukur() {
    const r = this.kanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.kanvas.width = Math.round(r.width * dpr);
    this.kanvas.height = Math.round(r.height * dpr);
    const k = Math.min(r.width / LEBAR, r.height / TINGGI);
    this.skala = k * dpr;
    this.geserX = (this.kanvas.width - LEBAR * this.skala) / 2;
  }

  /** Posisi elektroda dalam piksel CSS, dipakai untuk menyambung kabel. */
  posisi(i: number): P {
    const dpr = this.kanvas.width / this.kanvas.getBoundingClientRect().width;
    const e = this.elektroda[i];
    return { x: (e.x * this.skala + this.geserX) / dpr, y: (e.y * this.skala) / dpr };
  }

  gambar(k: Keadaan) {
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.kanvas.width, this.kanvas.height);
    this.dasar();
    this.bunga(0.655, -58, 62, 27, 11);
    this.daun(4, k);
    this.daun(1, k);
    this.batang(k);
    this.bunga(0.5, -8, 78, 33, 23);
    this.daun(2, k);
    this.daun(3, k);
    this.daun(0, k);
  }

  private dasar(x = 0, y = 0, putar = 0, kx = 1, ky = kx) {
    const s = this.skala;
    const co = Math.cos(putar);
    const si = Math.sin(putar);
    this.ctx.setTransform(s * co * kx, s * si * kx, -s * si * ky, s * co * ky, x * s + this.geserX, y * s);
  }

  private batang(k: Keadaan) {
    const c = this.ctx;
    this.dasar();
    c.lineCap = 'round';
    const kurva = () => {
      c.beginPath();
      c.moveTo(BATANG[0].x + 7, 726); c.lineTo(BATANG[0].x, BATANG[0].y);
      c.bezierCurveTo(BATANG[1].x, BATANG[1].y, BATANG[2].x, BATANG[2].y, BATANG[3].x, BATANG[3].y);
    };
    kurva(); c.strokeStyle = '#5f3a35'; c.lineWidth = 11; c.stroke();
    c.save(); c.translate(-2, 0); kurva(); c.strokeStyle = '#8d5a4c'; c.lineWidth = 5; c.stroke(); c.restore();
    // Warna tegangan di batang, hanya di sekitar E3 dan menyebar ke atas.
    const v = k.tegangan[2];
    if (v > 0.02) {
      c.strokeStyle = k.warna; c.lineWidth = 9; c.globalAlpha = Math.min(1, v * 1.15);
      c.beginPath();
      const atas = campur(0.42, 0.97, Math.min(1, v * 1.4));
      for (let s = 0.08; s <= atas; s += 0.02) { const p = diBatang(s); s === 0.08 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); }
      c.stroke(); c.globalAlpha = 1;
    }
    // Duri
    c.fillStyle = '#5f3a35';
    for (let i = 0; i < 13; i++) {
      const s = 0.06 + i * 0.068; const p = diBatang(s); const sisi = i % 2 ? 1 : -1;
      c.beginPath(); c.moveTo(p.x + sisi * 4, p.y - 4); c.lineTo(p.x + sisi * 14, p.y - 3 + (i % 3)); c.lineTo(p.x + sisi * 4, p.y + 3); c.fill();
    }
    this.elektroda[2] = diBatang(0.27);
    this.cincin(this.elektroda[2], 0.1);
  }

  private cincin(p: P, putar: number) {
    const c = this.ctx;
    this.dasar(p.x, p.y, putar);
    c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2);
    c.fillStyle = '#fff'; c.fill();
    c.lineWidth = 4; c.strokeStyle = '#12352a'; c.stroke();
    this.dasar();
  }

  private daun(i: number, k: Keadaan) {
    const d = DAUN[i];
    const c = this.ctx;
    const f = k.kulai[i];
    const pangkal = diBatang(d.s);
    const kiri = d.sudut > 90;
    const arah = rad(d.sudut + d.turun * halus(f));
    const lengkung = (kiri ? 1 : -1) * 0.1 * d.tangkai;
    const ujung = { x: pangkal.x + Math.cos(arah) * d.tangkai, y: pangkal.y + Math.sin(arah) * d.tangkai };
    const tengah = {
      x: pangkal.x + Math.cos(arah) * d.tangkai * 0.5 + Math.sin(arah) * lengkung,
      y: pangkal.y + Math.sin(arah) * d.tangkai * 0.5 - Math.cos(arah) * lengkung,
    };
    const diTangkai = (t: number): P => {
      const u = 1 - t;
      return { x: u * u * pangkal.x + 2 * u * t * tengah.x + t * t * ujung.x, y: u * u * pangkal.y + 2 * u * t * tengah.y + t * t * ujung.y };
    };

    // Sirip belakang dulu, lalu depan
    const besar = d.sirip / 150;
    for (const j of [0, 3, 1, 2]) {
      const rapat = campur(1, 0.42, halus(f));
      const as = arah + rad(BUKAAN[j] * rapat) + (kiri ? 0.03 : -0.03);
      this.sirip(ujung, as, d, i * 4 + j, f, BUKAAN[j] < 0 ? -1 : 1);
    }

    this.dasar();
    c.lineCap = 'round';
    const garis = (lebar: number, warna: string, dari = 0, ke = 1) => {
      c.beginPath();
      for (let n = 0; n <= 24; n++) { const p = diTangkai(campur(dari, ke, n / 24)); n ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
      c.lineWidth = lebar; c.strokeStyle = warna; c.stroke();
    };
    const tebal = 3.4 + 3 * besar;
    garis(tebal + 1.5, '#6b3f3b'); garis(tebal * 0.55, '#a9685c');
    // Pulvinus: bantalan penggerak di pangkal tangkai
    const pu = diTangkai(0.035);
    this.dasar(pu.x, pu.y, arah);
    c.beginPath(); c.ellipse(0, 0, 9 + 4 * besar, 5.5 + 3 * besar, 0, 0, Math.PI * 2); c.fillStyle = '#7c4a41'; c.fill();
    this.dasar();

    if (i === 0) {
      const [v1, v2] = k.tegangan;
      // Tegangan di antara elektroda dicampur menurut jarak.
      for (let n = 0; n < 30; n++) {
        const t = 0.9 - (n / 30) * 0.88;
        const v = t > 0.62 ? v1 : t < 0.24 ? v2 : campur(v2, v1, (t - 0.24) / 0.38);
        if (v < 0.02) continue;
        const a = diTangkai(t);
        const b = diTangkai(t - 0.034);
        c.globalAlpha = Math.min(1, v * 1.1);
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
        c.lineWidth = tebal + 1.5; c.strokeStyle = k.warna; c.stroke();
      }
      c.globalAlpha = 1;
      this.elektroda[0] = diTangkai(0.6);
      this.elektroda[1] = diTangkai(0.24);
      this.cincin(this.elektroda[0], arah);
      this.cincin(this.elektroda[1], arah);
      if (k.rangsang) this.rangsang(diTangkai(0.85), k.rangsang);
    }
  }

  private sirip(pangkal: P, arah: number, d: Daun, nomor: number, f: number, sisi: number) {
    const c = this.ctx;
    const L = d.sirip;
    const lentur = sisi * 0.16;
    const titik = (t: number): P & { a: number } => {
      const a = arah + lentur * t;
      const x = pangkal.x + Math.cos(arah + lentur * t * 0.5) * L * t;
      const y = pangkal.y + Math.sin(arah + lentur * t * 0.5) * L * t;
      return { x, y, a };
    };
    // Helai
    for (let n = d.pasang; n >= 1; n--) {
      const t = 0.07 + (n / d.pasang) * 0.93;
      const p = titik(t);
      const tutup = halus(f * 1.7 - (n / d.pasang) * 0.7);
      const panjang = d.helai * (0.62 + 0.42 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.78)));
      for (const s of [-1, 1]) {
        const r = this.corak[(nomor * 47 + n * 2 + (s > 0 ? 1 : 0)) % 900];
        const buka = rad(campur(74 - t * 14 + r * 6, 13 + r * 5, tutup));
        const lebar = campur(1, 0.62, tutup);
        this.dasar(p.x, p.y, p.a + s * buka, panjang, panjang * lebar * -s);
        const terang = campur(33 + r * 8, 46 + r * 6, tutup) + d.redup * 42;
        const jenuh = campur(46, 30, tutup) - d.redup * 55;
        const rona = campur(128 - r * 14, 118, tutup);
        c.fillStyle = `hsl(${rona} ${jenuh}% ${terang}%)`;
        c.fill(this.helai);
        c.fillStyle = `hsl(${rona - 10} ${jenuh + 4}% ${terang + 9}%)`;
        c.fill(this.separuh);
      }
    }
    // Tulang sirip
    this.dasar();
    c.beginPath();
    for (let n = 0; n <= 12; n++) { const p = titik(n / 12); n ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
    c.lineWidth = 1.4 + 1.2 * (L / 150); c.strokeStyle = '#9c5f55'; c.lineCap = 'round'; c.stroke();
  }

  private bunga(s: number, sudut: number, tangkai: number, r: number, benih: number) {
    const c = this.ctx;
    const a = acak(benih);
    const p = diBatang(s);
    const q = { x: p.x + Math.cos(rad(sudut)) * tangkai, y: p.y + Math.sin(rad(sudut)) * tangkai };
    this.dasar();
    c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 + 9, q.x, q.y);
    c.lineWidth = 3; c.strokeStyle = '#7d5a4a'; c.stroke();
    const n = Math.round(r * 5.4);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + a() * 0.2;
      const l = r * (0.66 + a() * 0.38);
      const x = q.x + Math.cos(t) * l;
      const y = q.y + Math.sin(t) * l;
      c.beginPath(); c.moveTo(q.x + Math.cos(t) * r * 0.18, q.y + Math.sin(t) * r * 0.18); c.lineTo(x, y);
      c.lineWidth = 1.15; c.strokeStyle = `hsl(${322 + a() * 12} 62% ${58 + a() * 14}%)`; c.stroke();
      c.beginPath(); c.arc(x, y, 1.3, 0, Math.PI * 2); c.fillStyle = '#a81d5f'; c.fill();
    }
    c.beginPath(); c.arc(q.x, q.y, r * 0.3, 0, Math.PI * 2); c.fillStyle = '#c94a86'; c.fill();
  }

  private rangsang(p: P, r: { jenis: 'es' | 'api'; kemajuan: number }) {
    const c = this.ctx;
    const t = r.kemajuan;
    if (t < 0 || t > 1) return;
    if (r.jenis === 'es') {
      const jatuh = Math.min(1, t / 0.45);
      const y = p.y - 92 * (1 - jatuh * jatuh) - 9;
      const pecah = t > 0.45 ? (t - 0.45) / 0.55 : 0;
      this.dasar(p.x, y);
      c.globalAlpha = 1 - pecah;
      if (!pecah) {
        c.beginPath(); c.moveTo(0, -20); c.bezierCurveTo(4, -9, 10, -3, 10, 5); c.arc(0, 5, 10, 0, Math.PI); c.bezierCurveTo(-10, -3, -4, -9, 0, -20);
        c.fillStyle = '#2f6fc4'; c.fill();
        c.beginPath(); c.ellipse(-3.5, 6, 2.2, 4, 0.4, 0, Math.PI * 2); c.fillStyle = '#d9ebff'; c.fill();
      } else {
        c.fillStyle = '#2f6fc4';
        for (const [dx, dy] of [[-1, -0.5], [-0.5, -1], [0.4, -1], [1, -0.6]]) { c.beginPath(); c.arc(dx * 26 * pecah, dy * 22 * pecah + 26 * pecah * pecah, 3.4, 0, Math.PI * 2); c.fill(); }
      }
    } else {
      const besar = Math.min(1, t / 0.2) * Math.min(1, (1 - t) / 0.25);
      const goyang = Math.sin(t * 46) * 2.4;
      this.dasar(p.x, p.y + 34, 0, besar);
      c.beginPath(); c.moveTo(goyang, -40); c.bezierCurveTo(6, -24, 15, -16, 13, -2); c.bezierCurveTo(12, 11, -12, 11, -13, -2); c.bezierCurveTo(-14, -14, -5, -22, goyang, -40);
      c.fillStyle = '#e2530f'; c.fill();
      c.beginPath(); c.moveTo(goyang * 0.5, -20); c.bezierCurveTo(4, -11, 7, -7, 6, 0); c.bezierCurveTo(5, 7, -6, 7, -6, 0); c.bezierCurveTo(-7, -7, -3, -11, goyang * 0.5, -20);
      c.fillStyle = '#ffc94d'; c.fill();
    }
    c.globalAlpha = 1;
    this.dasar();
  }
}
