// Membungkus dist menjadi APK rilis yang bertanda tangan, lalu memeriksa hasilnya.
// Perlu JAVA_HOME (JDK 21) dan ANDROID_HOME. Kuncinya dibuat sekali dengan: node skrip/kunci.mjs
import { spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
const akar = path.resolve(import.meta.dirname, '..'); const android = path.join(akar, 'android'); const win = process.platform === 'win32';
const jalankan = (perintah, arg, o = {}) => { const h = spawnSync(perintah, arg, { stdio: 'inherit', shell: win, ...o }); if (h.status !== 0) { console.error(`Gagal: ${path.basename(perintah)} ${arg.join(' ')}`); process.exit(h.status || 1); } return h.stdout?.toString() ?? ''; };
if (!process.env.JAVA_HOME || !process.env.ANDROID_HOME) { console.error('Isi dulu JAVA_HOME dan ANDROID_HOME.'); process.exit(1); }
const paket = JSON.parse(fs.readFileSync(path.join(akar, 'package.json'), 'utf8')); const gradle = fs.readFileSync(path.join(android, 'app/build.gradle'), 'utf8');
if (!gradle.includes(`versionName "${paket.version}"`)) { console.error(`versionName di build.gradle belum sama dengan versi ${paket.version} di package.json.`); process.exit(1); }
jalankan(path.join(android, win ? 'gradlew.bat' : 'gradlew'), ['assembleRelease', '--console=plain', '-q'], { cwd: android });
const asal = path.join(android, 'app/build/outputs/apk/release/app-release.apk');
if (!fs.existsSync(asal)) { console.error('APK bertanda tangan tidak ada. Buat kuncinya dulu: node skrip/kunci.mjs'); process.exit(1); }
const versiAlat = fs.readdirSync(path.join(process.env.ANDROID_HOME, 'build-tools')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1); const alat = (n) => path.join(process.env.ANDROID_HOME, 'build-tools', versiAlat, n);
const petik = (s) => (win ? `"${s}"` : s);
jalankan(petik(alat(win ? 'apksigner.bat' : 'apksigner')), ['verify', petik(asal)]);
const isi = jalankan(petik(alat(win ? 'aapt2.exe' : 'aapt2')), ['dump', 'badging', petik(asal)], { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 26 });
const izin = [...isi.matchAll(/uses-permission: name='([^']+)'/g)].map((m) => m[1]);
if (izin.some((x) => /INTERNET|NETWORK/.test(x))) { console.error(`APK meminta izin jaringan: ${izin.join(', ')}`); process.exit(1); }
const hasil = path.join(akar, 'hasil'); fs.mkdirSync(hasil, { recursive: true }); const ke = path.join(hasil, `baca-tanaman-${paket.version}.apk`); fs.copyFileSync(asal, ke);
console.log(`${path.relative(akar, ke)}, ${(fs.statSync(ke).size / 1048576).toFixed(1)} MB\nIzin: ${izin.map((x) => x.split('.').at(-1)).join(', ')}\nSHA-256: ${createHash('sha256').update(fs.readFileSync(ke)).digest('hex')}`);
