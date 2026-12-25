/** Venus flytrap yang digambar dengan kode, dilihat dari depan. */
const LEBAR = 520;
const TINGGI = 430;
const campur = (a: number, b: number, t: number) => a + (b - a) * t;
const halus = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export interface KeadaanJebakan {
  /** 0 terbuka, 1 tertutup. */
  tutup: number;
  /** Sudut rambut pemicu yang didorong, radian. */
  sudut: number;
  /** Tuas pendorong terlihat. */
  tuas: boolean;
  /** Seberapa kuat denyut listrik saat ini, 0–1. */
  denyut: number;
}

export class Jebakan {
  private c: CanvasRenderingContext2D;
  private s = 1;
  private dx = 0;
  constructor(private kanvas: HTMLCanvasElement) { this.c = kanvas.getContext('2d')!; this.ukur(); }

  ukur() {
    const r = this.kanvas.getBoundingClientRect();
    const d = Math.min(devicePixelRatio || 1, 2);
    this.kanvas.width = Math.round(r.width * d);
    this.kanvas.height = Math.round(r.height * d);
    const k = Math.min(r.width / LEBAR, r.height / TINGGI);
    this.s = k * d;
    this.dx = (this.kanvas.width - LEBAR * this.s) / 2;
  }

  gambar({ tutup, sudut, tuas, denyut }: KeadaanJebakan) {
    const { c, s } = this;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.kanvas.width, this.kanvas.height);
    c.setTransform(s, 0, 0, s, this.dx, 0);
    const f = halus(tutup);
    const mx = 260;
    const my = 196;
    // Tangkai daun melebar seperti sayap
    c.fillStyle = '#5d9b47';
    c.beginPath(); c.moveTo(mx, 330); c.bezierCurveTo(mx - 20, 352, mx - 66, 366, mx - 40, 440); c.lineTo(mx + 40, 440); c.bezierCurveTo(mx + 66, 366, mx + 20, 352, mx, 330); c.fill();
    c.strokeStyle = '#3c7431'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx, 318); c.lineTo(mx, 440); c.stroke();
    for (const sisi of [-1, 1]) this.cuping(mx, my, sisi, f, sudut, tuas, denyut);
    // Tulang tengah
    c.setTransform(s, 0, 0, s, this.dx, 0);
    c.strokeStyle = '#4c8a3c'; c.lineWidth = campur(9, 6, f); c.beginPath(); c.moveTo(mx, my - 122); c.lineTo(mx, my + 126); c.stroke();
  }

  private cuping(mx: number, my: number, sisi: number, f: number, sudut: number, tuas: boolean, denyut: number) {
    const { c, s } = this;
    const lebar = campur(1, 0.24, f);
    c.setTransform(s * sisi * lebar, 0, 0, s, this.dx + mx * s, my * s);
    // Bentuk cuping: setengah lingkaran yang sedikit gemuk
    const tepi = (t: number) => { const a = -Math.PI / 2 + t * Math.PI; return { x: Math.cos(a) ** 0.82 * 186, y: Math.sin(a) * 128, a }; };
    // Duri tepi
    c.strokeStyle = '#6fae4f'; c.lineCap = 'round';
    for (let i = 1; i < 18; i++) {
      const p = tepi(i / 18);
      const l = 52 * (0.55 + 0.45 * Math.sin((Math.PI * i) / 18));
      const a = p.a * 0.72;
      c.lineWidth = 5; c.beginPath(); c.moveTo(p.x - 5, p.y); c.quadraticCurveTo(p.x + Math.cos(a) * l * 0.6, p.y + Math.sin(a) * l * 0.6 - 4, p.x + Math.cos(a) * l, p.y + Math.sin(a) * l - 10); c.stroke();
    }
    c.beginPath(); c.moveTo(0, -128); for (let i = 0; i <= 40; i++) { const p = tepi(i / 40); c.lineTo(p.x, p.y); } c.lineTo(0, 128); c.closePath();
    c.fillStyle = '#7fbf58'; c.fill();
    if (f < 0.72) {
      // Permukaan dalam yang merah
      c.save(); c.clip(); c.globalAlpha = 1 - f / 0.72;
      c.beginPath(); c.moveTo(0, -112); for (let i = 0; i <= 40; i++) { const p = tepi(i / 40); c.lineTo(p.x * 0.88, p.y * 0.88); } c.lineTo(0, 112); c.closePath(); c.fillStyle = '#c4374f'; c.fill();
      c.beginPath(); c.moveTo(0, -84); for (let i = 0; i <= 40; i++) { const p = tepi(i / 40); c.lineTo(p.x * 0.66, p.y * 0.66); } c.lineTo(0, 84); c.closePath(); c.fillStyle = '#d95467'; c.fill();
      if (denyut > 0.01) { c.globalAlpha = Math.min(0.85, denyut); c.fillStyle = '#1d4e9e'; c.fillRect(0, -140, 220, 280); }
      c.restore();
      // Tiga rambut pemicu
      c.setTransform(s, 0, 0, s, this.dx + mx * s, my * s);
      const rambut = [[86, -44], [118, 14], [74, 58]];
      rambut.forEach(([x, y], i) => {
        const kena = sisi === 1 && i === 1;
        const a = -Math.PI / 2 + (kena ? sudut : 0) + sisi * 0.1;
        const px = x * sisi * lebar;
        const l = 46;
        const qx = px + Math.cos(a) * l;
        const qy = y + Math.sin(a) * l;
        c.globalAlpha = 1 - f;
        c.strokeStyle = '#3f0f1b'; c.lineWidth = 5; c.beginPath(); c.moveTo(px, y); c.lineTo(px + (qx - px) * 0.35, y + (qy - y) * 0.35); c.stroke();
        c.lineWidth = 3; c.beginPath(); c.moveTo(px, y); c.lineTo(qx, qy); c.stroke();
        if (kena && tuas) {
          const tx = px + Math.cos(a) * l * 0.8; const ty = y + Math.sin(a) * l * 0.8;
          c.globalAlpha = 1; c.strokeStyle = '#12352a'; c.lineWidth = 7; c.beginPath(); c.moveTo(tx - 6, ty); c.lineTo(tx - 6 - 60, ty - 150); c.stroke();
        }
        c.globalAlpha = 1;
      });
    } else if (denyut > 0.01) { c.globalAlpha = Math.min(0.5, denyut * 0.6); c.fillStyle = '#1d4e9e'; c.fill(); c.globalAlpha = 1; }
  }
}
