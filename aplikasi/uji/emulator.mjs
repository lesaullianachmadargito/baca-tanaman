/**
 * Menjalankan APK debug di Android tiruan dan memakainya seperti orang: mengetuk layar, memberi izin, mengetik, menekan tombol kembali.
 * Halamannya dibaca lewat DevTools milik WebView, tetapi semua ketukan dikirim lewat Android, supaya lapisan sistemnya ikut teruji.
 * Pakai: node uji/emulator.mjs <berkas.apk> <folder hasil> [penuh|bilah|rilis|dini|pembaca|lama]
 */
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [apk, folder, cara = 'penuh'] = process.argv.slice(2); const ID = 'id.bacatanaman.app'; fs.mkdirSync(folder, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 27 }); const sh = (...a) => { try { return adb('shell', ...a).toString().trim(); } catch (e) { return `${e.stdout ?? ''}`.trim(); } };
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms)); let nomor = 0; const meleset = []; const lolos = [];
const potret = (nama) => fs.writeFileSync(path.join(folder, `${String(++nomor).padStart(2, '0')}-${nama}.png`), adb('exec-out', 'screencap', '-p'));
const cek = (nama, ya, lihat = '') => { (ya ? lolos : meleset).push(nama); console.log(ya ? '  ok   ' : 'MELESET', nama, ya ? '' : JSON.stringify(lihat)); };
const sampai = async (nama, f, batas = 30000) => { const t = Date.now(); let v; while (Date.now() - t < batas) { try { v = await f(); if (v) return v; } catch (e) { v = e.message; } await tunggu(250); } cek(nama, false, v); return null; };

// Sambungan ke halaman di dalam aplikasi. Setiap pindah layar memakai halaman yang sama, jadi soketnya cukup satu.
let geser = { x: 0, y: 0 };
/** Letak WebView di layar. Pada WebView lama, Capacitor menyisihkan bilah status di luar halaman, jadi titik nol halaman bukan titik nol layar. */
function letakHalaman() {
  const jejak = [];
  for (const b of sh('dumpsys', 'activity', `${ID}/.MainActivity`).split('\n')) {
    const m = b.match(/^(\s*)([\w.$]+)\{\S+ \S+ \S+ (-?\d+),(-?\d+)-(-?\d+),(-?\d+)/); if (!m) continue; const dalam = m[1].length; while (jejak.length && jejak.at(-1).dalam >= dalam) jejak.pop();
    const induk = jejak.at(-1) ?? { x: 0, y: 0 }; jejak.push({ dalam, x: induk.x + +m[3], y: induk.y + +m[4] }); if (m[2].endsWith('CapacitorWebView')) return { x: jejak.at(-1).x, y: jejak.at(-1).y };
  }
  return { x: 0, y: 0 };
}
const lama = []; let soket; let id = 0; const janji = new Map(); const galat = [];
async function sambung() {
  soket?.close(); janji.clear();
  const pid = await sampai('proses aplikasi hidup', () => sh('pidof', ID)); if (!pid) throw new Error('aplikasi tidak jalan'); adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid.split(' ')[0]}`);
  const t = await sampai('halaman ditemukan', async () => (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page' && x.url.startsWith('https://localhost'))); if (!t) throw new Error('halaman tidak ada');
  soket = new WebSocket(t.webSocketDebuggerUrl.replace(/ws:\/\/[^/]*/, 'ws://127.0.0.1:9333')); await new Promise((r, x) => { soket.onopen = r; soket.onerror = () => x(new Error('soket DevTools gagal')); });
  soket.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { janji.get(d.id)?.(d); janji.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') galat.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') galat.push('konsol: ' + d.params.args.map((a) => a.value ?? a.description).join(' ')); };
  await kirim('Runtime.enable', {}, 60000); geser = letakHalaman();
}
const kirim = (method, params = {}, batas = 20000) => new Promise((r, x) => { const n = ++id; const j = setTimeout(() => { janji.delete(n); x(new Error(`${method} tidak dijawab`)); }, batas); janji.set(n, (d) => { clearTimeout(j); r(d.result); }); soket.send(JSON.stringify({ id: n, method, params })); });
// Perintah yang tiba tepat saat layarnya berganti bisa hilang bersama halaman lama, jadi dicoba sekali lagi
const nilai = (kode) => kirim('Runtime.evaluate', { expression: `(async () => (${kode}))()`, awaitPromise: true, returnByValue: true }, 9000);
const js = async (kode) => { const h = await nilai(kode).catch(() => nilai(kode)); if (h.exceptionDetails) throw new Error(h.exceptionDetails.exception?.description ?? 'galat halaman'); return h.result.value; };
const ada = (s) => js(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(s)})].find((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); return !!e; })()`);
/** Mengetuk elemen lewat Android. Gagal kalau elemennya tertutup sesuatu, karena jari orang juga akan gagal. */
async function ketuk(s, teks, ulang = false) {
  const t = await sampai(`ada ${teks ?? s}`, () => js(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(s)})].find((e) => e.checkVisibility({ contentVisibilityAuto: false, visibilityProperty: true }) && e.getClientRects().length && (!${JSON.stringify(teks ?? '')} || e.textContent.includes(${JSON.stringify(teks ?? '')}))); if (!e) return null; const k0 = e.getBoundingClientRect(); if (k0.top < 60 || k0.bottom > innerHeight - 110) e.scrollIntoView({ block: 'center' }); const k = e.getBoundingClientRect(); const x = k.left + k.width / 2, y = k.top + k.height / 2; const kena = document.elementFromPoint(x, y); return { x: x * devicePixelRatio, y: y * devicePixelRatio, bebas: !!kena && (e.contains(kena) || kena.contains(e) || kena.closest('label') === e) , oleh: kena?.outerHTML?.slice(0, 90) }; })()`));
  if (!t) return false; if (!t.bebas) cek(`${teks ?? s} tidak tertutup`, false, t.oleh);
  if (!diDepan()) { cek(`aplikasi di depan saat mengetuk ${teks ?? s}`, false); sh('am', 'start', '-n', `${ID}/.MainActivity`); await tunggu(2500); }
  // Android tiruan di Actions tidak punya GPU, jadi ketukan bisa baru sampai beberapa detik kemudian. Tunggu sampai halaman benar-benar menerimanya.
  await js("(window.__ketuk = 0, addEventListener('click', () => { window.__ketuk = 1; }, { capture: true, once: true }), 1)"); const mulai = Date.now(); sh('input', 'tap', Math.round(t.x + geser.x), Math.round(t.y + geser.y));
  let sampaiKah = false; while (!sampaiKah && Date.now() - mulai < 20000) { await tunggu(120); sampaiKah = await js('window.__ketuk !== 0').catch(() => false); } if (!sampaiKah && !ulang && (await tutupKotakMacet())) return ketuk(s, teks, true); if (!sampaiKah) cek(`ketukan sampai ke ${teks ?? s}`, false); lama.push(Date.now() - mulai); await tunggu(450); return sampaiKah;
}
const kembali = async () => { sh('input', 'keyevent', '4'); await tunggu(900); };
const layar = () => js('location.pathname'); const langkah = () => js("document.querySelector('.langkah.kini')?.id ?? null"); const diDepan = () => /ResumedActivity[^\n]*id\.bacatanaman\.app/.test(sh('dumpsys', 'activity', 'activities'));
const luber = async () => { await sampai('halaman selesai dimuat', () => js("document.readyState === 'complete' && !!document.body")); return js('document.documentElement.scrollWidth - innerWidth'); };
const ui = () => { sh('uiautomator', 'dump', '/sdcard/ui.xml'); return sh('cat', '/sdcard/ui.xml'); };
const ketukSistem = async (pola) => { const m = await sampai(`tombol sistem ${pola}`, () => ui().match(new RegExp(`(?:text|resource-id)="[^"]*(?:${pola})[^"]*"[^>]*?bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`, 'i')), 12000); if (!m) return false; sh('input', 'tap', (+m[1] + +m[3]) >> 1, (+m[2] + +m[4]) >> 1); await tunggu(900); return true; };
/** Tulisan di layar beserta letaknya, dari catatan uiautomator. Tombol di halaman web bisa menyimpan namanya di text atau di content-desc. */
const bacaLayar = (xml) => [...xml.matchAll(/<node [^>]*>/g)].flatMap(([n]) => {
  const teks = [n.match(/ text="([^"]*)"/)?.[1], n.match(/ content-desc="([^"]*)"/)?.[1]].filter(Boolean).join(' ').trim(); const b = n.match(/bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"/);
  return teks && b ? [{ teks, x0: +b[1], y0: +b[2], x1: +b[3], y1: +b[4] }] : [];
});
/** Aplikasi bawaan emulator sering macet saat mesinnya sibuk, lalu kotak pesannya menutupi layar. Kotak tentang aplikasi ini sendiri dihitung sebagai kegagalan. */
async function tutupKotakMacet() {
  for (let i = 0; i < 4; i++) {
    const judul = ui().match(/text="([^"]*(?:isn.{1,6}t responding|keeps stopping|has stopped))"/)?.[1]; if (!judul) return i > 0;
    if (/Baca Tanaman/.test(judul)) { cek('aplikasi tidak macet', false, judul); return false; }
    console.log('  kotak milik emulator ditutup:', judul); const m = ui().match(/resource-id="android:id\/aerr_(?:close|wait)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/); if (!m) return false;
    sh('input', 'tap', (+m[1] + +m[3]) >> 1, (+m[2] + +m[4]) >> 1); await tunggu(3000);
  }
  return true;
}
/** Peluncur emulator kadang baru muncul sesudah aplikasi dibuka, dan mendorongnya ke belakang. Selesai kalau aplikasi tiga kali berturut-turut terlihat di depan. */
async function bukaAplikasi() {
  let depan = 0; for (let i = 0; i < 25 && depan < 3; i++) { if (diDepan()) depan++; else { depan = 0; sh('am', 'start', '-n', `${ID}/.MainActivity`); } await tunggu(1500); }
  await tutupKotakMacet(); cek('aplikasi terbuka di depan', depan >= 3);
}
const simpanLog = () => { const log = adb('logcat', '-d').toString(); if (/ANR in id\.bacatanaman/.test(log)) try { adb('root'); adb('wait-for-device'); adb('pull', '/data/anr', path.join(folder, 'anr')); } catch (e) { console.log('  jejak ANR tidak terbaca:', e.message); } fs.writeFileSync(path.join(folder, 'logcat.txt'), log.split('\n').filter((b) => /bacatanaman|Capacitor|chromium|AndroidRuntime|FATAL|ANR in|depends on provider|NodeInfoDumper|systemui.*(?:died|has died|Killing|Start proc)|(?:Killing|Start proc|died).*systemui/.test(b)).slice(-1500).join('\n')); return log; };

const api = sh('getprop', 'ro.build.version.sdk'); console.log(`Android API ${api}, WebView ${sh('dumpsys', 'package', 'com.google.android.webview').match(/versionName=(\S+)/)?.[1] ?? sh('dumpsys', 'package', 'com.android.webview').match(/versionName=(\S+)/)?.[1]}`);
for (const k of ['window_animation_scale', 'transition_animation_scale']) sh('settings', 'put', 'global', k, '0'); // Aplikasi bawaan emulator sering tidak menjawab saat mesinnya sibuk, dan kotak pesannya menutupi aplikasi ini. Macetnya aplikasi ini sendiri diperiksa lewat log.
sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); adb('logcat', '-G', '16M'); adb('logcat', '-c'); adb('install', '-r', apk);
// Ukuran layar HP murah. Tanpa GPU, layar penuh Pixel 6 terlalu berat digambar.
if (cara !== 'lama') { sh('wm', 'size', '720x1600'); sh('wm', 'density', '280'); }
// Sesaat sesudah menyala, Android masih sibuk sendiri dan semua aplikasi terasa macet
await tunggu(25000);
if (cara === 'lama') {
  // WebView di gambar Android lama tidak pernah diperbarui. Yang diuji hanya layar penjelasannya.
  sh('am', 'start', '-n', `${ID}/.MainActivity`); await tunggu(9000); potret('perbarui'); cek('aplikasi tetap terbuka', diDepan()); cek('tidak mogok', !/FATAL EXCEPTION/.test(adb('logcat', '-d').toString())); process.exit(meleset.length ? 1 : 0);
}
sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed');
/** Warna layar yang benar-benar tampil, seperempat lebar dari kiri, tepat di tepi atas dan tepi bawah. */
function tepiLayar() {
  const b = adb('exec-out', 'screencap'); const [w, h] = [b.readUInt32LE(0), b.readUInt32LE(4)]; const awal = b.length - w * h * 4;
  return [5, h - 5].map((y) => '#' + b.subarray(awal + (y * w + (w >> 2)) * 4).subarray(0, 3).toString('hex'));
}
/** Kontras tombol navigasi dengan bidang di baliknya: titik yang paling berbeda di 40 baris terbawah, tanpa garis isyarat. */
function kontrasTombol() {
  const b = adb('exec-out', 'screencap'); const [w, h] = [b.readUInt32LE(0), b.readUInt32LE(4)]; const awal = b.length - w * h * 4;
  const terang = (x, y) => { const p = awal + (y * w + x) * 4; const [r, g, a] = [0, 1, 2].map((i) => { const v = b[p + i] / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * a; };
  const dasar = terang(w >> 5, h - 45); let paling = 1; for (let y = h - 70; y < h - 20; y += 2) for (let x = w >> 3; x < w * 0.875; x += 2) { const t = terang(x, y); paling = Math.max(paling, (Math.max(t, dasar) + 0.05) / (Math.min(t, dasar) + 0.05)); }
  return +paling.toFixed(1);
}
let tombolBisaDiperiksa = false;
const cekBilah = async (nama, atas, bawah) => {
  await tunggu(1500); potret(nama.replaceAll(' ', '-')); const t = tepiLayar(); const beda = (a, b) => [1, 3, 5].some((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) > 6);
  cek(`warna bilah: ${nama}`, !beda(t[0], atas) && !beda(t[1], bawah), { tampil: t, harusnya: [atas, bawah] });
  const ikon = sh('dumpsys', 'window').match(/mLastAppearance=([^\n]*)/)?.[1] ?? ''; const gelap = (w) => [1, 3, 5].every((i) => parseInt(w.slice(i, i + 2), 16) < 128);
  if (tombolBisaDiperiksa) { const k = kontrasTombol(); cek(`tombol navigasi terlihat: ${nama}`, k >= 3, k); }
  cek(`ikon bilah terbaca: ${nama}`, /LIGHT_STATUS_BARS/.test(ikon) !== gelap(atas) && /LIGHT_NAVIGATION_BARS/.test(ikon) !== gelap(bawah), ikon);
};
const kodeWarna = { bunga: '#ffb3d1', putih: '#ffffff', malam: '#0a4a41' };
if (cara === 'rilis') {
  // APK rilis dipadatkan R8 dan tidak membuka DevTools, jadi hanya dipakai dan dibaca dari yang terlihat di layar, seperti pembaca layar.
  const bacaan = () => { sh('rm', '-f', '/sdcard/ui.xml'); return bacaLayar(ui()); };
  const terlihat = async (pola, batas = 40000) => { const v = await sampai(`terlihat "${pola}"`, () => bacaan().some((n) => new RegExp(pola, 'i').test(n.teks)), batas); if (v) cek(`terlihat "${pola}"`, true); else throw new Error(`"${pola}" tidak muncul. Yang terbaca: ${bacaan().map((n) => n.teks).join(' | ').slice(0, 500)}`); };
  const tekan = async (pola) => { const n = await sampai(`bisa ditekan "${pola}"`, () => bacaan().find((n) => new RegExp(pola, 'i').test(n.teks) && n.x1 > n.x0 && n.y1 > n.y0), 30000); if (!n) throw new Error(`"${pola}" tidak bisa ditekan`); sh('input', 'tap', (n.x0 + n.x1) >> 1, (n.y0 + n.y1) >> 1); await tunggu(1200); };
  try {
    sh('am', 'start', '-n', `${ID}/.MainActivity`); await tunggu(6000); await bukaAplikasi(); await terlihat('Coba sentuh'); potret('perkenalan');
    await tekan('^Lanjut'); await terlihat('menggerakkannya'); await tekan('^Lanjut'); await terlihat('Mau penjelasan'); await tekan('Mulai belajar'); await terlihat('Mulai dari sini'); await cekBilah('beranda rilis', kodeWarna.bunga, kodeWarna.putih);
    await tekan('Mulai dari sini'); await terlihat('Daun disentuh'); await tekan('^Lanjut'); await terlihat('Denyutnya menjalar'); await tunggu(800);
    const g = sh('dumpsys', Number(api) >= 31 ? 'vibrator_manager' : 'vibrator'); cek('getaran sampai ke sistem', g.includes(ID)); await kembali(); await terlihat('Daun disentuh'); await kembali(); await terlihat('Mulai dari sini|Lanjutkan');
    await tekan('^Kamera$'); await terlihat('Potret satu daun'); await tekan('Nyalakan kamera'); await ketukSistem('permission_allow_foreground_only|While using|allow_button'); await terlihat('Ambil foto'); await tunggu(2500); potret('kamera');
    await tekan('Ambil foto'); await terlihat('Foto lagi'); await terlihat('yakin'); potret('hasil'); await tekan('^Jurnal$|Foto lagi'); await terlihat('Potret satu daun|Ambil foto|Nyalakan kamera');
  } catch (e) { cek('jalannya uji', false, e.stack?.split('\n').slice(0, 3).join(' ')); } potret('akhir');
  fs.writeFileSync(path.join(folder, 'layar-akhir.xml'), ui()); cek('tidak mogok atau macet', !/FATAL EXCEPTION[\s\S]{0,400}bacatanaman|ANR in id\.bacatanaman/.test(simpanLog())); console.log(`\n${lolos.length} lolos, ${meleset.length} meleset`); process.exit(meleset.length ? 1 : 0);
}
if (cara === 'dini') {
  // Orang mengetuk begitu tombolnya terlihat, sering saat beranda masih memuat 3D. Setiap ketukan harus sampai. Sebelum halaman baru tergambar, Chromium memang mengabaikan sentuhan. Kejadian di halaman dicatat supaya yang hilang bisa dilacak.
  const pencatat = `(() => {
    const c = (x) => { try { const a = JSON.parse(sessionStorage.getItem('__jejak') ?? '[]'); a.push([Math.round(performance.timeOrigin + performance.now()), location.pathname.split('/').pop(), x]); sessionStorage.setItem('__jejak', JSON.stringify(a)); } catch {} };
    c('mulai');
    for (const n of ['pointerdown', 'pointerup', 'pointercancel', 'contextmenu', 'dragstart', 'click', 'pagehide', 'load', 'resize']) addEventListener(n, (e) => c(n + ' ' + (n === 'resize' ? \`\${innerWidth}x\${innerHeight}\` : e.target?.nodeName ?? '') + (/pointerdown|click/.test(n) ? \` di \${Math.round(e.clientX)},\${Math.round(e.clientY)} dari \${innerWidth}x\${innerHeight}, bilah mulai \${Math.round(document.querySelector('.bilah')?.getBoundingClientRect().top ?? -1)}\` : '')), true);
    new PerformanceObserver((d) => d.getEntries().forEach((x) => x.duration > 150 && c('sibuk ' + Math.round(x.duration) + ' ms sejak ' + Math.round(performance.timeOrigin + x.startTime)))).observe({ type: 'longtask', buffered: true });
  })()`;
  try {
    sh('am', 'start', '-n', `${ID}/.MainActivity`); await tunggu(5000); await bukaAplikasi(); await sambung(); await js("(localStorage.setItem('mulai', 'true'), localStorage.setItem('getaran', 'false'), 1)");
    const buka = async (alamat) => { await js(`(location.href = '${alamat}', 1)`); await tunggu(1500); await sampai(`${alamat} siap`, () => js(`document.readyState === 'complete' && location.pathname === '${alamat}'`)); await tunggu(2500); };
    const ukur = (s) => `(() => { const k = document.querySelector(${JSON.stringify(s)}).getBoundingClientRect(); return { x: Math.round((k.x + k.width / 2) * devicePixelRatio), y: Math.round((k.y + k.height / 2) * devicePixelRatio) }; })()`; const letak = (s) => js(ukur(s));
    await buka('/index.html'); await kirim('Page.enable'); await kirim('Page.addScriptToEvaluateOnNewDocument', { source: pencatat });
    // Emulator sesekali memulai ulang bilah sistemnya sendiri, dan tinggi halaman ikut berubah. Letak tombol diukur begitu beranda terlihat, dan percobaan yang ukurannya berubah di tengah jalan diulang.
    const coba = async (nama, dari, pergi, tombol, tujuan, jeda, baca, ulang = 0) => {
      await buka(dari); await js("(sessionStorage.removeItem('__jejak'), 1)"); await pergi(); const titik = await sampai('beranda terlihat', () => js(`location.pathname === '/index.html' && performance.getEntriesByName('first-contentful-paint').length > 0 && ${ukur(tombol)}`)); if (baca) ui(); await tunggu(jeda);
      const [t0] = sh(`date +%s%3N; input tap ${titik.x + geser.x} ${titik.y + geser.y}`).split('\n').map(Number); let v = false; for (let i = 0; i < 40 && !v; i++) { await tunggu(250); v = await js(`location.pathname === '${tujuan}'`).catch(() => false); }
      const jejak = (await js("JSON.parse(sessionStorage.getItem('__jejak') ?? '[]')")).filter((x) => x[1] !== dari.split('/').pop()).map(([t, h, x]) => `${t - t0} ${h} ${x}`); if (!v && ulang < 2 && jejak.some((x) => / resize /.test(x))) { console.log('      ukuran halaman berubah di tengah percobaan, diulang:', jejak.join('; ')); return coba(nama, dari, pergi, tombol, tujuan, jeda, baca, ulang + 1); } cek(`${nama}, jeda ${jeda} ms${baca ? ' sesudah layar dibaca' : ''}`, v, jejak); if (v) console.log('     ', jejak.filter((x) => /click|sibuk/.test(x)).slice(0, 9).join('; '));
    };
    for (const [jeda, baca] of [[0, false], [400, false], [1000, false], [2000, false], [0, true], [1000, true]]) await coba('kembali lalu Kamera', '/belajar/kenalan.html', () => sh('input', 'keyevent', '4'), 'a[href="/kamera.html"]', '/kamera.html', jeda, baca);
    for (const [jeda, baca] of [[0, false], [600, false], [1500, false], [0, true]]) await coba('perkenalan lalu Mulai', '/mulai.html', () => js("([...document.querySelectorAll('.mulai-belajar')].at(-1).click(), 1)"), '.lanjutkan', '/belajar/kenalan.html', jeda, baca);
    // Jari yang menempel lama tetap menekan tombolnya, sekali saja. Tanpa penanganan khusus, Android mengubahnya menjadi seret tautan atau menu, lalu ketukannya hilang.
    const tahan = async (nama, alamat, pilih, hasil, geserX = 0) => {
      await buka(alamat); await js(`(document.querySelector(${JSON.stringify(pilih)}).scrollIntoView({ block: 'center' }), sessionStorage.removeItem('__jejak'), 1)`); await tunggu(400); const t = await letak(pilih); const x = t.x + geser.x; const y = t.y + geser.y;
      sh('input', 'swipe', x, y, x + geserX, y, '1200'); await tunggu(2200); const jejak = (await js("JSON.parse(sessionStorage.getItem('__jejak') ?? '[]')")).map(([, h, x]) => `${h} ${x}`); const klik = jejak.filter((x) => / click /.test(x)).length; const v = await js(hasil);
      if (geserX) cek(`${nama} ditahan lalu digeser, tidak menekan`, !v && klik === 0, jejak); else cek(`${nama} ditahan 1,2 detik, menekan sekali`, v && klik === 1, jejak);
    };
    await tahan('kartu pelajaran', '/index.html', '.lanjutkan', "location.pathname === '/belajar/kenalan.html'"); await tahan('kartu pelajaran', '/index.html', '.lanjutkan', "location.pathname === '/belajar/kenalan.html'", 160); await tahan('tab Kamera', '/index.html', 'a[href="/kamera.html"]', "location.pathname === '/kamera.html'");
    await tahan('tombol Lanjut', '/belajar/kenalan.html', '.ke-depan', "document.querySelector('.langkah.kini')?.id === 'jalar'"); await tahan('pilihan Ahli', '/setelan.html', 'label:has(input[value=ahli])', "document.documentElement.dataset.tingkat === 'ahli'");
  } catch (e) { cek('jalannya uji', false, e.stack?.split('\n').slice(0, 3).join(' ')); } potret('akhir');
  cek('tidak mogok atau macet', !/FATAL EXCEPTION[\s\S]{0,400}bacatanaman|ANR in id\.bacatanaman/.test(simpanLog())); console.log(`\n${lolos.length} lolos, ${meleset.length} meleset`); process.exit(meleset.length ? 1 : 0);
}
if (cara === 'pembaca') {
  // Pembaca layar seperti TalkBack membaca daftar isi yang dikirim WebView ke Android. Isi tiap layar harus ada di sana, bukan hanya judul dan bilah bawahnya.
  // uiautomator menyalakan dan mematikan aksesibilitas pada setiap bacaan, dan sekitar 2 dari 100 kali daftarnya tertinggal walau layarnya benar. Karena itu satu dari lima bacaan boleh meleset.
  const LAYAR = [['/kamera.html', 'Potret satu daun'], ['/lab.html', 'Baca rekamanmu'], ['/setelan.html', 'Getaran'], ['/index.html', 'Sulur belajar'], ['/belajar/kenalan.html', 'putri malu']]; const terbaca = new Map(LAYAR.map(([a]) => [a, 0]));
  try {
    sh('am', 'start', '-n', `${ID}/.MainActivity`); await tunggu(5000); await bukaAplikasi(); await sambung(); await js("(localStorage.setItem('mulai', 'true'), localStorage.setItem('getaran', 'false'), 1)");
    for (let putaran = 0; putaran < 5; putaran++) for (const [alamat, isi] of LAYAR) {
      await js(`(sessionStorage.setItem('arah', '${putaran % 2 ? 'tab' : 'maju'}'), location.href = '${alamat}', 1)`); await sampai(`${alamat} terbuka`, async () => (await layar()) === alamat);
      let ada = false; for (let i = 0; i < 5 && !ada; i++) { if (i) await tunggu(700); ada = bacaLayar(ui()).some((n) => new RegExp(isi, 'i').test(n.teks)); }
      if (ada) terbaca.set(alamat, terbaca.get(alamat) + 1); else { const { nodes } = await kirim('Accessibility.getFullAXTree'); console.log(`  kosong di ${alamat} putaran ${putaran + 1}, di dalam halamannya ${nodes.some((n) => new RegExp(isi, 'i').test(n.name?.value ?? '')) ? 'ada' : 'juga tidak ada'}`); }
    }
    for (const [alamat, n] of terbaca) cek(`${alamat} terbaca pembaca layar, ${n} dari 5`, n >= 4, n);
  } catch (e) { cek('jalannya uji', false, e.stack?.split('\n').slice(0, 3).join(' ')); } potret('akhir');
  cek('tidak mogok atau macet', !/FATAL EXCEPTION[\s\S]{0,400}bacatanaman|ANR in id\.bacatanaman/.test(simpanLog())); console.log(`\n${lolos.length} lolos, ${meleset.length} meleset`); process.exit(meleset.length ? 1 : 0);
}
if (cara === 'bilah') {
  // Android 14 ke bawah menggambar bilahnya dengan cara lain. WebView di gambarnya sedikit terlalu lama, jadi APK-nya dibuat menerima WebView lama.
  try {
    sh('am', 'start', '-n', `${ID}/.MainActivity`); await tunggu(5000); await bukaAplikasi(); await sambung(); await js("(localStorage.setItem('mulai', 'true'), localStorage.setItem('getaran', 'false'), 1)");
    for (const tombol of ['threebutton', 'gestural']) {
      sh('cmd', 'overlay', 'enable-exclusive', '--category', `com.android.internal.systemui.navbar.${tombol}`); await tunggu(4000); await bukaAplikasi(); await sambung();
      // Pembanding: kamera bawaan, aplikasi gelap di HP yang temanya terang. Kalau tombolnya gelap juga di sana, emulatornya yang tidak mengikuti aplikasi.
      tombolBisaDiperiksa = false;
      if (tombol === 'threebutton') { sh('am', 'start', '-a', 'android.media.action.STILL_IMAGE_CAMERA'); await tunggu(6000); const k = kontrasTombol(); potret('pembanding-kamera'); tombolBisaDiperiksa = k >= 3; console.log(`  kontras tombol navigasi di kamera bawaan: ${k}${tombolBisaDiperiksa ? '' : ', emulator ini tidak mengikuti warna dari aplikasi'}`); await bukaAplikasi(); await sambung(); }
      const buka = async (alamat) => { await js(`(location.href = '${alamat}', 1)`); await tunggu(1500); await sampai(`${alamat} siap`, () => js("document.readyState === 'complete'")); };
      await buka('/index.html'); await cekBilah(`beranda ${tombol}`, kodeWarna.bunga, kodeWarna.putih);
      await buka('/belajar/listrik.html#rangkum'); await cekBilah(`rangkuman ${tombol}`, kodeWarna.malam, kodeWarna.malam);
      sh('cmd', 'uimode', 'night', 'yes'); await cekBilah(`rangkuman mode malam ${tombol}`, kodeWarna.malam, kodeWarna.malam); sh('cmd', 'uimode', 'night', 'no');
      await buka('/setelan.html'); await cekBilah(`setelan ${tombol}`, kodeWarna.putih, kodeWarna.putih);
    }
  } catch (e) { cek('jalannya uji', false, e.stack?.split('\n').slice(0, 3).join(' ')); potret('berhenti-di-sini'); }
  cek('tidak mogok', !/FATAL EXCEPTION[\s\S]{0,400}bacatanaman/.test(simpanLog())); console.log(`\n${lolos.length} lolos, ${meleset.length} meleset`); process.exit(meleset.length ? 1 : 0);
}
sh('am', 'start', '-n', `${ID}/.MainActivity`); for (const n of ['a', 'b', 'c']) { await tunggu(250); potret(`pembuka-${n}`); } await tunggu(3500); await bukaAplikasi();
try {
  await sambung(); await sampai('layar perkenalan', async () => (await layar()).includes('mulai')); await tunggu(1500); potret('perkenalan');
  const info = await js("({ asli: Capacitor.isNativePlatform(), plugin: Object.keys(Capacitor.Plugins), sat: getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top'), sab: getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-bottom'), lebar: innerWidth, tinggi: innerHeight, dpr: devicePixelRatio, ua: navigator.userAgent.match(/Chrome\\/\\S+/)[0], webgl: !!document.createElement('canvas').getContext('webgl2') })"); console.log(JSON.stringify(info), 'letak halaman', JSON.stringify(geser));
  cek('berjalan sebagai aplikasi asli', info.asli); cek('isi tidak tertutup bilah status', parseFloat(info.sat) + geser.y / info.dpr > 20, [info.sat, geser]); cek('halaman tidak menyisakan ruang dua kali', !(parseFloat(info.sat) > 0 && geser.y > 0), [info.sat, geser]);
  await ketuk('[data-ke="1"]'); await tunggu(500); potret('perkenalan-2'); await ketuk('[data-ke="2"]'); await tunggu(500); potret('perkenalan-3'); await ketuk('.mulai-belajar'); await sampai('beranda terbuka', async () => (await layar()).includes('index') && !(await layar()).includes('mulai')); await tunggu(2500); potret('beranda');
  // Pelajaran: maju, menjawab, mundur dengan tombol kembali
  await ketuk('.sulur a'); await sampai('pelajaran terbuka', async () => (await layar()).includes('/belajar/')); await tunggu(900); potret('pelajaran'); const l0 = await langkah(); await ketuk('.ke-depan'); await tunggu(500); const l1 = await langkah(); cek('Lanjut memindah langkah', l0 !== l1, [l0, l1]); potret('langkah-2'); await kembali(); cek('tombol kembali mundur satu langkah', (await langkah()) === l0, await langkah());
  await kembali(); await sampai('tombol kembali ke beranda', async () => (await layar()).includes('index')); 
  await js("(location.href = '/belajar/menghitung.html#flytrap', 1)"); await sampai('pelajaran flytrap', async () => (await layar()).includes('menghitung')); await tunggu(900); await js("(document.querySelectorAll('[name=dorong]')[2].click(), document.querySelector('[name=duga]').click(), 1)"); await tunggu(200); await ketuk('#lab-flytrap .kiri .tombol'); await tunggu(2500); potret('flytrap');
  // Istilah dan sumber dibuka sebagai lembar, dan tombol kembali menutup lembarnya dulu
  await js("(location.href = '/belajar/kenalan.html#engsel', 1)"); await tunggu(1500); if (await ada('.langkah.kini .arti')) { await ketuk('.langkah.kini .arti'); await tunggu(500); potret('arti-istilah'); await kembali(); cek('tombol kembali menutup lembar', (await langkah()) === 'engsel' && !(await js("!!document.querySelector(':popover-open')")), await langkah()); }
  // Getaran
  await js("(location.href = '/lab/rasakan.html', 1)"); await tunggu(1500); cek('ada tombol Rasakan', await ada('.rasakan .main button, .rasakan button')); await ketuk('.rasakan button', 'Rasakan'); await tunggu(500); potret('rasakan'); const g = sh('dumpsys', Number(api) >= 31 ? 'vibrator_manager' : 'vibrator'); const punyaKita = g.split('\n').filter((b) => b.includes(ID)).length; console.log('  kemampuan getar', JSON.stringify(await js('Capacitor.Plugins.Perangkat.kemampuan()')), '| catatan getar sistem', punyaKita); cek('getaran sampai ke sistem', punyaKita > 0, g.slice(0, 200));
  // Kamera
  await js("(location.href = '/kamera.html', 1)"); await sampai('layar kamera', async () => (await layar()).includes('kamera')); await tunggu(700); potret('kamera'); await ketuk('.rana'); await tunggu(1800); potret('izin-kamera'); await ketukSistem('permission_allow_foreground_only|While using|allow_button'); await sampai('kamera menyala', async () => (await js("document.querySelector('.rana').dataset.aksi")) === 'ambil', 25000); await tunggu(2500); potret('bidik');
  await ketuk('.rana'); await sampai('ada hasil dari kamera', () => js("!document.querySelector('.sesudah').hidden || !document.querySelector('.chip').hidden"), 90000); await tunggu(1200); potret('hasil-kamera'); console.log('  tebakan kamera tiruan:', await js("document.querySelector('.nama-kondisi').textContent || document.querySelector('.chip').textContent"));
  await js("(location.href = '/kamera.html?contoh', 1)"); await tunggu(2500); await ketuk('.contoh .deret button:nth-child(2)'); const t0 = Date.now(); await sampai('hasil foto contoh', () => js("!document.querySelector('.sesudah').hidden"), 90000); console.log(`  contoh dinilai dalam ${Date.now() - t0} ms`); await tunggu(800); potret('hasil-contoh');
  await ketuk('[data-aksi=ke-sinyal]'); await tunggu(700); await ketuk('.layar'); await tunggu(2200); potret('sinyal'); cek('ramalan sinyal muncul', !(await js("document.querySelector('.ramalan').hidden")));
  // Papan ketik tidak boleh menutupi isian
  await ketuk('.simpan'); await tunggu(700); await ketuk('[name=tanaman]'); await tunggu(1800); const papan = /mInputShown=true/.test(sh('dumpsys', 'input_method')); const kol = await js("(() => { const k = document.querySelector('[name=tanaman]').getBoundingClientRect(); const b = document.querySelector('#lembar-simpan [type=submit]').getBoundingClientRect(); return { atas: k.top, bawah: k.bottom, kirim: b.bottom, tinggi: visualViewport.height, dalam: innerHeight }; })()"); console.log('  papan ketik', papan, JSON.stringify(kol)); potret('papan-ketik'); if (papan) cek('isian terlihat di atas papan ketik', kol.atas >= 0 && kol.bawah <= kol.tinggi, kol);
  sh('input', 'text', 'Cabai%sdepan'); await tunggu(500); sh('input', 'keyevent', '66'); await tunggu(1500); cek('tersimpan lewat tombol selesai di papan ketik', (await js("document.querySelector('.simpan').textContent.trim()")) === 'Lihat di jurnal', await js("document.querySelector('.galat').textContent + '|' + document.querySelector('.simpan').textContent")); 
  await js("(document.querySelector('#lembar-simpan').matches(':popover-open') && document.querySelector('#lembar-simpan').hidePopover(), 1)"); await tunggu(700); await ketuk('.simpan'); await sampai('jurnal terbuka', async () => (await layar()).includes('jurnal')); await tunggu(1200); potret('jurnal'); await kembali(); cek('kembali ke rak jurnal', (await js("document.querySelector('.jurnal')?.dataset.layar")) === 'rak'); potret('rak'); await kembali(); await sampai('kembali ke beranda', async () => (await layar()).includes('index')); await tunggu(1200);
  // Pilih foto membuka pemilih milik Android
  await js("(location.href = '/kamera.html', 1)"); await tunggu(2500); await ketuk('.tuts label'); await tunggu(2500); potret('pilih-foto'); cek('pemilih foto terbuka', /documentsui|photopicker|providers\.media|gallery|PICK|GET_CONTENT|ChooserActivity|ResolverActivity/i.test(sh('dumpsys', 'activity', 'activities').match(/ResumedActivity[^\n]*/g)?.join(' ') ?? ''), sh('dumpsys', 'activity', 'activities').match(/ResumedActivity[^\n]*/g)); await kembali(); await tunggu(800);
  // Setelan, tingkat Ahli, dan huruf besar dari setelan HP
  await js("(location.href = '/setelan.html', 1)"); await tunggu(1500); potret('setelan'); await ketuk('label', 'Ahli'); cek('tingkat Ahli tersimpan', (await js("localStorage.getItem('tingkat')")) === 'ahli');
  for (const s of ['1.0', '1.3', '1.6']) { sh('settings', 'put', 'system', 'font_scale', s); await tunggu(1800); await sambung().catch(() => {}); for (const [n, a] of [['beranda', '/index.html'], ['pelajaran', '/belajar/jenis.html#aksi'], ['kamera', '/kamera.html'], ['setelan', '/setelan.html']]) { await js(`(location.href = '${a}?${s}${a.includes('#') ? '' : ''}'.replace(/(#\\w+)(\\?.*)/, '$2$1'), 1)`); await tunggu(1700); cek(`huruf ${s}, ${n} tidak meluber`, (await luber()) <= 0, await luber()); if (s !== '1.0') potret(`huruf-${s}-${n}`); } } sh('settings', 'put', 'system', 'font_scale', '1.0');
  // Mode gelap HP tidak boleh mengacak warna
  sh('cmd', 'uimode', 'night', 'yes'); await tunggu(2200); await sambung(); await js("(location.href = '/index.html?gelap', 1)"); await tunggu(2500); potret('mode-gelap'); sh('cmd', 'uimode', 'night', 'no'); await tunggu(1500);
  // Tombol navigasi tiga serangkai memakan ruang lebih tinggi daripada garis gerak
  sh('cmd', 'overlay', 'enable', 'com.android.internal.systemui.navbar.threebutton'); await tunggu(2500); await sambung(); potret('tiga-tombol'); console.log('  ruang bawah dengan tiga tombol:', await js("getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-bottom')"));
  // Tautan sumber keluar ke peramban HP, bukan dimuat di dalam aplikasi
  await js("(location.href = '/sumber.html', 1)"); await tunggu(1500); await ketuk('main a[href^="http"], .layar-isi a[href^="http"]'); await tunggu(2500); potret('tautan-luar'); cek('tautan luar tidak dimuat di dalam aplikasi', (await layar().catch(() => 'sumber')).includes('sumber')); if (!diDepan()) { await kembali(); sh('am', 'start', '-n', `${ID}/.MainActivity`); await tunggu(1500); }
  // Dari beranda, tombol kembali menaruh aplikasi di belakang. Dibuka lagi, isinya masih ada
  await js("(location.href = '/index.html', 1)"); await sampai('beranda siap', () => js("location.pathname.includes('index') && document.readyState === 'complete'")); await tunggu(3000); await kembali(); await sampai('tombol kembali di beranda menutup aplikasi', () => !diDepan()); await tunggu(1500); sh('am', 'kill', ID); await tunggu(600); const mulai = sh('am', 'start', '-W', '-n', `${ID}/.MainActivity`); console.log('  buka ulang:', mulai.match(/TotalTime: \d+/)?.[0], mulai.match(/LaunchState: \w+/)?.[0]); await tunggu(3500); await sambung(); cek('data masih ada setelah dibuka ulang', (await js("localStorage.getItem('mulai')")) === 'true' && /^\/(index\.html)?$/.test(await layar()), await layar()); potret('buka-ulang');
  // Pemakai awam: menelusuri satu pelajaran penuh hanya dengan mengetuk
  await js("(localStorage.setItem('tingkat', 'santai'), localStorage.removeItem('langkah'), location.href = '/belajar/listrik.html', 1)"); await tunggu(1800); const jejak = []; for (let i = 0; i < 20; i++) { const l = await langkah(); jejak.push(l); if (l === 'rangkum') break; if ((await js("document.querySelector('.langkah.kini').dataset.jenis")) === 'tebak') { await js("(document.querySelector('.langkah.kini [data-benar], .langkah.kini input[type=radio]')?.click(), 1)"); await tunggu(400); } await ketuk('.ke-depan'); await tunggu(350); } console.log('  jejak:', jejak.join(' > ')); await tunggu(1200); cek('pelajaran tamat dengan ketukan', jejak.at(-1) === 'rangkum', jejak); potret('rangkuman');
  await tutupKotakMacet(); await cekBilah('layar gelap', kodeWarna.malam, kodeWarna.malam);
  // Pembanding: Setelan milik Android dalam mode malam. Kalau tombol navigasinya gelap juga di sana, emulatornya yang salah gambar.
  sh('cmd', 'uimode', 'night', 'yes'); sh('am', 'start', '-a', 'android.settings.SETTINGS'); await tunggu(5000); potret('pembanding-setelan-android'); sh('cmd', 'uimode', 'night', 'no');
} catch (e) { cek('jalannya uji', false, e.stack?.split('\n').slice(0, 3).join(' ')); potret('berhenti-di-sini'); }
const log = simpanLog();
cek('tidak pernah mogok atau macet', !/FATAL EXCEPTION[\s\S]{0,400}bacatanaman|ANR in id\.bacatanaman/.test(log)); console.log(`  ketukan sampai dalam ${lama.sort((a, b) => a - b)[lama.length >> 1]} ms (tengah), ${lama.at(-1)} ms (terlama)`);
// Animasi pindah layar boleh batal, layarnya tetap pindah. Capacitor mencoba menulis jarak aman sebelum halamannya ada, lalu mengulanginya sendiri.
const sungguhan = galat.filter((g) => !/Error injecting safe area CSS/.test(g)); cek('tidak ada galat halaman', !sungguhan.length, [...new Set(sungguhan)].slice(0, 8)); soket?.close();
console.log(`\n${lolos.length} lolos, ${meleset.length} meleset${meleset.length ? ': ' + meleset.join('; ') : ''}`); process.exit(meleset.length ? 1 : 0);
