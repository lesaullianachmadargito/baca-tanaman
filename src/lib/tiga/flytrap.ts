import * as T from 'three';
import { W, acak, campur, ranting, vinil } from './bahan';

/** Satu perangkap Venus flytrap. `buka` 1 terbuka, 0 tertutup. */
export class Perangkap {
  grup = new T.Group();
  rambut: T.Mesh[] = [];
  private kiri = new T.Group();
  private kanan = new T.Group();
  constructor(ukuran = 1, benih = 1) {
    const a = acak(benih * 97 + 3);
    for (const [k, sisi] of [[this.kiri, 1], [this.kanan, -1]] as const) {
      // Cangkang: potongan elips yang melengkung, luar hijau dan dalam merah
      const N = 26; const M = 12; const pos: number[] = []; const idx: number[] = [];
      const titik = (u: number, v: number, tebal: number) => { const x = (u - 0.5) * 2; const lebar = Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 2.6)); const z = v * lebar * 0.82; const cekung = 0.34 * Math.sin(v * Math.PI * 0.72) * lebar; return [x * 0.98, cekung * -0.55 + z * 0.16 + tebal, z]; };
      const muka = (tebal: number, balik: boolean) => { const g = new T.BufferGeometry(); pos.length = idx.length = 0; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) pos.push(...titik(i / N, j / M, tebal)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j; const q = p + M + 1; balik ? idx.push(p, q, p + 1, p + 1, q, q + 1) : idx.push(p, p + 1, q, p + 1, q + 1, q); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex([...idx]); g.computeVertexNormals(); return g; };
      const luar = new T.Mesh(muka(-0.05, true), vinil(W.daun, { side: T.DoubleSide })); const dalam = new T.Mesh(muka(0, false), vinil(W.merah, { side: T.DoubleSide, roughness: 0.4 }));
      luar.castShadow = dalam.castShadow = true; dalam.receiveShadow = true; k.add(luar, dalam);
      const bibir: T.Vector3[] = []; for (let i = 0; i <= 24; i++) { const [x, y, z] = titik(campur(0.015, 0.985, i / 24), 1, -0.025); bibir.push(new T.Vector3(x, y, z)); }
      const tepi = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(bibir), 48, 0.05, 8), vinil(W.daunMuda)); tepi.castShadow = true; k.add(tepi);
      for (let i = 1; i < 16; i++) { const u = campur(0.04, 0.96, i / 16); const [x, y, z] = titik(u, 1, -0.025); const g = new T.ConeGeometry(0.036, 0.5 + a() * 0.12, 7); g.translate(0, 0.26, 0); const gigi = new T.Mesh(g, vinil(W.daunMuda)); gigi.position.set(x, y, z); gigi.rotation.set(1.02, 0, -x * 0.42); gigi.castShadow = true; k.add(gigi); }
      for (const [u, v] of [[0.5, 0.62], [0.36, 0.36], [0.64, 0.36]]) { const [x, y, z] = titik(u, v, 0); const g = new T.ConeGeometry(0.022, 0.26, 6); g.translate(0, 0.13, 0); const r = new T.Mesh(g, vinil(W.kuning, { emissive: W.kuning, emissiveIntensity: 0.25 })); r.position.set(x, y, z); r.rotation.x = -0.35; k.add(r); this.rambut.push(r); }
      if (sisi < 0) k.scale.z = -1;
      this.grup.add(k);
    }
    const punggung = new T.Mesh(new T.CapsuleGeometry(0.06, 1.7, 6, 12), vinil(W.daunMuda)); punggung.rotation.z = Math.PI / 2; punggung.position.y = -0.03; this.grup.add(punggung);
    this.grup.scale.setScalar(ukuran); this.atur(1);
  }
  atur(buka: number) { const s = campur(-1.32, -0.42, buka); this.kiri.rotation.x = s; this.kanan.rotation.x = -s; }
}

/** Rumpun flytrap di dalam pot. */
export class Flytrap {
  grup = new T.Group();
  perangkap: Perangkap[] = [];
  constructor({ pot = true } = {}) {
    const letak: [number, number, number, number, number][] = [[1.55, 0.5, 1.35, 0.72, 1], [2.75, 1.25, 1.25, 0.5, 0.85], [0.35, 1.3, 1.25, 0.52, 1], [3.7, 0.9, 1.0, 0.4, 0.15], [5.6, 1.0, 1.05, 0.42, 0.7], [4.7, 1.9, 1.5, 0.46, 1]];
    letak.forEach(([putar, jauh, tinggi, ukuran, buka], i) => {
      const ujung = new T.Vector3(Math.cos(putar) * jauh, tinggi, Math.sin(putar) * jauh * 0.75); const t = new T.Mesh(ranting([new T.Vector3(0, 0.6, 0), new T.Vector3(ujung.x * 0.45, tinggi * 0.62, ujung.z * 0.45), ujung], 0.12, 0.055, 24, 10), vinil(W.daunMuda)); t.castShadow = true;
      const p = new Perangkap(ukuran, i + 1); p.grup.position.copy(ujung); p.grup.rotation.order = 'YXZ'; p.grup.rotation.y = i ? -putar * 0.5 : 0.25; p.grup.rotation.x = 0.55; p.atur(buka); this.grup.add(t, p.grup); this.perangkap.push(p);
    });
    if (pot) { const g = new T.Mesh(new T.LatheGeometry([[0, 0], [0.55, 0], [0.62, 0.05], [0.72, 0.5], [0.8, 0.52], [0.82, 0.7], [0.76, 0.74], [0.68, 0.72], [0.66, 0.64], [0, 0.64]].map(([x, y]) => new T.Vector2(x, y)), 48), vinil(W.langit)); const l = new T.Mesh(new T.CylinderGeometry(0.67, 0.67, 0.08, 36), vinil(0x5b7f3a, { roughness: 0.95, clearcoat: 0 })); l.position.y = 0.63; g.castShadow = g.receiveShadow = l.receiveShadow = true; this.grup.add(g, l); }
  }
}
