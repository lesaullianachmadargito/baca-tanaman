// Merender benda 3D di peramban untuk dijadikan gambar public/gambar/3d/*.webp. Bungkus dulu dengan esbuild, lalu panggil window.benda(nama, lebar).
import * as T from 'three';
import { cahaya } from '../../src/lib/tiga/bahan';
import { Mimosa } from '../../src/lib/tiga/mimosa';
import { Flytrap } from '../../src/lib/tiga/flytrap';
import { gelombang, perekam, sel, telepon, tomat } from '../../src/lib/tiga/benda';
const BENDA: Record<string, () => [T.Object3D, number, number, number, number, number]> = {
  mimosa: () => [new Mimosa().grup, 0, 1.95, 0.8, 0, 0], flytrap: () => [new Flytrap().grup, 0, 1.1, 0.86, 0, 0], sel: () => [sel(), 0.15, 0, 0.82, -0.42, 0.28], gelombang: () => [gelombang(), 0, 0.55, 0.86, -0.55, 0.42], perekam: () => [perekam(), -0.1, 0.05, 0.86, -0.25, 0.1], tomat: () => [tomat(), 0, 0, 0.86, 0, 0.05], telepon: () => [telepon(), 0, 0, 0.9, -0.36, 0.02],
};
const siapkan = (w: number, h: number) => { const k = document.createElement('canvas'); document.body.replaceChildren(k); k.style.cssText = `width:${w}px;height:${h}px;display:block`; const r = new T.WebGLRenderer({ canvas: k, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.08; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; const s = new T.Scene(); cahaya(s, r, 2048); return { r, s }; };
const lantai = (s: T.Scene, y: number, o = 0.22) => { const l = new T.Mesh(new T.CircleGeometry(8, 48), new T.ShadowMaterial({ opacity: o })); l.rotation.x = -Math.PI / 2; l.position.y = y; l.receiveShadow = true; s.add(l); };
(window as any).render = (latar: string, w: number, h: number, fase: number, jenis: 'sentuh' | 'api' = 'api') => {
  const { r, s } = siapkan(w, h); const c = new T.PerspectiveCamera(26, w / h, 0.1, 60); c.position.set(0.3, 4.6, 9.8); c.lookAt(0, 1.98, 0); const m = new Mimosa(); s.add(m.grup); lantai(s, 0);
  m.perbarui(0.01); if (fase > 0) { m.rangsang(0, jenis); for (let t = 0; t < fase; t += 0.05) m.perbarui(0.05); }
  document.body.style.background = latar; r.render(s, c); return [r.info.render.calls, r.info.render.triangles];
};
(window as any).benda = (nama: string, w: number, latar = '') => {
  const { r, s } = siapkan(w, w); const [o, x, y, tinggi, putar, miring] = BENDA[nama](); const poros = new T.Group(); o.position.x -= x; o.position.y -= y; poros.add(o); poros.rotation.set(miring, putar, 0); s.add(poros); const kotak = new T.Box3().setFromObject(poros); if (nama !== 'telepon') lantai(s, kotak.min.y - 0.02, 0.2);
  const bola = kotak.getBoundingSphere(new T.Sphere()); const c = new T.PerspectiveCamera(24, 1, 0.1, 80); const d = (bola.radius / Math.sin((12 * Math.PI) / 180)) * (tinggi || 1); c.position.set(bola.center.x, bola.center.y + d * 0.3, bola.center.z + d * 0.95); c.lookAt(bola.center); document.body.style.background = latar || 'transparent'; r.render(s, c); return r.info.render.triangles;
};
