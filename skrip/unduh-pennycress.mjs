// Mengunduh matriks suhu dari repo tutorial termal PlantCV (CC BY 4.0), DOI 10.5281/zenodo.10552709.
import { mkdir, writeFile } from 'node:fs/promises';

const tujuan = new URL('../data/mentah/pennycress/', import.meta.url);
const r = await fetch('https://raw.githubusercontent.com/danforthcenter/plantcv-tutorial-thermal/HEAD/FLIR0077.csv');
if (!r.ok) throw new Error(`HTTP ${r.status}`);
await mkdir(tujuan, { recursive: true });
await writeFile(new URL('FLIR0077.csv', tujuan), Buffer.from(await r.arrayBuffer()));
