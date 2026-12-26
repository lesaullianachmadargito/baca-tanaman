// 39 kumpulan daun berlabel dari Project-AgML (CC BY 4.0 atau CC0), ke MAP/foto2. node skrip/model/unduh/daun_2.mjs MAP
// Aman diulang: foto yang sudah ada dilewati.
import sharp from 'sharp';
const D = process.argv[2];
import fs from 'node:fs';
sharp.concurrency(1);
sharp.cache(false);
const d = '_disease_classification';
const l = '_leaf_disease_classification';
const s = 'sehat',
  b = 'bercak',
  r = 'karat',
  t = 'tepung',
  k = 'kuning',
  h = 'hama';
const S = [
  [
    'kapas',
    `cotton${l}_bangladesh_2`,
    'raw',
    { 'Healthy Leaf': s, 'Bacterial Blight': b, 'Curl Virus': k, 'Leaf Hopper Jassids': h, 'Leaf Redding': k, 'Leaf Variegation': k },
  ],
  ['kundur', `ash_gourd${d}`, 'raw', { Healthy: s, 'Downy mildew': b, 'Leaf curl': k, 'Leaf miner': h, Aphid: h }],
  ['yute', `jute${d}`, 'default', { Fresh: s, Holed: h, Mosaic: k }],
  ['kedondong', `hog_plum${l}`, 'raw', { healthy: s, not_healthy: b }],
  [
    'kurma',
    `date_palm${l}`,
    'default',
    { 'Healthy sample': s, 'Leaf Spots': b, 'Black Scorch': b, 'Magnesium Deficiency': k, 'Potassium Deficiency': k },
  ],
  ['salam', `bay${l}`, 'default', { Healthy: s, Disease: b, 'Dry Leaf': b }],
  ['kacangpanjang', `bean_cowpea${l}`, 'default', { 'Fresh Leaf': s, 'Mosaic Virus': k, Rust: r, 'Septoria leaf spot': b, Blight: b }],
  ['sirihgading', `money_plant${d}`, 'default', { Healthy: s, 'Bacterial wilt disease': b, 'Manganese Toxicity': k }],
  ['lobak', `radish${l}`, 'default', { 'Fresh leaf': s, 'Black leaf spot': b, 'Downey mildew': b, 'Mosaic virus': k, 'flea beetle': h }],
  ['bayam', `IDDMSLD_spinach${l}`, 'default', { 'Healthy-Leaf': s, Anthracnose: b, 'Bacterial-Spot': b, 'Downy-Mildew': b, 'Pest-Damage': h }],
  ['lentil', `lentil${d}`, 'default', { Normal: s, 'Ascochyta blight': b, 'Lentil Rust': r, 'Powdery Mildew': t }],
  ['rosela', `Hibiscus_Tea${d}`, 'raw', { Healthy: s, Early_Mild_Spotting: b, Fungal_Infected: b, Senescent: k }],
  ['plum', `plum_leaf_fruit${d}`, 'raw', { 'Healthy Leaf': s, 'Insect Hole': h, Yellow: k, 'Dead Leaf': b }],
  ['belimbing', `carambola${d}`, 'raw', { 'Healthy Leaves': s, 'Insect Hole leaves': h, 'Yellow Leaves': k }],
  ['gendola', `malabar_spinach${d}`, 'raw', { healthy: s, anthracnose_leaf_spot: b, straw_mite: h }],
  ['kembangkol', `cauliflower${l}`, 'default', { Healthy: s, 'Black Rot': b, 'Insect Hole': h }],
  [
    'tomat',
    'tomato_leaf_disease',
    'default',
    { Healthy: s, 'Early Blight': b, 'Late Blight': b, 'Septoria Leaf Spot': b, 'Tomato Yellow Leaf Curl Virus': k, 'Tomato Mosaic Virus': k },
  ],
  ['bungamatahari', `sunflower${d}`, 'default', { Fresh_leaf: s, Downy_mildew: b, Leaf_scars: b }],
  [
    'okra',
    `OkraDiseaseNet${d}`,
    'default',
    { Healthy: s, 'Alternaria Leaf Spot': b, 'Cercospora Leaf Spot': b, 'Downy Mildew': b, 'Leaf curly virus': k },
  ],
  [
    'kedelai',
    `MH_SoyaHealthVision${d}_leaf`,
    'default',
    { Healthy: s, Frog_Leaf_Eye: b, Mosaic: k, Rust: r, Spectoria_Brown_Spot: b, Caterpillar_Semilooper_Pest: h },
  ],
  ['lemon', `citrusuat${d}`, 'default', { Healthy: s, Citrus_leafminer: h, Fe: k, Greasy_spot: b, HLB: k, Mg: k, Zn: k }],
  ['semangka', `watermelon${d}`, 'raw', { Healthy: s, Anthracnose: b, Downy_Mildew: b, Mosaic_Virus: k }],
  ['tin', 'fig_leaf_ficus_worm_classification', 'default', { healthy: s, infected: h }],
  ['apel', `apple${l}`, 'default', { Healthy: s, Alternaria: b, Apple_Mosaic: k }],
  ['sereh', `lemongrass${d}`, 'default', { Healthy: s, Unhealthy: b, Dried: b }],
  [
    'gaharu',
    `agarwood${l}`,
    'default',
    { Healthy: s, Anthracnose: b, 'Brown spots': b, 'Powdery mildew': t, 'Mosaic Viruses': k, 'Mealy bugs': h, 'Sooty mold': b },
  ],
  ['jagung', `maize${d}`, 'default', { Healthy: s, MLN: k, MSV: k }],
  ['tebu', `sugarcane${l}`, 'default', { Healthy: s, 'Brown Spot': b, BrownRust: r, 'Yellow Leaf': k, 'Banded Chlorosis': k }],
  ['mawar', `RoseNet${l}`, 'raw', { 'Fresh Leaf': s, 'Black Spot': b, 'Downy Mildew': b }],
  ['kopi', 'CoLeaf_nutritional_deficiency_classification', 'default', { healthy: s, 'iron-Fe': k, 'nitrogen-N': k, 'magnesium-Mg': k }],
  ['pisang', 'banana_leaf_nutrient_classification', 'raw', { Healthy: s, Potassium: k, Magnesium: k, Iron: k }],
  ['chitrak', `chitrak${l}`, 'default', { Healthy: s, Unhealthy: b, Dried: b }],
  [
    'ccmt',
    `crop_pest${d}`,
    'raw',
    {
      healthy: s,
      'red rust': r,
      'brown spot': b,
      'bacterial blight': b,
      mosaic: k,
      'green mite': k,
      'leaf miner': h,
      'streak virus': k,
      anthracnose: b,
    },
  ],
  ['mint', 'mint_leaf_classification', 'default', { Fresh: s, Spoiled: b, Dried: b }],
  ['naga', `dragonfruit${d}`, 'raw', { 'Good leaf': s, 'Bad leaf': b }],
  [
    '*',
    `plantcity${l}`,
    'raw',
    {
      apple_normal: ['apel', s],
      apple_black_spot: ['apel', b],
      apricot_normal: ['aprikot', s],
      apricot_shot_hole: ['aprikot', h],
      apricot_blight_leaf_disease: ['aprikot', b],
      bean_normal_leaf: ['kacang', s],
      bean_bean_rust_image: ['kacang', r],
      cherry_normal_leaf: ['ceri', s],
      cherry_brown_spot: ['ceri', b],
      cherry_shot_hole_disease: ['ceri', h],
      cherry_leaf_scorch: ['ceri', b],
      corn_normal_leaf: ['jagung', s],
      corn_gray_leaf_spot: ['jagung', b],
      corn_fungal_leaf: ['jagung', b],
      fig_normal_leaf: ['tin', s],
      fig_rust_leaf: ['tin', r],
      fig_brown_spot: ['tin', b],
      grape_normal_leaf: ['anggur', s],
      grape_powdery_mildew_leaf: ['anggur', t],
      grape_mites_leaf_disease: ['anggur', h],
      lokat_normal_leaf: ['lokuat', s],
      lokat_leaf_spot: ['lokuat', b],
      pear_normal_leaf: ['pir', s],
      pear_black_spot_leaf_disease: ['pir', b],
      pear_fire_blight: ['pir', b],
      tomato_healthy_leaf: ['tomat', s],
      tomato_leaf_miner: ['tomat', h],
      walnut_normal_leaf: ['kenari', s],
      walnut_blotch_leaf_disease: ['kenari', b],
      walnut_leaf_gall_mite: ['kenari', h],
      walnut_shot_hole: ['kenari', h],
      persimmons_brown_spot: ['kesemek', b],
    },
  ],
  ['~', 'medicinal_leaf_species_classification', 'raw', 24],
  ['~', 'BDMediLeaves_variety_classification', 'raw', 24],
  ['~', 'DIMPSAR_medicinal_leaf_classification', 'default', 16],
];
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const HF = 'https://datasets-server.huggingface.co/';
const ambil = async (u, ulang = 4) => {
  for (let i = 0; i < ulang; i++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(40000) });
      if (r.ok) return r;
      if (r.status < 429 && r.status !== 408) return null;
    } catch {}
    await tidur(2500 * (i + 1));
  }
  return null;
};
const satu = async ([jenis, set, cfg, peta]) => {
  const ds = `Project-AgML/${set}`;
  const info = await (await ambil(`${HF}info?dataset=${ds}&config=${cfg}`))?.json();
  const nama = info?.dataset_info?.features?.label?.names;
  if (!nama) return console.log(jenis, set, 'tanpa label');
  const hit = {};
  const daftar =
    jenis === '~'
      ? nama.map((n) => [
          n,
          n
            .toLowerCase()
            .replace(/ leaf$/, '')
            .replace(/[^a-z]+/g, ''),
          s,
          peta,
        ])
      : Object.entries(peta).map(([n, v]) => (Array.isArray(v) ? [n, v[0], v[1], v[1] === s ? 90 : 50] : [n, jenis, v, v === s ? 110 : 55]));
  for (const [label, j, kondisi, mau] of daftar) {
    const i = nama.indexOf(label);
    if (i < 0) {
      hit[label] = 'x';
      continue;
    }
    const dasar = `${HF}filter?dataset=${ds}&config=${cfg}&split=train&where=${encodeURIComponent(`"label"=${i}`)}`;
    const total = (await (await ambil(`${dasar}&offset=0&length=1`))?.json())?.num_rows_total || 0;
    const potong = Math.min(mau < 30 ? 2 : 6, Math.ceil(total / 8));
    const isi = Math.ceil(Math.min(mau, total) / Math.max(1, potong));
    let n = 0;
    for (let p = 0; p < potong; p++) {
      const q = await (await ambil(`${dasar}&offset=${Math.floor((p * total) / potong)}&length=${isi}`))?.json();
      await Promise.all(
        (q?.rows || []).map(async (x) => {
          const f = `${D}/foto2/${j}__${kondisi}__${(set.slice(0, 6) + '-' + label).replace(/\W+/g, '-')}__${x.row_idx}.jpg`;
          if (fs.existsSync(f)) return void n++;
          const g = await ambil(x.row.image.src, 2);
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
  console.log(jenis, set.slice(0, 22), JSON.stringify(hit));
};
const antre = [...S];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (antre.length) await satu(antre.shift());
  }),
);
console.log('SELESAI', fs.readdirSync(`${D}/foto2`).length);
