/** Membaca matriks suhu ringkas di browser dan menghubungkan penunjuk ke posisi piksel. */
import data from '../data/pennycress.json';

const { w, h } = data.potong;
export { data };
export const LEBAR = w, TINGGI = h;

export interface Matriks { suhu(x: number, y: number): number; nomor(x: number, y: number): number }

let janji: Promise<Matriks> | undefined;
export function muatMatriks(): Promise<Matriks> {
  janji ??= fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/data/pennycress.bin`)
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
    .then((buf) => {
      const isi = new Uint8Array(buf);
      return {
        suhu: (x, y) => data.dasar + isi[y * w + x] * data.langkah,
        nomor: (x, y) => isi[w * h + y * w + x],
      };
    });
  return janji;
}

/**
 * Membuat pegangan yang bisa digeser dengan tetikus, sentuhan, atau tombol panah.
 * Koordinatnya selalu dalam piksel matriks.
 */
export function pasangPegangan(
  panggung: HTMLElement,
  pegangan: HTMLElement,
  opsi: { x: number; y: number; ikutiTetikus?: boolean; saatPindah: (x: number, y: number) => void },
) {
  let { x, y } = opsi;
  const pindah = (nx: number, ny: number) => {
    x = Math.min(w - 1, Math.max(0, Math.round(nx)));
    y = Math.min(h - 1, Math.max(0, Math.round(ny)));
    panggung.style.setProperty('--x', `${((x + 0.5) / w) * 100}%`);
    panggung.style.setProperty('--y', `${((y + 0.5) / h) * 100}%`);
    pegangan.setAttribute('aria-valuenow', String(y * w + x));
    opsi.saatPindah(x, y);
  };
  const dariPenunjuk = (e: PointerEvent) => {
    const k = panggung.getBoundingClientRect();
    pindah(((e.clientX - k.left) / k.width) * w - 0.5, ((e.clientY - k.top) / k.height) * h - 0.5);
  };
  pegangan.addEventListener('pointerdown', (e) => { pegangan.setPointerCapture(e.pointerId); });
  pegangan.addEventListener('pointermove', (e) => { if (pegangan.hasPointerCapture(e.pointerId)) dariPenunjuk(e); });
  panggung.addEventListener('pointermove', (e) => { if (opsi.ikutiTetikus && e.pointerType === 'mouse') dariPenunjuk(e); });
  panggung.addEventListener('click', (e) => dariPenunjuk(e as PointerEvent));
  pegangan.addEventListener('keydown', (e) => {
    const langkah = e.shiftKey ? 12 : 3;
    const arah: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = arah[e.key];
    if (!d) return;
    e.preventDefault();
    pindah(x + d[0] * langkah, y + d[1] * langkah);
  });
  pindah(x, y);
  return { pindah, posisi: () => ({ x, y }) };
}
