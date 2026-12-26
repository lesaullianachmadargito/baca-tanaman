import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Warna benda 3D. Dipakai di beranda, di gambar kartu, dan di kamera. */
export const W = {
  daun: 0x1f9e52, daunMuda: 0x6cc63f, daunTua: 0x14804a, tangkai: 0x7a4a5c, batang: 0x8a4f55, bunga: 0xff5fa2, putik: 0xffd6e8,
  pot: 0xff8a3d, tanah: 0x4a2c2a, kuning: 0xffd91f, putih: 0xffffff, langit: 0x4cc4ff, merah: 0xf2415c, tinta: 0x0b3b34, ungu: 0x8f5bff,
};

/** Bahan seperti mainan vinil: warna rata, pantulan lembut. */
export const vinil = (warna: number, opsi: Partial<T.MeshPhysicalMaterialParameters> = {}) =>
  new T.MeshPhysicalMaterial({ color: warna, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.3, sheenRoughness: 0.6, ...opsi });

export function acak(benih: number) {
  let s = benih;
  return () => ((s = (s * 16807) % 2147483647), s / 2147483647);
}
export const jepit = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const halus = (x: number) => { const t = jepit(x); return t * t * (3 - 2 * t); };
export const campur = (a: number, b: number, t: number) => a + (b - a) * t;

/** Tabung yang menipis dari pangkal ke ujung. `jarak` di tiap titik dipakai untuk cahaya sinyal. */
export function ranting(titik: T.Vector3[], r0: number, r1: number, ruas = 24, sisi = 9): T.BufferGeometry {
  const k = new T.CatmullRomCurve3(titik);
  const g = new T.TubeGeometry(k, ruas, 1, sisi, false);
  const p = g.attributes.position as T.BufferAttribute;
  const n = g.attributes.normal as T.BufferAttribute;
  const u = new Float32Array(p.count);
  for (let i = 0; i <= ruas; i++) {
    const s = i / ruas; const r = campur(r0, r1, s); const c = k.getPointAt(s);
    for (let j = 0; j <= sisi; j++) { const a = i * (sisi + 1) + j; p.setXYZ(a, c.x + n.getX(a) * r, c.y + n.getY(a) * r, c.z + n.getZ(a) * r); u[a] = s; }
  }
  g.setAttribute('aS', new T.BufferAttribute(u, 1));
  g.computeVertexNormals();
  return g;
}

export interface Sinar { uPosisi: { value: number }; uLebar: { value: number }; uKuat: { value: number }; uWarna: { value: T.Color } }
/** Bahan ranting dengan satu gelombang cahaya yang berjalan dari s = 0 ke s = 1. */
export function bahanSinyal(warna: number, pakai?: Sinar): { bahan: T.MeshPhysicalMaterial; sinar: Sinar } {
  const sinar: Sinar = pakai ?? { uPosisi: { value: -1 }, uLebar: { value: 0.15 }, uKuat: { value: 0 }, uWarna: { value: new T.Color(W.kuning) } };
  const bahan = vinil(warna);
  bahan.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, sinar);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; varying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; uniform float uPosisi, uLebar, uKuat; uniform vec3 uWarna;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat jarakSinar = (vS - uPosisi) / uLebar; float nyala = uKuat * exp(-jarakSinar * jarakSinar); diffuseColor.rgb = mix(diffuseColor.rgb, uWarna, clamp(nyala, 0.0, 1.0)); totalEmissiveRadiance += uWarna * nyala * 1.9;');
  };
  return { bahan, sinar };
}

/** Pantulan studio di permukaan benda. Bagian terberat dari cahayanya, jadi bisa dipasang terpisah. */
export function pantulan(adegan: T.Scene, perender: T.WebGLRenderer, ukuran = 256) { adegan.environment = new T.PMREMGenerator(perender).fromScene(new RoomEnvironment(), 0.04, 0.1, 100, { size: ukuran }).texture; }

/** Cahaya studio yang sama untuk semua benda. */
export function cahaya(adegan: T.Scene, perender: T.WebGLRenderer, bayangan = 1024, langsung = true) {
  if (langsung) pantulan(adegan, perender);
  adegan.environmentIntensity = 0.55;
  const utama = new T.DirectionalLight(0xfff3dc, 2.6);
  utama.position.set(4.5, 8, 5);
  utama.castShadow = bayangan > 0;
  utama.shadow.mapSize.set(bayangan || 1, bayangan || 1);
  Object.assign(utama.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3, near: 1, far: 20 });
  utama.shadow.radius = 6; utama.shadow.bias = -0.0006; utama.shadow.normalBias = 0.02;
  const tepi = new T.DirectionalLight(0xffb7dc, 1.6);
  tepi.position.set(-5, 3, -4);
  const langit = new T.HemisphereLight(0xdff6ff, 0x3a7a55, 0.55);
  adegan.add(utama, tepi, langit);
  /** Terang panggung, 0 gelap sampai 1 penuh. */
  return (k: number) => { utama.intensity = 2.6 * k; tepi.intensity = 1.6 * campur(0.55, 1, k); langit.intensity = 0.55 * k; adegan.environmentIntensity = 0.55 * k; };
}
