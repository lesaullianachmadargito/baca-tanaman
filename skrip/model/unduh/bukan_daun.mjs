// Foto Open Images (CC BY 2.0) untuk kelas "bukan daun", ke MAP/foto. node skrip/model/unduh/bukan_daun.mjs MAP
// Hanya dipakai melatih, tidak disebar ulang.
import sharp from 'sharp';
import fs from 'node:fs';
const D = process.argv[2];
sharp.concurrency(1);
sharp.cache(false);
const amb = async (u) => {
  for (let k = 0; k < 3; k++)
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(45000) });
      if (r.ok) return r;
      if (r.status === 404) return null;
    } catch {}
  return null;
};
const [kelas, label] = await Promise.all(
  [
    'https://storage.googleapis.com/openimages/v7/oidv7-class-descriptions-boxable.csv',
    'https://storage.googleapis.com/openimages/v5/validation-annotations-bbox.csv',
  ].map(async (u) => {
    const r = await amb(u);
    const t = r ? await r.text() : '';
    console.log(u.split('/').pop(), t.length);
    return t;
  }),
);
const nama = Object.fromEntries(
  kelas.split('\n').map((b) => {
    const k = b.indexOf(',');
    return [b.slice(0, k), b.slice(k + 1).trim()];
  }),
);
const per = {};
for (const b of label.split('\n').slice(1)) {
  const s = b.split(',');
  if (s.length > 3) (per[s[0]] ??= new Set()).add(nama[s[2]]);
}
const id = Object.keys(per);
const daun = /plant|flower|tree|leaf|vegetable|houseplant|flowerpot|salad|fruit/i;
const pilih = (saring, n) => {
  const p = id.filter((i) => saring([...per[i]]));
  const h = [];
  for (let k = 0; k < n && k < p.length; k++) h.push(p[Math.floor((k * p.length) / n)]);
  return h;
};
const daftar = [
  ...pilih((l) => !l.some((x) => daun.test(x)), 620).map((i) => ['benda', i]),
  ...pilih(
    (l) => l.some((x) => /^(Tree|Flower|Rose|Sunflower|Vegetable|Fruit|Salad)$/.test(x)) && !l.some((x) => /houseplant|^plant$/i.test(x)),
    280,
  ).map((i) => ['pohonbunga', i]),
];
let n = 0;
await Promise.all(
  Array.from({ length: 10 }, async () => {
    while (daftar.length) {
      const [k, i] = daftar.shift();
      const f = `${D}/foto/lain__bukan__${k}__${i}.jpg`;
      if (fs.existsSync(f)) {
        n++;
        continue;
      }
      const r = await amb(`https://open-images-dataset.s3.amazonaws.com/validation/${i}.jpg`);
      if (!r) continue;
      try {
        await sharp(Buffer.from(await r.arrayBuffer()))
          .resize(288, 288, { fit: 'outside' })
          .jpeg({ quality: 88 })
          .toFile(f);
        n++;
      } catch {}
    }
  }),
);
console.log('lain', n);
