import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { W, acak, campur, ranting, vinil } from './bahan';

const v = (x: number, y: number, z = 0) => new T.Vector3(x, y, z);
const pasang = (g: T.Object3D, m: T.Mesh, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const balok = (x: number, y: number, z: number, r: number, warna: number, o = {}) => new T.Mesh(new RoundedBoxGeometry(x, y, z, 5, r), vinil(warna, o));

/** Helai daun tebal dengan tulang daun. Panjang 1 ke arah +x. */
export function daunTebal(warna = W.daun, urat = W.daunMuda, lebar = 0.36, lengkung = 0.12): T.Group {
  const g = new T.Group(); const N = 26; const M = 12; const pos: number[] = []; const idx: number[] = [];
  const tepi = (u: number) => lebar * Math.sin(Math.PI * u ** 0.78) ** 0.85; const naik = (u: number, w: number) => lengkung * Math.sin(Math.PI * u) - 0.09 * w * w * Math.sin(Math.PI * u) - lengkung * 0.9 * u * u;
  for (const sisi of [1, -1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N; const w = (j / M) * 2 - 1; pos.push(u, naik(u, w) + sisi * 0.028 * Math.sqrt(Math.max(0, 1 - w * w)) * Math.sin(Math.PI * campur(0.04, 0.98, u)), w * tepi(u)); }
  const n = (N + 1) * (M + 1); for (const s of [0, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = s * n + i * (M + 1) + j; const q = p + M + 1; s ? idx.push(p, q, p + 1, p + 1, q, q + 1) : idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setIndex(idx); b.computeVertexNormals(); const m = new T.Mesh(b, vinil(warna, { side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m);
  const tulang = (a: T.Vector3[], r: number) => { const t = new T.Mesh(ranting(a, r, r * 0.45, 12, 6), vinil(urat)); g.add(t); };
  tulang(Array.from({ length: 7 }, (_, i) => v((i / 6) * 0.97, naik((i / 6) * 0.97, 0) + 0.026)), 0.017);
  for (const u of [0.2, 0.36, 0.52, 0.68]) for (const s of [1, -1]) tulang([0, 0.5, 1].map((t) => { const x = u + t * 0.15; const w = t * 0.82; return v(x, naik(x, w) + 0.022, s * w * tepi(x)); }), 0.009);
  return g;
}

/** Sel tumbuhan terpotong, dengan ion di dalam dan di luar. */
export function sel(): T.Group {
  const g = new T.Group(); const a = acak(12);
  const luar = balok(3, 2.2, 1.5, 0.34, W.daun); pasang(g, luar, 0, 0, -0.35); const selaput = balok(2.72, 1.92, 1.5, 0.28, W.daunMuda); pasang(g, selaput, 0, 0, -0.27); const isi = balok(2.5, 1.7, 1.5, 0.24, 0xcdf5e6, { roughness: 0.25 }); pasang(g, isi, 0, 0, -0.2);
  const vakuola = new T.Mesh(new T.SphereGeometry(0.62, 32, 24), vinil(W.langit, { roughness: 0.15, clearcoat: 1 })); vakuola.scale.set(1.2, 0.86, 0.5); pasang(g, vakuola, 0.42, -0.12, 0.55); const inti = new T.Mesh(new T.SphereGeometry(0.3, 28, 20), vinil(W.ungu)); inti.scale.z = 0.7; pasang(g, inti, -0.78, 0.36, 0.6);
  for (let i = 0; i < 6; i++) { const k = new T.Mesh(new T.CapsuleGeometry(0.09, 0.16, 6, 12), vinil(W.daunTua)); k.rotation.set(0, 0, a() * 3); pasang(g, k, [-0.95, -0.5, -0.98, 0.05, 1.02, -0.2][i], [-0.2, -0.58, -0.6, 0.62, 0.56, -0.62][i], 0.62); }
  const ion = (warna: number, x: number, y: number, z: number, r = 0.15) => pasang(g, new T.Mesh(new T.SphereGeometry(r, 22, 16), vinil(warna, { roughness: 0.25, clearcoat: 1 })), x, y, z);
  // Saluran di dinding kanan dan ion yang keluar lewat situ
  for (const s of [0.24, -0.24]) { const c = new T.Mesh(new T.CapsuleGeometry(0.13, 0.42, 8, 16), vinil(W.bunga)); c.rotation.z = Math.PI / 2; pasang(g, c, 1.42, 0.62 + s, 0.5); }
  ion(W.kuning, 1.02, 0.62, 0.72); ion(W.kuning, 1.5, 0.62, 0.6); ion(W.kuning, 1.98, 0.7, 0.6); ion(W.kuning, 2.36, 0.98, 0.4, 0.13);
  for (const [x, y, z] of [[-1.95, 0.5, 0.3], [-1.86, -0.6, 0.5], [2.05, -0.55, 0.4], [-0.4, 1.45, 0.3], [0.8, -1.42, 0.5]]) ion(W.merah, x, y, z, 0.12);
  return g;
}

/** Bentuk sinyal sebagai dinding lengkung. */
export const BENTUK = {
  aksi: (t: number) => 0.12 + 0.95 * Math.exp(-(((t - 0.36) / 0.07) ** 2)) - 0.1 * Math.exp(-(((t - 0.56) / 0.1) ** 2)),
  variasi: (t: number) => 0.12 + 0.86 * (t < 0.22 ? Math.exp(-(((t - 0.22) / 0.06) ** 2)) : Math.exp(-((t - 0.22) / 0.42))) * (1 + 0.13 * Math.sin(t * 34) * (t > 0.24 ? 1 - t : 0)),
  sistem: (t: number) => 0.62 - 0.44 * Math.exp(-(((t - 0.52) / 0.2) ** 2)),
  cahaya: (t: number) => 0.3 + 0.5 * Math.exp(-(((t - 0.24) / 0.07) ** 2)) - 0.18 * Math.exp(-(((t - 0.46) / 0.1) ** 2)) + (t > 0.5 ? 0.16 * (1 - Math.exp(-(t - 0.5) * 9)) : 0),
};
export const WARNA_SINYAL = { aksi: 0x2f6bff, variasi: 0xff6a1f, sistem: 0x9b4dff, cahaya: 0xffc400 } as const;
export function gelombang(): T.Group {
  const g = new T.Group(); const alas = balok(3.5, 0.2, 2.9, 0.1, W.putih); pasang(g, alas, 0, -0.1, 0);
  (Object.keys(BENTUK) as (keyof typeof BENTUK)[]).forEach((nama, i) => {
    const s = new T.Shape(); s.moveTo(0, 0); for (let k = 0; k <= 90; k++) s.lineTo((k / 90) * 3, BENTUK[nama](k / 90) * [1.55, 1.25, 1.05, 1.0][i]); s.lineTo(3, 0); s.closePath();
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3 }), vinil(WARNA_SINYAL[nama])); pasang(g, m, -1.5, 0.0, -1.2 + i * 0.66);
  }); return g;
}

/** Daun dengan dua elektroda dan kotak perekam. */
export function perekam(): T.Group {
  const g = new T.Group(); const d = daunTebal(); d.scale.setScalar(3.1); d.position.set(-1.95, 0.35, 0.2); d.rotation.set(0.5, 0.25, 0.22); g.add(d);
  const kotak = balok(1.75, 1.15, 0.62, 0.17, W.kuning); pasang(g, kotak, 0.95, -0.72, 0.75); pasang(g, balok(1.34, 0.66, 0.1, 0.08, W.tinta, { roughness: 0.2, clearcoat: 1 }), 0.95, -0.6, 1.05);
  const k = Array.from({ length: 60 }, (_, i) => v(0.37 + (i / 59) * 1.16, -0.82 + BENTUK.aksi(i / 59) * 0.4, 1.12)); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(k), 90, 0.022, 8), new T.MeshBasicMaterial({ color: W.kuning })));
  for (const [i, w] of [W.bunga, W.langit, W.putih].entries()) { const b = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.08, 20), vinil(w)); b.rotation.x = Math.PI / 2; pasang(g, b, 0.5 + i * 0.26, -1.08, 1.08); }
  for (const [x, y, z, w, tx] of [[-0.75, 0.93, 0.62, W.bunga, 0.55], [0.35, 1.02, 0.6, W.langit, 1.3]]) { const e = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.07, 30), vinil(W.putih)); e.rotation.set(0.5, 0, 0.1); pasang(g, e, x, y, z); const c = new T.Mesh(new T.SphereGeometry(0.1, 18, 12), vinil(w, { clearcoat: 1 })); pasang(g, c, x, y + 0.07, z + 0.04); const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([v(x, y + 0.1, z), v(x + 0.15, y + 0.62, z + 0.5), v(tx + 0.35, 0.65, 1.3), v(tx, -0.14, 0.78)]), 40, 0.034, 8), vinil(w)); t.castShadow = true; g.add(t); }
  return g;
}

/** Tomat dengan gelang sensor di batangnya. */
export function tomat(): T.Group {
  const g = new T.Group(); const batang = [v(0, -1.6), v(0.08, -0.7, 0.05), v(-0.06, 0.3), v(0.06, 1.35), v(0, 2)]; pasang(g, new T.Mesh(ranting(batang, 0.11, 0.05, 36, 12), vinil(W.daunTua)));
  for (const [y, putar, p] of [[-0.55, 2.9, 1.45], [-0.2, 0.2, 1.5], [0.55, 3.5, 1.3], [0.85, 5.9, 1.3], [1.4, 2.5, 1.0], [1.6, 0.7, 1.0], [1.95, 4.6, 0.8]]) { const c = new T.Group(); c.position.set(0, y, 0); c.rotation.order = 'YZX'; c.rotation.set(0.3, putar, 0.35); const t = new T.Mesh(ranting([v(0, 0), v(p * 0.5, 0.08), v(p * 0.62, 0.02)], 0.05, 0.035, 12, 8), vinil(W.daunTua)); c.add(t); for (const [u, s, k] of [[0.55, 0, 0.82], [0.4, 1.0, 0.5], [0.4, -1.0, 0.5]]) { const d = daunTebal(W.daun, W.daunMuda, 0.32, 0.16); d.scale.setScalar(p * k); d.position.set(p * u, 0.03, 0); d.rotation.y = s; c.add(d); } g.add(c); }
  for (const [x, y, z, r, w] of [[0.55, -0.1, 0.62, 0.4, W.merah], [-0.45, 0.32, 0.62, 0.34, W.merah], [0.36, 0.92, 0.5, 0.25, W.pot]]) { const b = new T.Mesh(new T.SphereGeometry(r, 36, 26), vinil(w, { roughness: 0.18, clearcoat: 1 })); b.scale.y = 0.88; pasang(g, b, x, y, z); for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.ConeGeometry(r * 0.12, r * 0.62, 6), vinil(W.daunTua)); s.position.set(x + Math.cos(i * 1.257) * r * 0.24, y + r * 0.88, z + Math.sin(i * 1.257) * r * 0.24); s.rotation.set(Math.sin(i * 1.257) * 1.25, 0, -Math.cos(i * 1.257) * 1.25); g.add(s); } }
  const gelang = new T.Mesh(new T.TorusGeometry(0.17, 0.075, 14, 32), vinil(W.putih)); gelang.rotation.x = Math.PI / 2; pasang(g, gelang, 0.05, -1.0, 0.03); pasang(g, balok(0.52, 0.36, 0.2, 0.08, W.kuning), 0.05, -1.0, 0.26); g.add(new T.Mesh(new T.SphereGeometry(0.05, 14, 10), new T.MeshBasicMaterial({ color: W.bunga })).translateX(0.18).translateY(-0.94).translateZ(0.38));
  const pot = new T.Mesh(new T.LatheGeometry([[0, 0], [0.55, 0], [0.62, 0.05], [0.78, 0.72], [0.84, 0.76], [0.84, 0.92], [0.74, 0.94], [0.72, 0.84], [0, 0.84]].map(([x, y]) => new T.Vector2(x, y)), 48), vinil(W.ungu)); pasang(g, pot, 0, -2.4, 0); return g;
}

/** Telepon dengan daun yang keluar dari layarnya. */
export function telepon(): T.Group {
  const g = new T.Group(); pasang(g, balok(2.05, 4.0, 0.3, 0.14, W.tinta, { roughness: 0.3 })); pasang(g, balok(1.82, 3.76, 0.1, 0.05, 0xffc4dc, { roughness: 0.35, clearcoat: 0.8 }), 0, 0, 0.13);
  const d = daunTebal(W.daun, W.daunMuda, 0.4, 0.2); d.scale.setScalar(3.3); d.position.set(-1.35, -1.25, 0.75); d.rotation.set(1.2, -0.12, 0.8); g.add(d);
  // Bidik kamera
  for (const [x, y] of [[-0.68, 1.42], [0.68, 1.42], [-0.68, -1.2], [0.68, -1.2]]) { const s = Math.sign(x); const t = Math.sign(y); const k = new T.CatmullRomCurve3([v(x - s * 0.34, y, 0.24), v(x - s * 0.06, y, 0.24), v(x, y - t * 0.06, 0.24), v(x, y - t * 0.34, 0.24)]); g.add(new T.Mesh(new T.TubeGeometry(k, 20, 0.035, 8), vinil(W.putih))); }
  pasang(g, new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.12, 32), vinil(W.kuning)), 0, -1.56, 0.22).rotation.x = Math.PI / 2;
  for (const [i, r] of [0.34, 0.58, 0.82].entries()) { const c = new T.Mesh(new T.TorusGeometry(r, 0.032 - i * 0.006, 10, 60), new T.MeshBasicMaterial({ color: W.kuning, transparent: true, opacity: 1 - i * 0.24 })); c.position.set(-0.12, 0.0, 1.32); c.rotation.set(-0.3, 0.1, 0); g.add(c); }
  return g;
}
