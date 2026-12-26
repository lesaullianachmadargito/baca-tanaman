import { bagianMati, jarakDaun, latarIkut, tandaiDaun, terjauh, type Peta } from './bentuk';
import { gabung, PANDANG, SISI } from './hitung';
import { baca, KELAS, KONDISI, type Bacaan } from './kondisi';
import { bentuk, kisaranTiba, lamanya, tiba, type Rangsang } from './sinyal';
import model from '../../data/model-daun.json';

const N = 240;
const YAKIN = { tinggi: [3, 'Cukup yakin'], sedang: [2, 'Agak yakin'], rendah: [1, 'Kurang yakin'] } as const;

export function jalankan(akar: HTMLElement) {
  const q = <T extends HTMLElement>(s: string) => akar.querySelector<T>(s)!;
  const video = q<HTMLVideoElement>('video'); const foto = q<HTMLCanvasElement>('.foto'); const lapis = q<HTMLCanvasElement>('.lapis');
  const g = foto.getContext('2d', { willReadFrequently: true })!; const l = lapis.getContext('2d')!; const kecil = Object.assign(document.createElement('canvas'), { width: SISI, height: SISI }); const k = kecil.getContext('2d', { willReadFrequently: true })!;
  const peka = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true })!;
  const chip = q('.chip'); const muat = q('.muat'); const rana = q('.rana'); const balik = q<HTMLButtonElement>('[data-aksi=balik]'); const elektroda = q('.elektroda'); const rangsangTitik = q('.rangsang'); const tenang = matchMedia('(prefers-reduced-motion: reduce)');

  /** Hasil di foto bisa tergulir keluar layar. Kembalikan fotonya ke tengah. */
  const keFoto = () => { const b = q('.layar').getBoundingClientRect(); if (b.top < 0 || (innerWidth < 992 && b.bottom > innerHeight)) q('.layar').scrollIntoView({ block: 'center', behavior: tenang.matches ? 'auto' : 'smooth' }); };

  // --- Model ---
  let pekerja: Worker | null = null; let siap: Promise<void> | null = null; let nomor = 0; const tunggu = new Map<number, (d: any) => void>();
  const kirim = (isi: object) => new Promise<any>((beres, gagal) => { const id = ++nomor; tunggu.set(id, (d) => (d.galat ? gagal(new Error(d.galat)) : beres(d))); pekerja!.postMessage({ id, ...isi }); });
  const siapkan = () => (siap ??= (async () => {
    pekerja ??= new Worker(new URL('./pekerja.ts', import.meta.url), { type: 'module' });
    pekerja.onmessage = ({ data }) => { if ('muat' in data) muat.style.setProperty('--n', String(data.muat)); else { tunggu.get(data.id)?.(data); tunggu.delete(data.id); } };
    pekerja.onerror = () => { for (const f of tunggu.values()) f({ galat: 'pekerja' }); tunggu.clear(); pekerja?.terminate(); pekerja = null; siap = null; };
    muat.hidden = false; try { await kirim({ muat: { dasar: new URL(akar.dataset.dasar!, location.href).href, kelas: KELAS.length, besar: model.besar } }); } catch (e) { siap = null; pekerja?.terminate(); pekerja = null; throw e; } finally { muat.hidden = true; }
  })());
  const tebak = async (sumber: CanvasImageSource) => { k.imageSmoothingQuality = 'high'; k.drawImage(sumber, 0, 0, SISI, SISI); return kirim({ rgba: k.getImageData(0, 0, SISI, SISI).data }) as Promise<{ peluang: Float32Array; pengaruh: Float32Array[]; ms: number }>; };

  // `pilihan` naik setiap kali pengguna memilih sumber gambar, `giliran` setiap kali isi bingkainya berganti. Pekerjaan yang nomornya sudah lewat berhenti sendiri.
  let pilihan = 0; let giliran = 0;
  // Di aplikasi semua berkasnya sudah ada di HP, jadi pesannya tidak menyebut internet
  const LURING = 'luring' in akar.dataset; const COBA = LURING ? 'Tutup aplikasinya, lalu buka lagi.' : 'Periksa internetmu, lalu coba lagi.';
  const GAGAL = `Kamera pintar gagal dimuat. ${COBA}`;
  /** Foto yang sudah diambil dinilai lebih teliti daripada gambar langsung: enam potongan, satu per satu. Hasilnya null kalau fotonya sudah diganti. */
  const telaah = async (ini: number) => {
    const awal = performance.now(); const hasil = []; const s = foto.width;
    for (const [x, y, luas, cermin] of PANDANG) {
      k.save(); if (cermin) { k.translate(SISI, 0); k.scale(-1, 1); } k.imageSmoothingQuality = 'high'; k.drawImage(foto, x * s, y * s, luas * s, luas * s, 0, 0, SISI, SISI); k.restore();
      hasil.push((await kirim({ rgba: k.getImageData(0, 0, SISI, SISI).data })) as { peluang: Float32Array; pengaruh: Float32Array[] }); if (ini !== giliran) return null;
    }
    q('.rinci').textContent = `Dinilai dari ${hasil.length} potongan foto dalam ${Math.round(performance.now() - awal)} milidetik, di perangkatmu.`; return gabung(hasil);
  };

  // --- Kamera ---
  let bacaan: Bacaan | null = null; let pengaruh: Float32Array[] = [];
  let aliran: MediaStream | null = null; let arah: 'environment' | 'user' = 'environment'; let rata: Float32Array | null = null;
  const kotak = (s: CanvasImageSource, w: number, h: number) => { const m = Math.min(w, h); g.save(); if (s === video && arah === 'user') { g.translate(foto.width, 0); g.scale(-1, 1); } g.imageSmoothingQuality = 'high'; g.drawImage(s, (w - m) / 2, (h - m) / 2, m, m, 0, 0, foto.width, foto.height); g.restore(); };
  const tulisRana = (t: string, aksi: string) => { rana.querySelector('.tulisan')!.textContent = t; rana.dataset.aksi = aksi; };
  const kabar = (t: string) => { chip.textContent = t; chip.hidden = !t; };
  const berhenti = () => { aliran?.getTracks().forEach((t) => t.stop()); aliran = null; video.hidden = true; delete akar.dataset.langsung; balik.disabled = true; };
  async function nyala() {
    const pilih = ++pilihan; berhenti(); kabar(''); let ini: MediaStream;
    try { ini = await navigator.mediaDevices.getUserMedia({ video: { facingMode: arah, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false }); }
    catch (e) { if (pilih === pilihan) kabar((e as Error).name === 'NotAllowedError' ? LURING ? 'Izin kamera ditolak. Nyalakan di pengaturan HP, atau pilih foto.' : 'Izin kamera ditolak. Kamu masih bisa memilih foto.' : 'Kamera tidak ditemukan. Pilih foto saja.'); return; }
    if (pilih !== pilihan) { ini.getTracks().forEach((t) => t.stop()); return; }
    akar.dispatchEvent(new CustomEvent('menyala')); aliran = ini; giliran++; video.srcObject = ini; video.hidden = false; try { await video.play(); } catch {} if (ini !== aliran) return;
    bacaan = null; akar.dataset.langsung = ''; akar.toggleAttribute('data-depan', arah === 'user'); delete akar.dataset.ada; bersih(); pilihCara('kondisi'); balik.disabled = false; tulisRana('Ambil foto', 'ambil'); q('.sesudah').hidden = true; q('.awal').hidden = false;
    try { await siapkan(); } catch { if (ini === aliran) kabar(GAGAL); return; }
    rata = null;
    while (ini === aliran) {
      if (!document.hidden && video.videoWidth) { kotak(video, video.videoWidth, video.videoHeight); let peluang: Float32Array; try { ({ peluang } = await tebak(foto)); } catch { if (ini === aliran) kabar(GAGAL); return; } if (ini !== aliran) return; rata = rata ? rata.map((v, i) => v * 0.6 + peluang[i] * 0.4) : peluang; const b = baca(rata, model.batas); kabar(b.kelas === 'bukan' ? 'Cari satu daun' : b.yakin === 'rendah' ? 'Dekatkan dan tahan sebentar' : `Mungkin: ${KONDISI[b.kelas].nama.toLowerCase()}`); }
      await new Promise((r) => setTimeout(r, 220));
    }
  }
  async function pakai(sumber: CanvasImageSource, w: number, h: number) {
    const ini = ++giliran; kotak(sumber, w, h); berhenti(); akar.dataset.ada = ''; bersih(); bacaan = null; pilihCara('kondisi'); q('.sesudah').hidden = true; q('.awal').hidden = false; kabar(''); tulisRana('Kamera lagi', 'mulai'); peka.drawImage(foto, 0, 0, N, N); piksel = peka.getImageData(0, 0, N, N);
    try { await siapkan(); if (ini !== giliran) return; kabar(`Menilai ${PANDANG.length} bagian foto`); const h = await telaah(ini); if (!h) return; kabar(''); tampil(baca(h.peluang, model.batas), h.pengaruh); } catch { if (ini === giliran) kabar(GAGAL); }
  }
  async function berkas(f: Blob, pilih: number) {
    let b: ImageBitmap; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { if (pilih === pilihan) kabar('Berkas itu tidak bisa dibuka sebagai foto.'); return; }
    // Fotonya sudah tersalin ke bingkai begitu `pakai` dipanggil, jadi aslinya langsung dilepas
    const selesai = pilih === pilihan ? pakai(b, b.width, b.height) : null; b.close(); await selesai;
  }

  // --- Kondisi ---
  function tampil(b: Bacaan, p: Float32Array[]) {
    bacaan = b; pengaruh = p; const t = KONDISI[b.kelas]; const [n, kata] = YAKIN[b.yakin]; q('.awal').hidden = true; q('.sesudah').hidden = false;
    const ragu = b.yakin === 'rendah' && b.kelas !== 'bukan'; q('.nama-kondisi').textContent = ragu ? 'Belum bisa dipastikan' : t.nama; q('.yakin').dataset.n = String(n); q('.yakin b').textContent = kata;
    q('.makna').textContent = ragu ? `Tebakan terdekatnya: ${t.nama.toLowerCase()}. Potret lebih dekat, dengan cahaya rata dan satu daun saja.` : t.isi; q('.cek span').textContent = t.cek; q('[data-aksi=ke-sinyal]').hidden = q('[data-aksi=sorot]').hidden = b.kelas === 'bukan';
    q('.batang').replaceChildren(...b.urut.map(({ kelas, peluang }) => { const li = document.createElement('li'); const a = document.createElement('span'); a.textContent = KONDISI[kelas].nama; const i = document.createElement('i'); i.style.setProperty('--p', String(peluang)); const c = document.createElement('span'); c.textContent = `${Math.round(peluang * 100)}%`; li.append(a, i, c); return li; }));
    if (innerWidth < 992 && !LURING) q('.sesudah').scrollIntoView({ block: 'nearest', behavior: tenang.matches ? 'auto' : 'smooth' });
    akar.dispatchEvent(new CustomEvent('dinilai', { detail: { kelas: b.kelas, yakin: b.yakin, ragu, foto } }));
  }
  function sorot(nyala: boolean) {
    akar.toggleAttribute('data-sorot', nyala); q('[data-aksi=sorot]').setAttribute('aria-pressed', String(nyala)); l.clearRect(0, 0, N, N); if (!nyala || !bacaan) return;
    const p = pengaruh[KELAS.indexOf(bacaan.kelas)]; const s = Math.sqrt(p.length); const m = Math.max(...p); const im = new ImageData(s, s); p.forEach((v, i) => { const a = Math.max(0, v / m) ** 1.4; im.data.set([255, 225, 74, a * 235], i * 4); });
    const c = Object.assign(document.createElement('canvas'), { width: s, height: s }); c.getContext('2d')!.putImageData(im, 0, 0); l.imageSmoothingQuality = 'high'; l.drawImage(c, 0, 0, N, N);
  }

  // --- Sinyal ---
  let piksel: ImageData | null = null; let peta: Peta | null = null; let mulai = -1; let ujung = -1; let jarak: Float32Array | null = null; let skala = 1; let bingkai = 0; let r: Rangsang = 'es';
  const bersih = () => { cancelAnimationFrame(bingkai); peta = jarak = null; mulai = ujung = -1; elektroda.hidden = rangsangTitik.hidden = true; elektroda.classList.remove('kena'); l.clearRect(0, 0, N, N); q('.ramalan').hidden = true; akar.removeAttribute('data-sorot'); q('[data-aksi=sorot]').setAttribute('aria-pressed', 'false'); };
  const taruh = (el: HTMLElement, i: number) => { el.hidden = false; el.style.left = `${(((i % N) + 0.5) / N) * 100}%`; el.style.top = `${((Math.floor(i / N) + 0.5) / N) * 100}%`; };
  function pilihCara(c: 'kondisi' | 'sinyal') {
    akar.dataset.cara = c; akar.querySelectorAll<HTMLInputElement>('[name=cara]').forEach((x) => (x.checked = x.value === c)); q('.kartu.kondisi').hidden = c !== 'kondisi'; q('.kartu.sinyal').hidden = c !== 'sinyal'; cancelAnimationFrame(bingkai); l.clearRect(0, 0, N, N);
    if (c === 'sinyal') { sorot(false); if (mulai < 0) otomatis(); else putar(); } else if (akar.dataset.ada !== undefined) kabar('');
  }
  /** Mulai dari daun yang paling dekat ke tengah foto, supaya contohnya langsung terlihat. */
  function otomatis() { for (const [x, y] of [[0, 0], [0, -40], [0, 40], [-40, 0], [40, 0], [-40, -40], [40, 40], [-40, 40], [40, -40]]) if (rangsang(N / 2 + x, N / 2 + y)) return; kabar('Ketuk daunnya'); }
  function rangsang(x: number, y: number): boolean {
    if (!piksel) return false; const p = tandaiDaun({ data: piksel.data, lebar: N, tinggi: N }, x, y); if (!p) { kabar('Titik itu tidak tampak seperti daun. Ketuk bagian yang hijau.'); return false; }
    peta = p; const i = Math.round(y) * N + Math.round(x); mulai = p[i] === 1 ? i : dekat(i); const a = terjauh(jarakDaun(p, N, N, mulai, true)); skala = Math.max(...[...jarakDaun(p, N, N, a, true)].filter(Number.isFinite)); kabar(''); hitung(true); return true;
  }
  function dekat(i: number) { let t = -1; let m = Infinity; peta!.forEach((v, j) => { if (v !== 1) return; const d = Math.hypot((j % N) - (i % N), Math.floor(j / N) - Math.floor(i / N)); if (d < m) { m = d; t = j; } }); return t; }
  const mm = (px: number) => (px / skala) * Number(q<HTMLInputElement>('[name=panjang]').value) * 10;
  function hitung(ujungBaru = false) {
    if (!peta || mulai < 0) return; jarak = jarakDaun(peta, N, N, mulai, r === 'luka');
    if (ujungBaru || ujung < 0) { const jauh = terjauh(jarak); let t = jauh; let m = -1; const sasar = jarak[jauh] * 0.82; jarak.forEach((d, i) => { if (!Number.isFinite(d)) return; let isi = 0; for (const [a, b] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) isi += +((peta![i + a + b * N] ?? 0) === 1); const v = isi - Math.abs(d - sasar) / 6; if (v > m) { m = v; t = i; } }); ujung = t; }
    taruh(rangsangTitik, mulai); taruh(elektroda, ujung); q('.ramalan').hidden = false; putar();
  }
  function putar() {
    if (!jarak || !peta) return; cancelAnimationFrame(bingkai); elektroda.classList.remove('kena'); const T = new Float32Array(jarak.length); let akhir = 0; jarak.forEach((d, i) => { T[i] = Number.isFinite(d) ? tiba(r, mm(d)) : Infinity; if (Number.isFinite(T[i])) akhir = Math.max(akhir, T[i]); });
    const jauh = mm(jarak[ujung]); const t1 = T[ujung]; const sampai = Number.isFinite(t1); const [a, b] = kisaranTiba(r, jauh); const mati = bagianMati(peta); const tb = q('.tiba');
    if (sampai) { const n = document.createElement('b'); n.textContent = lamanya(t1); tb.replaceChildren('Sinyal diperkirakan tiba di elektroda dalam ', n); } else tb.textContent = 'Sinyalnya diperkirakan tidak sampai ke elektroda.';
    akar.toggleAttribute('data-chip-atas', ujung > N * N * 0.6); if (innerWidth < 992) kabar(sampai ? `Tiba dalam ${lamanya(t1)}` : 'Tidak sampai ke elektroda');
    q('.catatan').textContent = [sampai ? `Jaraknya ${(jauh / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })} cm lewat jaringan daun. Antarjenis tanaman, waktunya bisa dari ${lamanya(a)} sampai ${lamanya(b)}. Jeda sebelum sinyalnya terbentuk tidak dihitung.` : 'Jalurnya terputus jaringan mati atau tepi daun.', mati > 0.02 ? (r === 'es' ? `Sekitar ${Math.round(mati * 100)}% daun ini tampak mati, dan potensial aksi harus memutarinya.` : `Sekitar ${Math.round(mati * 100)}% daun ini tampak mati, tetapi sinyal luka bisa menembusnya.`) : '', latarIkut(peta, N, N) ? 'Latar di belakang daun ikut terbaca. Hasilnya lebih tepat bila satu daun difoto di depan latar polos.' : ''].join(' ');
    const X = (sampai ? t1 : akhir) + (r === 'es' ? 14 : 60); let d = ''; for (let i = 0; i <= 200; i++) { const t = (X * i) / 200; d += `${i ? 'L' : 'M'}${i * 5} ${(60 + bentuk(r, sampai ? t - t1 : -1) * 220).toFixed(1)}`; } const jejak = q('.jejak') as unknown as SVGPathElement; jejak.setAttribute('d', d);
    const im = new ImageData(N, N); const w = r === 'es' ? [255, 225, 74] : [255, 138, 61]; const lebar = Math.max(akhir * 0.05, 0.05); const lama = tenang.matches ? 0 : 3400; const ekor = r === 'es' ? akhir * 0.22 : akhir * 0.9; const tepi = new Uint8Array(N * N); for (let i = 0; i < tepi.length; i++) if (peta[i]) tepi[i] = +[1, -1, N, -N].some((o) => !peta![i + o]);
    const gambar = (t: number) => { for (let i = 0; i < T.length; i++) { if (!peta![i]) continue; const s = t - T[i]; const depan = Math.exp(-((s / lebar) ** 2)); const e = s > 0 ? Math.exp(-s / ekor) * 0.55 : 0; const v = Number.isFinite(T[i]) ? Math.min(1, depan + e) : 0; const c = depan * 0.65; im.data[i * 4] = w[0] + (255 - w[0]) * c; im.data[i * 4 + 1] = w[1] + (255 - w[1]) * c; im.data[i * 4 + 2] = w[2] + (255 - w[2]) * c; im.data[i * 4 + 3] = Math.max(v * 255, tepi[i] ? 120 : 14); } l.putImageData(im, 0, 0); };
    if (!lama) { gambar(sampai ? t1 : akhir); jejak.style.setProperty('--t', '1'); elektroda.classList.toggle('kena', sampai); return; }
    const t0 = performance.now(); const total = akhir * 1.25; const satu = (kini: number) => { const f = Math.min(1, (kini - t0) / lama); const t = f * total; gambar(t); if (sampai && t >= t1) elektroda.classList.add('kena'); jejak.style.setProperty('--t', String(t < t1 ? t / X : t1 / X + ((f - t1 / total) / (1 - t1 / total)) * (1 - t1 / X))); if (f < 1) bingkai = requestAnimationFrame(satu); }; bingkai = requestAnimationFrame(satu);
  }

  // --- Kendali ---
  const AKSI: Record<string, () => void> = { mulai: () => nyala(), ambil: () => { pilihan++; pakai(video, video.videoWidth, video.videoHeight); }, balik: () => { arah = arah === 'user' ? 'environment' : 'user'; nyala(); }, 'ke-sinyal': () => { pilihCara('sinyal'); keFoto(); }, sorot: () => { sorot(!akar.hasAttribute('data-sorot')); if (akar.hasAttribute('data-sorot')) keFoto(); }, ulang: () => { putar(); keFoto(); } };
  akar.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-aksi],[data-foto]'); if (!b) return; if (b.dataset.foto) { q<HTMLInputElement>('[name=panjang]').value = b.dataset.panjang!; tulisPanjang(); const pilih = ++pilihan; fetch(b.dataset.foto).then((x) => { if (!x.ok) throw new Error(String(x.status)); return x.blob(); }).then((x) => berkas(x, pilih), () => { if (pilih === pilihan) kabar(`Foto contoh gagal dimuat. ${COBA}`); }); } else AKSI[b.dataset.aksi!]?.(); });
  q<HTMLInputElement>('input[type=file]').addEventListener('change', (e) => { const m = e.target as HTMLInputElement; if (m.files?.[0]) berkas(m.files[0], ++pilihan); m.value = ''; });
  const tulisPanjang = () => { q<HTMLOutputElement>('.geseran output').textContent = `${q<HTMLInputElement>('[name=panjang]').value} cm`; };
  q('[name=panjang]').addEventListener('input', () => { tulisPanjang(); if (mulai >= 0) putar(); });
  akar.addEventListener('change', (e) => { const m = e.target as HTMLInputElement; if (m.name === 'cara') pilihCara(m.value as 'kondisi'); if (m.name === 'rangsang-foto') { r = m.value as Rangsang; akar.dataset.rangsang = r; q('.s-es').hidden = r !== 'es'; q('.s-luka').hidden = r !== 'luka'; hitung(); keFoto(); } });
  const posisi = (e: PointerEvent) => { const b = foto.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * N, ((e.clientY - b.top) / b.height) * N]; };
  foto.addEventListener('click', (e) => { if (akar.dataset.cara === 'sinyal') { const [x, y] = posisi(e as PointerEvent); rangsang(x, y); } });
  const pindah = (x: number, y: number) => { const i = Math.round(Math.min(N - 1, Math.max(0, y))) * N + Math.round(Math.min(N - 1, Math.max(0, x))); if (peta?.[i] !== 1) return; ujung = i; taruh(elektroda, i); };
  elektroda.addEventListener('pointerdown', (e) => { elektroda.setPointerCapture(e.pointerId); cancelAnimationFrame(bingkai); }); elektroda.addEventListener('pointermove', (e) => { if (elektroda.hasPointerCapture(e.pointerId)) pindah(...(posisi(e) as [number, number])); }); elektroda.addEventListener('pointerup', () => putar());
  elektroda.addEventListener('keydown', (e) => { const p = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (!p) return; e.preventDefault(); pindah((ujung % N) + p[0], Math.floor(ujung / N) + p[1]); putar(); });
  addEventListener('pagehide', berhenti);
  // Kamera tidak dibiarkan menyala di latar belakang. Begitu halaman terlihat lagi, ia dinyalakan ulang, kecuali pengguna sudah memilih foto.
  let tertunda = -1;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (aliran) { tertunda = pilihan; berhenti(); } }
    else if (tertunda === pilihan) { tertunda = -1; nyala(); }
  });
}
