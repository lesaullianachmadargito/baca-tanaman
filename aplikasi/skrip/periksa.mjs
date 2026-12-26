// Memeriksa hasil bangunan sebelum dibungkus menjadi APK: semua tautan dan gambar harus ada di dalam aplikasi, karena tidak ada internet untuk menambalnya.
import fs from 'node:fs'; import path from 'node:path';
const akar = path.resolve(import.meta.dirname, '../dist'); const salah = [];
const semua = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? semua(path.join(d, e.name)) : [path.join(d, e.name)]));
// Gambar yang hanya dipakai situs tidak perlu ikut ke dalam APK
for (const n of ['gambar/aplikasi', 'gambar/sampul.jpg']) fs.rmSync(path.join(akar, n), { recursive: true, force: true });
const berkas = semua(akar); const halaman = new Map(berkas.filter((f) => f.endsWith('.html')).map((f) => ['/' + path.relative(akar, f).replaceAll('\\', '/'), fs.readFileSync(f, 'utf8')]));
const luar = new Set();
for (const [nama, isi] of halaman) {
  for (const [, atribut, mentah] of isi.matchAll(/\s(href|src|poster|data-foto|data-ke)="([^"]*)"/g)) {
    const a = mentah.replaceAll('&amp;', '&'); if (!a || /^(data:|blob:|mailto:|\d+$)/.test(a)) continue;
    if (/^https?:/.test(a)) { luar.add(new URL(a).host); if (atribut !== 'href') salah.push(`${nama}: memuat ${a} dari internet`); continue; }
    const u = new URL(a, 'http://x' + nama); const p = decodeURIComponent(u.pathname) === '/' ? '/index.html' : decodeURIComponent(u.pathname);
    if (!fs.existsSync(path.join(akar, p)) || fs.statSync(path.join(akar, p)).isDirectory()) { salah.push(`${nama}: ${a} tidak ada`); continue; }
    if (u.hash && halaman.has(p) && !halaman.get(p).includes(`id="${decodeURIComponent(u.hash.slice(1))}"`)) salah.push(`${nama}: ${a} menunjuk bagian yang tidak ada`);
  }
  for (const m of isi.matchAll(/<img(?![^>]*\salt[\s=>])[^>]*>/g)) salah.push(`${nama}: gambar tanpa alt ${m[0].slice(0, 90)}`);
  const id = [...isi.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); for (const x of new Set(id.filter((v, i) => id.indexOf(v) !== i))) salah.push(`${nama}: id ${x} dipakai dua kali`);
  if (!/<html[^>]*lang="id"/.test(isi)) salah.push(`${nama}: bahasa halaman tidak ditulis`);
}
if (salah.length) { console.error(salah.join('\n')); process.exit(1); }
console.log(`${halaman.size} layar diperiksa, semua tautan dan gambarnya ada. ${(berkas.reduce((a, f) => a + fs.statSync(f).size, 0) / 1048576).toFixed(1)} MB, ${luar.size} situs luar hanya sebagai tautan sumber.`);
