import * as T from 'three';
import { W, acak, bahanSinyal, campur, halus, ranting, vinil, type Sinar } from './bahan';

/** Putri malu 3D. Bentuk dan geraknya skema; urutan geraknya mengikuti jalan sinyal. */
interface Letak { s: number; putar: number; tangkai: number; naik: number; sirip: number; pasang: number; helai: number }
const LETAK: Letak[] = [
  { s: 0.3, putar: 3.45, tangkai: 1.0, naik: 0.34, sirip: 1.22, pasang: 15, helai: 0.19 },
  { s: 0.44, putar: 5.95, tangkai: 1.0, naik: 0.4, sirip: 1.14, pasang: 14, helai: 0.18 },
  { s: 0.6, putar: 2.7, tangkai: 0.85, naik: 0.6, sirip: 1.0, pasang: 13, helai: 0.165 },
  { s: 0.74, putar: 0.45, tangkai: 0.85, naik: 0.62, sirip: 0.96, pasang: 13, helai: 0.16 },
  { s: 0.88, putar: 4.3, tangkai: 0.5, naik: 0.5, sirip: 0.82, pasang: 11, helai: 0.135 },
  { s: 0.98, putar: 1.5, tangkai: 0.42, naik: 0.95, sirip: 0.72, pasang: 10, helai: 0.12 },
];
const KIPAS = [-1.02, -0.35, 0.35, 1.02];
const TERBUKA = 1.36;

interface Sirip { grup: T.Group; sudut: number; helai: T.InstancedMesh; sinar: Sinar; panjang: number; pasang: number; ukur: number; tiba: number; mundur: boolean; lipat: number }
interface Daun { poros: T.Group; letak: Letak; sinar: Sinar; sirip: Sirip[]; tiba: number; kulai: number; targetKulai: number; tibaKulai: number; geser: number; angkat: number; mundur: boolean }
export type Rangsang = 'sentuh' | 'api';

export class Mimosa {
  grup = new T.Group();
  proksi: T.Mesh[] = [];
  private daun: Daun[] = [];
  private batang!: Sinar;
  private jam = 0;
  private mulai = -1;
  private asal = 0;
  private jenis: Rangsang = 'sentuh';
  private kurva: T.CatmullRomCurve3;
  private bola: T.Group[] = [];
  /** Lama sampai tanaman membuka lagi, detik. Di alam bisa belasan menit. */
  pulih = 7;

  constructor({ pot = true, bunga = true }: { pot?: boolean; bunga?: boolean } = {}) {
    const titik = [[0, 0.72, 0], [0.06, 1.3, 0.05], [-0.08, 2.0, 0.02], [0.05, 2.75, -0.05], [0.0, 3.35, 0.02]].map((p) => new T.Vector3(...(p as [number, number, number])));
    this.kurva = new T.CatmullRomCurve3(titik);
    const b = bahanSinyal(W.batang); this.batang = b.sinar;
    const batang = new T.Mesh(ranting(titik, 0.075, 0.034, 40, 12), b.bahan); batang.castShadow = true; this.grup.add(batang);
    LETAK.forEach((l, i) => this.buatDaun(l, i));
    if (bunga) this.buatBunga();
    if (pot) this.buatPot();
  }

  private buatDaun(l: Letak, i: number) {
    const poros = new T.Group(); poros.position.copy(this.kurva.getPointAt(l.s)); poros.rotation.order = 'YZX'; poros.rotation.y = l.putar; poros.rotation.z = l.naik;
    const t = bahanSinyal(W.tangkai);
    const tangkai = new T.Mesh(ranting([[0, 0, 0], [l.tangkai * 0.5, 0.06, 0], [l.tangkai, 0.02, 0]].map((p) => new T.Vector3(...(p as [number, number, number]))), 0.036, 0.024, 18, 8), t.bahan);
    const sendi = new T.Mesh(new T.SphereGeometry(0.062, 14, 10), vinil(W.bunga)); sendi.scale.set(1.35, 1, 1);
    tangkai.castShadow = true; poros.add(tangkai, sendi);
    const bentuk = new T.SphereGeometry(0.5, 12, 8); bentuk.scale(1, 0.18, 0.44); bentuk.translate(0.5, 0, 0);
    const a = acak(31 + i * 17);
    // Telapak daun sedikit menghadap penonton, seperti daun yang mencari cahaya
    const telapak = new T.Group(); telapak.position.set(l.tangkai, 0.02, 0); telapak.rotation.set(0.62 * Math.cos(l.putar), 0, 0.42 * Math.sin(l.putar)); poros.add(telapak);
    const sirip = KIPAS.map((sudut, k): Sirip => {
      const grup = new T.Group(); grup.rotation.y = -sudut;
      const panjang = l.sirip * (Math.abs(sudut) > 0.5 ? 0.86 : 1);
      const r = bahanSinyal(W.tangkai);
      const rusuk = new T.Mesh(ranting([[0, 0, 0], [panjang * 0.5, 0.07, 0], [panjang, 0.0, 0]].map((p) => new T.Vector3(...(p as [number, number, number]))), 0.022, 0.012, 16, 6), r.bahan);
      const bentukIni = bentuk.clone(); bentukIni.setAttribute('aS', new T.InstancedBufferAttribute(Float32Array.from({ length: l.pasang * 2 }, (_, j) => (Math.floor(j / 2) + 0.9) / (l.pasang + 0.4)), 1));
      const helai = new T.InstancedMesh(bentukIni, bahanSinyal(0xffffff, r.sinar).bahan, l.pasang * 2);
      helai.castShadow = true; helai.receiveShadow = true; helai.frustumCulled = false;
      const warna = new T.Color(); const muda = new T.Color(W.daunMuda); const tua = new T.Color(W.daun);
      for (let j = 0; j < l.pasang * 2; j++) helai.setColorAt(j, warna.copy(tua).lerp(muda, 0.08 + 0.5 * (Math.floor(j / 2) / l.pasang) ** 2 + a() * 0.16));
      grup.add(rusuk, helai); telapak.add(grup);
      return { grup, sudut, helai, sinar: r.sinar, panjang, pasang: l.pasang, ukur: l.helai, tiba: Infinity, mundur: false, lipat: -1 - k };
    });
    // Bidang sentuh yang lebih besar daripada daunnya
    const proksi = new T.Mesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ visible: false }));
    proksi.scale.set(l.sirip * 0.66, 0.34, l.sirip * 0.8); proksi.position.set(l.sirip * 0.42, 0.03, 0); proksi.userData.daun = i; telapak.add(proksi); this.proksi.push(proksi);
    this.grup.add(poros);
    this.daun.push({ poros, letak: l, sinar: t.sinar, sirip, tiba: Infinity, kulai: 0, targetKulai: 0, tibaKulai: Infinity, geser: a() * 6, angkat: 0, mundur: false });
    sirip.forEach((s) => this.susunHelai(s, () => 0));
  }

  private susunHelai(s: Sirip, lipat: (u: number) => number) {
    const m = new T.Matrix4(); const q = new T.Quaternion(); const e = new T.Euler(); const p = new T.Vector3(); const k = new T.Vector3();
    for (let j = 0; j < s.pasang; j++) {
      const u = (j + 0.9) / (s.pasang + 0.4); const f = lipat(u);
      const besar = s.ukur * (0.62 + 0.62 * Math.sin(Math.PI * campur(0.2, 0.86, u)));
      for (const sisi of [1, -1]) {
        // Terbuka: helai mendatar ke samping. Terlipat: tegak, saling menempel, condong ke ujung.
        e.set(sisi * campur(0.1, 1.42, f), -sisi * campur(TERBUKA, 0.52, f), 0, 'XYZ'); q.setFromEuler(e);
        p.set(u * s.panjang, 0.07 * Math.sin(Math.PI * u) + 0.012, -sisi * 0.012); k.setScalar(besar);
        s.helai.setMatrixAt(j * 2 + (sisi > 0 ? 0 : 1), m.compose(p, q, k));
      }
    }
    s.helai.instanceMatrix.needsUpdate = true;
  }

  private buatBunga() {
    const letak: [number, number, number, number][] = [[0.5, 4.9, 0.62, 0.3], [0.68, 3.7, 0.55, 0.25], [0.9, 5.9, 0.6, 0.27], [0.38, 4.35, 0.75, 0.22]];
    const jarum = new T.CylinderGeometry(0.008, 0.011, 1, 5); jarum.translate(0, 0.5, 0); const ujung = new T.SphereGeometry(0.026, 6, 5); ujung.translate(0, 1, 0);
    letak.forEach(([s, putar, panjang, jari], i) => {
      const g = new T.Group(); g.position.copy(this.kurva.getPointAt(s)); g.rotation.order = 'YZX'; g.rotation.y = putar; g.rotation.z = 0.85;
      const t = new T.Mesh(ranting([new T.Vector3(), new T.Vector3(panjang * 0.55, 0.04, 0), new T.Vector3(panjang, 0.1, 0)], 0.022, 0.018, 10, 7), vinil(W.daunTua));
      const b = new T.Group(); b.position.set(panjang, 0.1, 0); b.scale.setScalar(jari);
      const inti = new T.Mesh(new T.SphereGeometry(0.42, 18, 14), vinil(W.bunga)); const N = 190;
      const a = new T.InstancedMesh(jarum, vinil(0xff86ba), N); const c = new T.InstancedMesh(ujung, vinil(W.putik, { roughness: 0.35 }), N);
      const m = new T.Matrix4(); const q = new T.Quaternion(); const y = new T.Vector3(0, 1, 0); const d = new T.Vector3(); const r = acak(3 + i);
      for (let k = 0; k < N; k++) { const z = 1 - (2 * (k + 0.5)) / N; const f = k * 2.399963; const h = Math.sqrt(1 - z * z); d.set(h * Math.cos(f), z, h * Math.sin(f)); q.setFromUnitVectors(y, d); const l = 0.88 + r() * 0.2; m.compose(new T.Vector3(), q, new T.Vector3(1, l, 1)); a.setMatrixAt(k, m); m.compose(d.clone().multiplyScalar(l - 1), q, new T.Vector3(1, 1, 1)); c.setMatrixAt(k, m); }
      inti.castShadow = a.castShadow = true; b.add(inti, a, c); g.add(t, b); this.grup.add(g); this.bola.push(g);
    });
  }

  private buatPot() {
    const profil = [[0, 0], [0.5, 0], [0.56, 0.05], [0.66, 0.62], [0.74, 0.62], [0.78, 0.66], [0.78, 0.84], [0.74, 0.88], [0.66, 0.88], [0.64, 0.8], [0, 0.8]].map(([x, y]) => new T.Vector2(x, y));
    const pot = new T.Mesh(new T.LatheGeometry(profil, 56), vinil(W.pot, { roughness: 0.42 })); const tanah = new T.Mesh(new T.CylinderGeometry(0.65, 0.65, 0.06, 40), vinil(W.tanah, { roughness: 0.95, clearcoat: 0 }));
    tanah.position.y = 0.79; pot.castShadow = pot.receiveShadow = tanah.receiveShadow = true; this.grup.add(pot, tanah);
    const a = acak(5); const batu = new T.IcosahedronGeometry(0.05, 1);
    for (let i = 0; i < 16; i++) { const k = new T.Mesh(batu, vinil([0x6b3f3a, 0x8c5a4d, 0xf2d0b0][i % 3], { clearcoat: 0 })); const r = 0.18 + a() * 0.4; const f = a() * 6.28; k.position.set(Math.cos(f) * r, 0.83, Math.sin(f) * r); k.scale.setScalar(0.5 + a() * 0.9); this.grup.add(k); }
  }

  /** Sorot daun yang ditunjuk. */
  tunjuk(i: number | null) { this.daun.forEach((d, k) => (d.angkat = k === i ? 1 : 0)); }

  /** Mulai sinyal dari daun ke-i. Sentuhan hanya menutup daun itu; api menjalar ke seluruh tanaman. */
  rangsang(i: number, jenis: Rangsang) {
    this.asal = i; this.jenis = jenis; this.mulai = this.jam;
    const warna = new T.Color(jenis === 'api' ? 0xff7a1a : W.kuning); const asal = this.daun[i];
    const pelan = jenis === 'api' ? 1.35 : 1; const pangkal = 1.15 * pelan;
    this.daun.forEach((d, k) => {
      const kena = k === i || jenis === 'api'; const jauh = Math.abs(d.letak.s - asal.letak.s);
      d.mundur = k === i; d.tiba = !kena ? Infinity : k === i ? 0.62 * pelan : pangkal + 0.25 + jauh * 3.2;
      d.targetKulai = kena ? 1 : 0; d.tibaKulai = !kena ? Infinity : k === i ? pangkal : d.tiba;
      d.sinar.uWarna.value.copy(warna);
      d.sirip.forEach((s, n) => { s.sinar.uWarna.value.copy(warna); s.mundur = k === i && (jenis === 'api' ? n === 1 : true); s.tiba = !kena ? Infinity : k === i ? (s.mundur ? 0 : 0.72 * pelan) : d.tiba + 0.5; });
    });
    this.batang.uWarna.value.copy(warna);
  }

  /** Seluruh pot terguncang: semua daun tersentuh hampir bersamaan. */
  guncang() {
    this.asal = 0; this.jenis = 'sentuh'; this.mulai = this.jam; const warna = new T.Color(W.kuning);
    this.daun.forEach((d, k) => { const awal = 0.05 * k; d.mundur = true; d.tiba = awal + 0.5; d.targetKulai = 1; d.tibaKulai = awal + 0.95; d.sinar.uWarna.value.copy(warna); d.sirip.forEach((s) => { s.sinar.uWarna.value.copy(warna); s.mundur = true; s.tiba = awal; }); });
    this.batang.uWarna.value.copy(warna);
  }

  get sibuk() { return this.mulai >= 0; }
  /** Detik sejak rangsangan terakhir, atau −1 bila tenang. */
  get umur() { return this.mulai < 0 ? -1 : this.jam - this.mulai; }

  perbarui(dt: number, diam = false) {
    this.jam += dt; const t = this.umur; const habis = this.pulih + (this.jenis === 'api' ? 3 : 0); const buka = t < 0 ? 1 : halus((t - habis) / 2.6);
    const laju = this.jenis === 'api' ? 0.85 : 0.62;
    for (const d of this.daun) {
      const kulai = t < 0 ? 0 : d.targetKulai * halus((t - d.tibaKulai) / 0.75) * (1 - buka);
      const ayun = diam ? 0 : Math.sin(this.jam * 0.9 + d.geser) * 0.022;
      d.kulai = kulai; d.poros.rotation.z = campur(d.letak.naik, -0.62, kulai) + ayun + d.angkat * 0.07 * (1 - kulai); d.poros.rotation.x = diam ? 0 : Math.sin(this.jam * 0.7 + d.geser * 2) * 0.03;
      const pt = t < 0 ? -1 : (t - d.tiba) / 0.5; d.sinar.uPosisi.value = d.mundur ? 1 - pt : pt; d.sinar.uKuat.value = pt > -0.3 && pt < 1.3 ? 1 : 0;
      for (const s of d.sirip) {
        s.grup.rotation.y = -s.sudut * campur(1, 0.42, kulai);
        const p = t < 0 ? -1 : (t - s.tiba) / laju; s.sinar.uPosisi.value = s.mundur ? 1 - p : p; s.sinar.uKuat.value = p > -0.3 && p < 1.3 ? 1 : 0;
        const kunci = t < 0 || s.tiba === Infinity ? 0 : p < 0 ? 0 : buka >= 1 ? 0 : p > 1.9 && buka <= 0 ? 1 : 2 + t;
        if (kunci === s.lipat) continue; s.lipat = kunci;
        this.susunHelai(s, kunci === 0 ? () => 0 : kunci === 1 ? () => 1 : (u) => halus((p - (s.mundur ? 1 - u : u)) / 0.5) * (1 - buka));
      }
    }
    // Sentuhan berhenti di pangkal tangkai; hanya sinyal luka yang naik turun batang.
    const p = t < 0 || this.jenis !== 'api' ? -1 : (t - 1.5) / 1.6; this.batang.uPosisi.value = this.daun[this.asal].letak.s + p * 0.7; this.batang.uLebar.value = 0.08; this.batang.uKuat.value = p > 0 && p < 1 ? 1 : 0;
    this.bola.forEach((b, i) => { b.rotation.x = diam ? 0 : Math.sin(this.jam * 0.8 + i * 1.7) * 0.05; });
    if (t > habis + 3) this.mulai = -1;
  }
}
