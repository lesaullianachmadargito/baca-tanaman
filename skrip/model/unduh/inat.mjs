// Foto daun CC0 atau CC BY dari iNaturalist, ribuan jenis, ke MAP/inat. node skrip/model/unduh/inat.mjs MAP
// Satu permintaan API tiap 1,1 detik, sesuai anjuran iNaturalist.
import sharp from 'sharp';
import fs from 'node:fs';
const D = process.argv[2];
sharp.concurrency(1);
sharp.cache(false);
const H = { headers: { 'User-Agent': 'edu-leaf-research/1.0' } };
const tidur = (m) => new Promise((r) => setTimeout(r, m));
let akhir = 0;
const api = async (u) => {
  for (let k = 0; k < 4; k++) {
    const t = akhir + 1100 - Date.now();
    if (t > 0) await tidur(t);
    akhir = Date.now();
    try {
      const r = await fetch('https://api.inaturalist.org/v1/' + u, { ...H, signal: AbortSignal.timeout(30000) });
      if (r.ok) return r.json();
      if (r.status === 429) await tidur(20000);
    } catch {}
    await tidur(2000 * (k + 1));
  }
  return null;
};
const DASAR = 'photo_license=cc0,cc-by&photos=true&per_page=';
// [nama, keadaan, saringan, jumlah, terbanyak per jenis]
const S = [
  ['daunhijau', 'sehat', 'taxon_id=47126&term_id=36&term_value_id=38&quality_grade=research', 5200, 2],
  ['daunwarna', 'kuning', 'taxon_id=47126&term_id=36&term_value_id=39&quality_grade=research', 1500, 4],
  ['karat', 'karat', 'taxon_id=69968', 1300, 25],
  ['tepung', 'tepung', 'taxon_id=55525', 1300, 40],
  ['downy', 'bercak', 'taxon_id=52598', 260, 40],
  ['ter', 'bercak', 'taxon_id=130943', 300, 60],
  ['taphrina', 'bercak', 'taxon_id=192645', 260, 60],
  ['exobasidium', 'bercak', 'taxon_id=130026', 220, 60],
  ['phyllosticta', 'bercak', 'taxon_id=319634', 350, 40],
  ['myco', 'bercak', 'taxon_id=153031', 900, 30],
  ['septoria', 'bercak', 'taxon_id=327977', 200, 40],
  ['cercospora', 'bercak', 'taxon_id=327955', 200, 40],
  ['diplocarpon', 'bercak', 'taxon_id=354899', 200, 100],
  ['colleto', 'bercak', 'taxon_id=323958', 160, 40],
  ['ganggang', 'bercak', 'taxon_id=374578', 220, 100],
  ['albugo', 'bercak', 'taxon_id=59967', 160, 60],
  ['potyvirus', 'kuning', 'taxon_id=322788', 300, 60],
  ['liang', 'hama', 'term_id=22&term_value_id=32', 1500, 20],
  ['puru', 'hama', 'taxon_id=55584', 600, 25],
];
const buku = `${D}/inat.jsonl`;
const ada = new Set(
  fs.existsSync(buku)
    ? fs
        .readFileSync(buku, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((b) => JSON.parse(b).f)
    : [],
);
const antre = [];
let selesai = false;
let n = ada.size;
const unduh = async () => {
  while (!selesai || antre.length) {
    const x = antre.shift();
    if (!x) {
      await tidur(200);
      continue;
    }
    for (let k = 0; k < 3; k++)
      try {
        const r = await fetch(x.u, { ...H, signal: AbortSignal.timeout(30000) });
        if (!r.ok) break;
        await sharp(Buffer.from(await r.arrayBuffer()))
          .rotate()
          .resize(288, 288, { fit: 'outside', withoutEnlargement: true })
          .jpeg({ quality: 90 })
          .toFile(`${D}/inat/${x.m.f}`);
        fs.appendFileSync(buku, JSON.stringify(x.m) + '\n');
        if (++n % 500 === 0) console.log(n);
        break;
      } catch {
        await tidur(1500);
      }
  }
};
const pekerja = Array.from({ length: 7 }, unduh);
for (const [nama, k, q, mau, per] of S) {
  const punya = [...ada].filter((f) => f.startsWith(nama + '__')).length;
  const jenis = {};
  const lihat = new Set();
  let dapat = punya;
  if (dapat >= mau) continue;
  const total = (await api(`observations?${q}&${DASAR}0`))?.total_results || 0;
  const bawah = (await api(`observations?${q}&${DASAR}1&order_by=id&order=asc`))?.results[0]?.id || 0;
  const atas = (await api(`observations?${q}&${DASAR}1&order_by=id&order=desc`))?.results[0]?.id || 0;
  const lbr = mau > 1000 ? 60 : 100;
  for (let k2 = 0; k2 < 260 && dapat < mau; k2++) {
    const a = Math.floor(bawah + Math.random() * (atas - bawah));
    const j = await api(
      `observations?${q}&${DASAR}${lbr}&order_by=id&order=asc&id_above=${total < mau * 3 ? (k2 ? lihat.max || bawah : bawah - 1) : a}`,
    );
    const R = j?.results || [];
    if (!R.length) break;
    lihat.max = R.at(-1).id;
    for (const o of R) {
      if (dapat >= mau || lihat.has(o.id)) continue;
      lihat.add(o.id);
      const p = o.photos?.[0];
      const t = o.taxon;
      if (!p || !t || !/^cc(0|-by)$/.test(p.license_code || '')) continue;
      const s = t.name.split(' ').slice(0, 2).join(' ');
      if ((jenis[s] || 0) >= per) continue;
      const f = `${nama}__${k}__${t.name.replace(/\W+/g, '-').slice(0, 40)}__${o.id}.jpg`;
      if (ada.has(f)) continue;
      jenis[s] = (jenis[s] || 0) + 1;
      dapat++;
      ada.add(f);
      antre.push({
        u: p.url.replace('/square.', '/medium.'),
        m: { f, o: o.id, p: p.id, l: p.license_code, oleh: p.attribution, taxon: t.name, induk: t.ancestor_ids },
      });
    }
    while (antre.length > 400) await tidur(500);
  }
  console.log(nama, dapat, 'jenis', Object.keys(jenis).length);
}
selesai = true;
await Promise.all(pekerja);
console.log('SELESAI', n);
