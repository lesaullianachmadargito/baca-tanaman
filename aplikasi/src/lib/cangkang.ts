import { App } from '@capacitor/app';
import { diHP, hentikan, ketuk, latarBilah } from './perangkat';

/** Perilaku yang sama di semua layar: tombol kembali Android, arah perpindahan, lembar arti, dan ketukan jari. */
const akar = document.documentElement;
type Transisi = Event & { viewTransition?: { types: Set<string>; ready: Promise<void>; finished: Promise<void> } };
/** Peralihan boleh batal, misalnya saat layar ditekan dua kali cepat. Layarnya tetap pindah, jadi itu bukan galat. */
const tenang = (t?: { ready: Promise<void>; finished: Promise<void> }) => { t?.ready.catch(() => {}); t?.finished.catch(() => {}); };
const ARAH = 'arah';

/** Pindah layar sambil mencatat arahnya, supaya layar berikutnya bergeser dari sisi yang benar. */
export function pindah(ke: string, arah: 'maju' | 'mundur' | 'tab', ganti = arah !== 'maju') {
  try { sessionStorage.setItem(ARAH, arah); } catch {}
  if (ganti) location.replace(ke); else location.href = ke;
}
addEventListener('pageswap', (e) => { const t = (e as Transisi).viewTransition; tenang(t); const a = sessionStorage.getItem(ARAH); if (t && a && a !== 'tab') t.types.add(a); });
addEventListener('pagereveal', (e) => { const t = (e as Transisi).viewTransition; tenang(t); const a = sessionStorage.getItem(ARAH); sessionStorage.removeItem(ARAH); if (t && a && a !== 'tab') t.types.add(a); });

document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]'); if (!a || e.defaultPrevented) return;
  // Tautan ke situs lain dibuka oleh Capacitor di peramban HP
  if (a.origin !== location.origin) { if (!diHP) { e.preventDefault(); open(a.href, '_blank', 'noopener'); } return; }
  if (a.pathname === location.pathname && a.hash) return;
  e.preventDefault(); if (a.href === location.href) return;
  pindah(a.href, (a.dataset.arah as 'maju') ?? 'maju');
});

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

latarBilah(getComputedStyle(akar).getPropertyValue('--dasar').trim() || '#ffffff');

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
