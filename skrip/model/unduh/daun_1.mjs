// 18 kumpulan daun berlabel pertama, ke MAP/foto. node skrip/model/unduh/daun_1.mjs MAP
// PlantDoc dibaca dari daftar isi repo GitHub-nya, yang disimpan sebagai MAP/pohon.json.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
sharp.concurrency(1);
sharp.cache(false);
const D = process.argv[2];
const PER = 80;
// kondisi: sehat, bercak, karat, tepung, kuning (virus, kurang hara, keriting), hama
const S = [
  ['pisang', 'banana_leaf_disease_classification', 'default', { healthy: 'sehat', segatoka: 'bercak' }],
  [
    'cabai',
    'COLD_chili_leaf_disease_classification',
    'raw',
    { healthy: 'sehat', cercospora: 'bercak', mites_and_trips: 'hama', nutritional: 'kuning', 'powdery mildew': 'tepung' },
  ],
  [
    'durian',
    'durian_disease_classification_vietnam',
    'default',
    { Leaf_Healthy: 'sehat', Leaf_Algal: 'bercak', Leaf_Blight: 'bercak', Leaf_Colletotrichum: 'bercak' },
  ],
  ['sirih', 'betel_leaf_disease_classification_2', 'raw', { Healthy_Leaf: 'sehat', Leaf_Spot: 'bercak', Leaf_Rot: 'bercak' }],
  [
    'padi',
    'rice_disease_classification_bangladesh',
    'raw',
    { Healthy: 'sehat', 'Rice Blast': 'bercak', 'Leaf Scald': 'bercak', 'Rice Tungro': 'kuning', 'Rice Leaffolder': 'hama', Insect: 'hama' },
  ],
  ['kacang', 'bean_disease_uganda', 'default', { healthy: 'sehat', angular_leaf_spot: 'bercak', bean_rust: 'karat' }],
  [
    'kopi',
    'arabica_coffee_leaf_disease_classification',
    'default',
    { Healthy: 'sehat', Cerscospora: 'bercak', Phoma: 'bercak', Leaf_rust: 'karat', Miner: 'hama' },
  ],
  ['kunyit', 'turmeric_leaf_disease_classification', 'augmented', { Healthy_Leaf: 'sehat', Leaf_Spot: 'bercak', Blotch: 'bercak' }],
  [
    'terung',
    'eggplant_disease_classification',
    'augmented',
    {
      'Healthy Leaf': 'sehat',
      'Leaf Spot Disease': 'bercak',
      'Insect Pest Disease': 'hama',
      'Mosaic Virus Disease': 'kuning',
      'White Mold Disease': 'tepung',
    },
  ],
  ['kacangtanah', 'groundnut_leaf_disease_classification', 'default', { HEALTHY: 'sehat', 'LEAF SPOT': 'bercak', RUST: 'karat', ROSETTE: 'kuning' }],
  [
    'anggur',
    'grape_leaf_disease_classification',
    'default',
    { 'Healthy Leaves': 'sehat', 'Bacterial Leaf Spot': 'bercak', 'Downy Mildew': 'bercak', 'Powdery Mildew': 'tepung' },
  ],
  ['bawang', 'COLD_onion_leaf_disease_classification', 'raw', { healthy: 'sehat', 'purple blotch': 'bercak', 'Iris yellow virus': 'kuning' }],
  [
    'pepaya',
    'papaya_leaf_disease_classification_bangladesh',
    'augmented',
    { 'Healthy Leaf': 'sehat', 'Ring Spot': 'bercak', Mosaic: 'kuning', 'Leaf Curl': 'kuning' },
  ],
  [
    'lemon',
    'lemon_leaf_disease_classification',
    'raw',
    { 'Healthy Leaf': 'sehat', Anthracnose: 'bercak', 'Citrus Canker': 'bercak', 'Deficiency Leaf': 'kuning', 'Curl Virus': 'kuning' },
  ],
  [
    'teh',
    'teaLeafBD_disease_classification',
    'default',
    { 'Healthy leaf': 'sehat', 'Brown Blight': 'bercak', 'Gray Blight': 'bercak', 'Green mirid bug': 'hama', Helopeltis: 'hama' },
  ],
  [
    'kacanghijau',
    'black_gram_disease_classification',
    'default',
    { Healthy: 'sehat', 'Cercospora leaf spot': 'bercak', 'Yellow Mosaic': 'kuning', Insect: 'hama' },
  ],
  [
    'kentang',
    'potato_leaf_disease_classification',
    'default',
    { Healthy: 'sehat', Fungi: 'bercak', Phytopthora: 'bercak', Pest: 'hama', Virus: 'kuning' },
  ],
];
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const ambil = async (u, ulang = 4) => {
  for (let k = 0; k < ulang; k++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(40000) });
      if (r.ok) return r;
      if (r.status < 429) return null;
    } catch {}
    await tidur(2500 * (k + 1));
  }
  return null;
};
const HF = 'https://datasets-server.huggingface.co/';
const satu = async ([jenis, set, cfg, peta]) => {
  const q = `dataset=Project-AgML/${set}&config=${cfg}&split=train`;
  const info = await (await ambil(`${HF}info?dataset=Project-AgML/${set}&config=${cfg}`))?.json();
  const nama = info?.dataset_info?.features?.label?.names;
  if (!nama) return console.log(jenis, 'tanpa label');
  const hit = {};
  for (const [label, kondisi] of Object.entries(peta)) {
    const w = encodeURIComponent(`"label"=${nama.indexOf(label)}`);
    const dasar = `${HF}filter?${q}&where=${w}`;
    const awal = await (await ambil(`${dasar}&offset=0&length=1`))?.json();
    const total = awal?.num_rows_total || 0;
    if (!total) {
      hit[label] = 0;
      continue;
    }
    // delapan potong kecil yang tersebar, supaya tidak berasal dari satu sesi foto saja
    const potong = Math.min(8, Math.ceil(total / 10));
    const isi = Math.ceil(Math.min(PER, total) / potong);
    let n = 0;
    for (let p = 0; p < potong; p++) {
      const j = await (await ambil(`${dasar}&offset=${Math.floor((p * total) / potong)}&length=${isi}`))?.json();
      await Promise.all(
        (j?.rows || []).map(async (r) => {
          const f = path.join(D, 'foto', `${jenis}__${kondisi}__${label.replace(/\W+/g, '-')}__${r.row_idx}.jpg`);
          if (fs.existsSync(f)) return void n++;
          const g = await ambil(r.row.image.src);
          if (!g) return;
          try {
            await sharp(Buffer.from(await g.arrayBuffer()))
              .rotate()
              .resize(288, 288, { fit: 'outside', withoutEnlargement: true })
              .jpeg({ quality: 90 })
              .toFile(f);
            n++;
          } catch {}
        }),
      );
    }
    hit[label] = n;
  }
  console.log(jenis, JSON.stringify(hit));
};
const plantdoc = async () => {
  const t = JSON.parse(fs.readFileSync(path.join(D, 'pohon.json'), 'utf8')).tree.filter(
    (x) => x.type === 'blob' && /^(train|test)\//.test(x.path) && x.size < 600e3,
  );
  let n = 0;
  const kon = (s) =>
    /powdery/i.test(s)
      ? 'tepung'
      : /rust/i.test(s)
        ? 'karat'
        : /virus/i.test(s)
          ? 'kuning'
          : /spider/i.test(s)
            ? null
            : /spot|blight|scab|rot|mold/i.test(s)
              ? 'bercak'
              : 'sehat';
  const antre = [...t];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (antre.length) {
        const x = antre.shift();
        const [bag, kelas] = x.path.split('/');
        const k = kon(kelas);
        if (!k) continue;
        const f = path.join(
          D,
          'foto',
          `pd-${kelas.split(' ')[0].toLowerCase().replace('_', '')}__${k}__${kelas.replace(/\W+/g, '-')}-${bag}__${x.sha.slice(0, 8)}.jpg`,
        );
        if (fs.existsSync(f)) {
          n++;
          continue;
        }
        const g = await ambil(
          'https://raw.githubusercontent.com/pratikkayal/PlantDoc-Dataset/master/' + x.path.split('/').map(encodeURIComponent).join('/'),
        );
        if (!g) continue;
        try {
          await sharp(Buffer.from(await g.arrayBuffer()))
            .rotate()
            .resize(288, 288, { fit: 'outside', withoutEnlargement: true })
            .jpeg({ quality: 90 })
            .toFile(f);
          n++;
        } catch {}
      }
    }),
  );
  console.log('plantdoc', n);
};
const lain = async () => {
  // bukan daun: foto keseharian COCO, hanya untuk melatih penolakan
  let n = 0;
  for (let o = 0; o < 5000 && n < 900; o += 500) {
    const j = await (await ambil(`${HF}rows?dataset=detection-datasets/coco&config=default&split=val&offset=${o}&length=90`))?.json();
    await Promise.all(
      (j?.rows || []).map(async (r) => {
        const nama = r.row.objects?.category || [];
        const f = path.join(D, 'foto', `lain__bukan__${nama.includes(58) ? 'tanaman' : 'coco'}__${r.row_idx}.jpg`);
        const g = await ambil(r.row.image.src);
        if (!g) return;
        try {
          await sharp(Buffer.from(await g.arrayBuffer()))
            .resize(288, 288, { fit: 'outside', withoutEnlargement: true })
            .jpeg({ quality: 88 })
            .toFile(f);
          n++;
        } catch {}
      }),
    );
  }
  console.log('lain', n);
};
const antre = [...S];
await Promise.all([
  plantdoc(),
  lain(),
  ...Array.from({ length: 3 }, async () => {
    while (antre.length) await satu(antre.shift());
  }),
]);
console.log('selesai', fs.readdirSync(path.join(D, 'foto')).length);
