/// <reference lib="webworker" />
// Jaringan saraf berjalan di sini, di utas terpisah dan di perangkat pengguna.
import * as ort from 'onnxruntime-web/wasm';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { bacaKepala, kepala, masukan, SISI, type Kepala } from './hitung';

let siap: Promise<{ sesi: ort.InferenceSession; k: Kepala }> | null = null;
const kabar = (isi: object) => self.postMessage(isi);

async function unduh(url: string, catat: (n: number) => void): Promise<ArrayBuffer> {
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`${r.status} ${url}`);
  const bagian: Uint8Array[] = []; let n = 0; const b = r.body.getReader();
  for (;;) { const { done, value } = await b.read(); if (done) break; bagian.push(value); n += value.length; catat(n); }
  const u = new Uint8Array(n); let o = 0; for (const p of bagian) { u.set(p, o); o += p.length; } return u.buffer;
}

async function muat(dasar: string, kelas: number, besar: { wasm: number; model: number }) {
  const n = { wasm: 0, model: 0 }; const catat = (k: keyof typeof n) => (v: number) => { n[k] = v; kabar({ muat: Math.min(1, (n.wasm + n.model) / (besar.wasm + besar.model)) }); };
  const [mesin, model, isi] = await Promise.all([unduh(wasm, catat('wasm')), unduh(`${dasar}daun.onnx`, catat('model')), unduh(`${dasar}kepala.bin`, () => {})]);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = mesin;
  return { sesi: await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] }), k: bacaKepala(isi, kelas) };
}

self.onmessage = async (e: MessageEvent) => {
  const { id, muat: m, rgba } = e.data;
  try {
    if (m) { siap ??= muat(m.dasar, m.kelas, m.besar); await siap; kabar({ id, siap: true }); return; }
    const { sesi, k } = await siap!; const awal = performance.now();
    const h = await sesi.run({ [sesi.inputNames[0]]: new ort.Tensor('float32', masukan(rgba), [1, 3, SISI, SISI]) });
    kabar({ id, ...kepala(h[sesi.outputNames[0]].data as Float32Array, k), ms: performance.now() - awal });
  } catch (g) { if (m) siap = null; kabar({ id, galat: String(g) }); }
};
