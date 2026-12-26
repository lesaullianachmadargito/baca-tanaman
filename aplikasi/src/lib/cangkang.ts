import { App } from '@capacitor/app';
import { diHP, hentikan, ketuk, latarBilah, pembacaNyala } from './perangkat';

/** Perilaku yang sama di semua layar: tombol kembali Android, arah perpindahan, lembar arti, dan ketukan jari. */
const akar = document.documentElement;
const ARAH = 'arah';

/** Pindah layar sambil mencatat arahnya, supaya layar berikutnya bergeser dari sisi yang benar. Arahnya dibaca skrip di kepala layout, karena peralihan mulai sebelum modul ini siap. */
export function pindah(ke: string, arah: 'maju' | 'mundur' | 'tab', ganti = arah !== 'maju') {
  try { sessionStorage.setItem(ARAH, arah); } catch {}
  if (ganti) location.replace(ke); else location.href = ke;
}
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]'); if (!a || e.defaultPrevented) return;
  // Tautan ke situs lain dibuka oleh Capacitor di peramban HP
  if (a.origin !== location.origin) { if (!diHP) { e.preventDefault(); open(a.href, '_blank', 'noopener'); } return; }
  if (a.pathname === location.pathname && a.hash) return;
  e.preventDefault(); if (a.href === location.href) return;
  pindah(a.href, (a.dataset.arah as 'maju') ?? 'maju');
});

// Tombol yang ditekan lama tetap bekerja saat dilepas, seperti di aplikasi Android lain. Chromium menganggapnya permintaan menu, lalu ketukannya hilang.
let tekan: { e: HTMLElement; x: number; y: number; lama: boolean } | null = null;
const tombolDari = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>('a[href], button, summary, input:is([type=radio], [type=checkbox], [type=file]), label') ?? null;
addEventListener('pointerdown', (e) => { const t = e.isPrimary && e.pointerType !== 'mouse' ? tombolDari(e) : null; tekan = t && { e: t, x: e.clientX, y: e.clientY, lama: false }; }, true);
addEventListener('contextmenu', (e) => { const t = tombolDari(e); if (!t) return; e.preventDefault(); if (tekan?.e === t) tekan.lama = true; }, true);
addEventListener('pointercancel', () => (tekan = null), true);
addEventListener('pointerup', (e) => { const t = tekan; tekan = null; if (t?.lama && t.e.isConnected && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 14) t.e.click(); }, true);

const lembarTerbuka = () => [...document.querySelectorAll<HTMLElement>('[popover]')].filter((p) => p.matches(':popover-open')).at(-1);
/** Urutan tombol kembali: tutup lembar, mundur satu langkah, naik ke layar induk, ke beranda, lalu ke layar utama HP. */
export function mundur() {
  const l = lembarTerbuka(); if (l) { l.hidePopover(); return; }
  if (!dispatchEvent(new CustomEvent('mundur', { cancelable: true }))) return;
  if (akar.dataset.kembali) pindah(akar.dataset.kembali, 'mundur');
  else if (akar.dataset.tab && akar.dataset.tab !== 'belajar') pindah('/index.html', 'tab');
  else if (diHP) App.minimizeApp();
}
if (diHP) App.addListener('backButton', mundur);
addEventListener('pagehide', hentikan); document.addEventListener('visibilitychange', () => document.hidden && hentikan());

const dasar = getComputedStyle(akar).getPropertyValue('--dasar').trim() || '#ffffff';
latarBilah(dasar, document.body.classList.contains('ada-bilah') ? '#ffffff' : dasar);

// Sesudah pindah layar, WebView kadang hanya menyerahkan sebagian isinya ke TalkBack. Penyebabnya di dalam WebView. Yang memulihkannya: isi disembunyikan sesaat dari pembaca layar, lalu ada elemen baru. Di layar tidak ada yang berubah.
async function lengkapiPembaca() {
  if (!(await pembacaNyala())) return;
  const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms)); const isi = [...document.body.children].filter((e) => !e.matches('script, [popover], [aria-hidden]'));
  await jeda(500); isi.forEach((e) => e.setAttribute('aria-hidden', 'true')); await jeda(200); isi.forEach((e) => e.removeAttribute('aria-hidden'));
  for (const ms of [1500, 2500, 3500, 5000]) { await jeda(ms); const p = document.createElement('p'); p.textContent = '.'; p.style.cssText = 'height: 1px; margin: 0; overflow: hidden; opacity: 0'; document.querySelector('main')?.append(p); await jeda(250); p.remove(); }
}
if (document.readyState === 'complete') lengkapiPembaca(); else addEventListener('load', lengkapiPembaca, { once: true });

// Arti istilah
const kotak = document.querySelector<HTMLElement>('#kotak-arti');
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('.arti'); if (!b || !kotak) return;
  kotak.querySelector('#arti-nama')!.textContent = b.dataset.nama!; kotak.querySelector('#arti-isi')!.textContent = b.dataset.arti!; kotak.querySelector('a')!.href = b.dataset.ke!; kotak.showPopover(); kotak.focus({ preventScroll: true });
});
// Lembar ditutup dengan menggesernya ke bawah
document.querySelectorAll<HTMLElement>('.kotak-arti, .cara-baca, .lembar').forEach((l) => {
  let y0 = -1; let d = 0;
  l.addEventListener('touchstart', (e) => { y0 = l.scrollTop <= 0 ? e.touches[0].clientY : -1; d = 0; }, { passive: true });
  l.addEventListener('touchmove', (e) => { if (y0 < 0) return; d = Math.max(0, e.touches[0].clientY - y0); l.style.transform = `translateY(${d}px)`; }, { passive: true });
  const lepas = () => { if (y0 < 0) return; y0 = -1; l.style.transform = ''; if (d > 90) l.hidePopover(); };
  l.addEventListener('touchend', lepas); l.addEventListener('touchcancel', lepas);
});

// Jawaban benar dan salah terasa berbeda di tangan
document.addEventListener('change', (e) => { const m = e.target as HTMLInputElement; if (m.closest('[data-tanya], [data-tebak]')) ketuk('benar' in m.dataset ? 'benar' : 'salah'); });
/** Pilihan Santai atau Ahli dari layar mana pun. */
export function pasangTingkat(t: 'santai' | 'ahli') { akar.dataset.tingkat = t; document.querySelectorAll<HTMLDetailsElement>('details.dalam').forEach((d) => (d.open = t === 'ahli')); dispatchEvent(new CustomEvent('tingkat', { detail: t })); }
pasangTingkat(akar.dataset.tingkat === 'ahli' ? 'ahli' : 'santai');

// Akibat dari sebuah tombol tidak boleh terjadi di luar layar
const LIHAT = [['#lab-flytrap .kiri .tombol', '#lab-flytrap .kanan'], ['#alat-balapan [data-mulai]', '#alat-balapan .atas'], ['#lab-jalur .bawah .tombol', '#lab-jalur .lintasan'], ['#kamera-gerak [data-contoh], #kamera-gerak [data-hitung]', '#kamera-gerak .wadah-gambar']] as const;
document.addEventListener('click', (e) => { const p = LIHAT.find(([t]) => (e.target as HTMLElement).closest(t)); if (p) document.querySelector(p[1])?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
