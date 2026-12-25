import { angka, jalur, nilai, type Rentang, type Titik } from './grafik';

/** Grafik garis yang bisa ditelusuri dengan tetikus, sentuhan, dan tombol panah. */
export class GrafikListrik extends HTMLElement {
  private data: Record<string, Titik[]> = {};
  private x: Rentang = [0, 1];
  private y: Rentang = [0, 1];
  private masukan!: HTMLInputElement;

  connectedCallback() {
    if (this.masukan) return;
    this.x = JSON.parse(this.dataset.x!);
    this.y = JSON.parse(this.dataset.y!);
    this.data = JSON.parse(this.querySelector('script[type="application/json"]')!.textContent!);
    this.masukan = this.querySelector('input')!;
    this.masukan.addEventListener('input', () => this.telusur(+this.masukan.value));
    this.masukan.addEventListener('focus', () => this.telusur(+this.masukan.value));
    const bidang = this.querySelector<HTMLElement>('.bidang')!;
    bidang.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = bidang.getBoundingClientRect();
      this.telusur(this.x[0] + ((e.clientX - r.left) / r.width) * (this.x[1] - this.x[0]));
    });
    bidang.addEventListener('pointerleave', () => document.activeElement !== this.masukan && this.lepas());
    this.masukan.addEventListener('blur', () => this.lepas());
  }

  aturSeri(id: string, titik: Titik[]) {
    this.data[id] = titik;
    this.querySelector(`path[data-seri="${id}"]`)!.setAttribute('d', titik.length ? jalur(titik, this.x, this.y) : '');
  }

  telusur(t: number) {
    const w = Math.min(this.x[1], Math.max(this.x[0], t));
    this.masukan.value = String(w);
    this.classList.add('telusuri');
    this.style.setProperty('--kursor', `${((w - this.x[0]) / (this.x[1] - this.x[0])) * 100}%`);
    const satuan = this.dataset.satuan!;
    const baca = [`${angka(w, +this.dataset.desimal!)} ${this.dataset.waktu}`];
    for (const el of this.querySelectorAll<HTMLElement>('[data-nilai]')) {
      const d = this.data[el.dataset.nilai!];
      el.textContent = d?.length ? `${angka(nilai(d, w), +this.dataset.desimalY!)} ${satuan}` : '';
      if (d?.length) baca.push(`${el.dataset.nama} ${el.textContent}`);
    }
    this.querySelector('.kini')!.textContent = baca[0];
    this.masukan.setAttribute('aria-valuetext', baca.join(', '));
  }

  lepas() {
    this.classList.remove('telusuri');
    this.querySelectorAll('[data-nilai]').forEach((el) => (el.textContent = ''));
  }
}
if (!customElements.get('grafik-listrik')) customElements.define('grafik-listrik', GrafikListrik);
