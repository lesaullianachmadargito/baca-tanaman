import * as T from 'three';
import { cahaya, pantulan } from './bahan';

/** Panggung WebGL: ukuran, lingkaran gambar, dan berhenti sendiri saat tidak terlihat. */
export class Panggung {
  adegan = new T.Scene();
  kamera: T.PerspectiveCamera;
  perender: T.WebGLRenderer;
  tenang = matchMedia('(prefers-reduced-motion: reduce)');
  terang: (k: number) => void;
  tiapBingkai: (dt: number) => void = () => {};
  saatUkur: (lebar: number, tinggi: number) => void = () => {};
  /** Pada perangkat lambat, gambar hanya diperbarui selama ini bernilai benar. */
  aktif: () => boolean = () => true;
  /** 0 penuh, 1 resolusi biasa, 2 tanpa ayunan saat diam. Turun sendiri bila gambarnya tersendat. */
  mutu = 0;
  private biaya: number[] = [];
  private diam = 0;
  private terlihat = false;
  private bingkai = 0;
  private lalu = 0;
  private berat = 0;
  private pagar: WebGLSync[] = [];
  private siap = true;
  private perluUkur = false;

  constructor(private kanvas: HTMLCanvasElement, { fov = 26, bayangan = 1024 } = {}) {
    this.perender = new T.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    // Membaca catatan galat tiap program membuat layar menunggu GPU, jadi hanya dilakukan saat pengembangan
    this.perender.debug.checkShaderErrors = import.meta.env.DEV;
    this.perender.toneMapping = T.NeutralToneMapping; this.perender.toneMappingExposure = 1.08;
    this.perender.shadowMap.enabled = true; this.perender.shadowMap.type = T.PCFSoftShadowMap;
    this.kamera = new T.PerspectiveCamera(fov, 1, 0.1, 80);
    this.terang = cahaya(this.adegan, this.perender, bayangan, false);
    new ResizeObserver(() => this.ukur()).observe(kanvas);
    new IntersectionObserver(([e]) => { this.terlihat = e.isIntersecting; this.jalan(); }).observe(kanvas);
    document.addEventListener('visibilitychange', () => this.jalan());
  }

  lantai(y = 0, gelap = 0.22) {
    const l = new T.Mesh(new T.CircleGeometry(9, 48), new T.ShadowMaterial({ opacity: gelap }));
    l.rotation.x = -Math.PI / 2; l.position.y = y; l.receiveShadow = true; this.adegan.add(l); return l;
  }

  private get gl() { return this.perender.getContext() as WebGL2RenderingContext; }
  /** Menandai akhir pekerjaan yang baru dikirim, supaya selesainya bisa diketahui tanpa menahan layar. */
  private tandai() { const gl = this.gl; const p = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (p) this.pagar.push(p); gl.flush(); }
  /** Banyaknya pekerjaan yang belum selesai di GPU. */
  private antre() {
    const gl = this.gl; if (gl.isContextLost()) this.pagar = [];
    while (this.pagar.length && gl.getSyncParameter(this.pagar[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(this.pagar.shift()!);
    return this.pagar.length;
  }
  /** Menunggu GPU selesai sambil membiarkan layar tetap menanggapi. Hasilnya lama menunggu dalam milidetik. */
  private async reda(batas = 15000) { const t = performance.now(); while (this.antre() && performance.now() - t < batas) await new Promise((r) => setTimeout(r, 4)); return performance.now() - t; }
  /**
   * Dipanggil sekali sesudah semua benda dipasang. Bahan disusun sedikit demi sedikit, lalu satu bingkai kecil diukur untuk memilih mutu yang sanggup dikerjakan perangkat ini.
   * Tanpa ini, HP yang lambat membeku saat 3D dimuat dan ketukan yang datang saat itu hilang.
   */
  async siapkan() {
    this.siap = false; this.tandai(); await this.reda();
    // Bahan tanamannya kesat, jadi pantulan kecil sudah cukup
    pantulan(this.adegan, this.perender, 64); this.tandai(); await this.reda();
    // Satu bahan sekali jalan. Di aplikasi Android, halaman dan tampilan sistemnya berbagi satu utas GPU, jadi menyusun semuanya sekaligus membuat Android mengira aplikasinya macet.
    const benda = new Map<string, T.Object3D>(); this.adegan.traverse((o) => { const m = o as T.InstancedMesh; if (m.isMesh) benda.set(`${[m.material].flat().map((b) => b.uuid)} ${!!m.isInstancedMesh}`, o); });
    for (const b of benda.values()) {
      const sendiri = Object.create(b, { children: { value: [] } }) as T.Object3D; const program = this.perender.info.programs!; const n = program.length; this.perender.compile(sendiri, this.kamera, this.adegan);
      if (program.length > n) { await this.perender.compileAsync(sendiri, this.kamera, this.adegan); this.tandai(); await this.reda(); }
    }
    this.perender.setPixelRatio(1); this.perender.setSize(96, 96, false);
    this.gambar(); await this.reda(); this.gambar(); const lama = await this.reda();
    this.mutu = lama > 160 ? 2 : lama > 60 ? 1 : 0; if (this.mutu === 2) this.perender.shadowMap.autoUpdate = false;
    this.siap = true; this.ukur(); this.jalan();
  }

  ukur() {
    const w = this.kanvas.clientWidth; const h = this.kanvas.clientHeight; if (!w || !h || !this.siap) return;
    // Mengubah ukuran kanvas menunggu semua pekerjaan GPU selesai, jadi ditunda sampai antreannya kosong
    this.perluUkur = this.antre() > 0; if (this.perluUkur) return;
    this.perender.setPixelRatio(this.mutu ? 1 : Math.min(devicePixelRatio || 1, w < 700 ? 2 : 1.6)); this.perender.setSize(w, h, false);
    this.kamera.aspect = w / h; this.saatUkur(w, h); this.kamera.updateProjectionMatrix(); this.gambar();
  }
  gambar() { this.perender.render(this.adegan, this.kamera); this.tandai(); }
  jalan() {
    cancelAnimationFrame(this.bingkai); if (!this.terlihat || document.hidden || !this.siap) return; this.lalu = performance.now();
    const satu = (kini: number) => { this.bingkai = requestAnimationFrame(satu);
      // GPU belum selesai: jangan menambah antrean, karena antrean yang penuh membekukan seluruh layar
      if (this.antre() >= (this.mutu || this.perluUkur ? 1 : 2)) return; if (this.perluUkur) this.ukur();
      const dt = (kini - this.lalu) / 1000; if (dt < 0.015) return; this.lalu = kini;
      this.diam = this.aktif() ? 0 : this.diam + 1; if (this.mutu === 2 && this.diam > 2) return;
      this.tiapBingkai(Math.min(dt, 0.1)); this.gambar(); this.nilaiBiaya(dt); };
    this.bingkai = requestAnimationFrame(satu);
  }
  private nilaiBiaya(dt: number) {
    if (this.mutu === 2) return;
    // Tiga bingkai berturut-turut di atas seperempat detik: perangkatnya sangat lambat, jadi langsung ke mutu terendah tanpa menunggu empat belas bingkai
    this.berat = dt > 0.25 ? this.berat + 1 : 0; if (this.berat >= 3) { this.mutu = 2; this.perender.shadowMap.autoUpdate = false; this.ukur(); return; }
    if (dt > 1) return; this.biaya.push(dt); if (this.biaya.length < 14) return;
    const tengah = this.biaya.sort((a, b) => a - b)[7]; this.biaya = []; if (tengah < 0.042) return;
    this.mutu = tengah > 0.09 ? 2 : this.mutu + 1; if (this.mutu === 2) this.perender.shadowMap.autoUpdate = false; this.ukur();
  }
  /** Benda yang ditunjuk pada posisi layar, atau undefined. */
  tunjuk(e: { clientX: number; clientY: number }, sasaran: T.Object3D[]) {
    const r = this.kanvas.getBoundingClientRect(); const s = new T.Raycaster();
    s.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.kamera); return s.intersectObjects(sasaran, false)[0];
  }
  /** Posisi benda di layar, dalam piksel kanvas. */
  diLayar(p: T.Vector3) { const q = p.clone().project(this.kamera); return { x: (q.x * 0.5 + 0.5) * this.kanvas.clientWidth, y: (0.5 - q.y * 0.5) * this.kanvas.clientHeight }; }
}
