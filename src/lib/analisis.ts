/**
 * Membaca berkas rekaman dan menaksir isinya dengan aturan sederhana, bukan pembelajaran mesin.
 * Semua hitungan berjalan di peramban.
 */
export type Deret = { t: number[]; v: number[] };
export interface Tabel { waktu: number[] | null; kolom: { nama: string; v: number[] }[] }
export interface Kejadian { mulai: number; puncak: number; selesai: number; tinggi: number; lama: number; jumlahPuncak: number; terbuka: boolean }
export type Dugaan = 'dengung' | 'hanyut' | 'tenang' | 'kilat' | 'aksi' | 'lambat';
export interface Hasil { laju: number; dasar: number; derau: number; ambang: number; dengung: number; kejadian: Kejadian[]; dugaan: Dugaan }

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Baca CSV dengan pemisah koma, titik koma, atau tab. Koma desimal diterima bila pemisahnya bukan koma. */
export function bacaCsv(teks: string): Tabel {
  const baris = teks.replace(/^\uFEFF/, '').split(/\r?\n/).filter((b) => b.trim());
  if (baris.length < 5) throw new Error('Berkas ini terlalu pendek. Perlu paling sedikit lima baris angka.');
  const contoh = baris[Math.min(3, baris.length - 1)];
  const pisah = contoh.includes('\t') ? '\t' : contoh.includes(';') ? ';' : ',';
  const angka = (s: string) => { const x = s.trim().replace(/^"|"$/g, ''); return x === '' ? NaN : Number(pisah === ',' ? x : x.replace(',', '.')); };
  const kepala = baris[0].split(pisah).map((s) => s.trim().replace(/^"|"$/g, ''));
  const berkepala = kepala.some((s) => Number.isNaN(angka(s)));
  const isi = baris.slice(berkepala ? 1 : 0).map((b) => b.split(pisah).map(angka)).filter((b) => b.length >= 1 && b.every((x) => !Number.isNaN(x)));
  if (isi.length < 5) throw new Error('Isinya tidak terbaca sebagai angka. Pakai dua kolom: waktu dan tegangan.');
  const lebar = Math.min(...isi.map((b) => b.length));
  const kolom = Array.from({ length: lebar }, (_, i) => ({ nama: berkepala ? kepala[i] || `Kolom ${i + 1}` : `Kolom ${i + 1}`, v: isi.map((b) => b[i]) }));
  if (lebar === 1) return { waktu: null, kolom };
  const w = kolom.shift()!;
  if (w.v.some((x, i) => i > 0 && x < w.v[i - 1])) throw new Error('Kolom pertama harus waktu yang terus naik.');
  const k = /menit|min\b/i.test(w.nama) ? 60 : /\bms\b|milidetik/i.test(w.nama) ? 0.001 : 1;
  return { waktu: w.v.map((x) => (x - w.v[0]) * k), kolom };
}

/** Baca WAV PCM 8, 16, 24, 32 bit atau float 32 bit. */
export function bacaWav(isi: ArrayBuffer): { laju: number; kanal: number[][] } {
  const d = new DataView(isi);
  const tanda = (o: number) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  if (isi.byteLength < 44 || tanda(0) !== 'RIFF' || tanda(8) !== 'WAVE') throw new Error('Berkas ini bukan WAV yang bisa dibaca.');
  let o = 12; let jenis = 1; let n = 1; let laju = 0; let bit = 16;
  while (o + 8 <= isi.byteLength) {
    const id = tanda(o); const besar = d.getUint32(o + 4, true); const awal = o + 8;
    if (id === 'fmt ') { jenis = d.getUint16(awal, true); n = d.getUint16(awal + 2, true); laju = d.getUint32(awal + 4, true); bit = d.getUint16(awal + 14, true); if (jenis === 0xfffe) jenis = d.getUint16(awal + 24, true); }
    if (id === 'data') {
      const b = bit / 8; const jumlah = Math.floor(Math.min(besar, isi.byteLength - awal) / (b * n));
      const baca = jenis === 3 ? (p: number) => d.getFloat32(p, true)
        : bit === 8 ? (p: number) => (d.getUint8(p) - 128) / 128
        : bit === 16 ? (p: number) => d.getInt16(p, true) / 32768
        : bit === 24 ? (p: number) => ((d.getUint8(p) | (d.getUint8(p + 1) << 8) | (d.getInt8(p + 2) << 16)) / 8388608)
        : (p: number) => d.getInt32(p, true) / 2147483648;
      if (!laju || !jumlah || (jenis !== 1 && jenis !== 3)) break;
      return { laju, kanal: Array.from({ length: n }, (_, k) => Array.from({ length: jumlah }, (_, i) => baca(awal + (i * n + k) * b))) };
    }
    o = awal + besar + (besar % 2);
  }
  throw new Error('Jenis WAV ini belum didukung. Simpan ulang sebagai WAV PCM 16 bit.');
}

/** Rata-rata per kotak waktu, supaya titiknya berjarak sama dan paling banyak n. */
export function ratakan({ t, v }: Deret, n = 3000): Deret {
  const akhir = t[t.length - 1];
  const m = Math.min(n, t.length);
  const lebar = akhir / m;
  const jumlah = new Array(m).fill(0); const isi = new Array(m).fill(0);
  for (let i = 0; i < t.length; i++) { const k = Math.min(m - 1, Math.floor(t[i] / lebar)); jumlah[k] += v[i]; isi[k]++; }
  const hasil: Deret = { t: [], v: [] };
  for (let k = 0; k < m; k++) { hasil.t.push((k + 0.5) * lebar); hasil.v.push(isi[k] ? jumlah[k] / isi[k] : hasil.v[k - 1] ?? v[0]); }
  return hasil;
}

/** Bagian ragam sinyal yang berada di 50 Hz, 0 sampai 1. */
export function bagian50({ t, v }: Deret): number {
  const laju = (t.length - 1) / (t[t.length - 1] - t[0]);
  if (!(laju >= 120)) return 0;
  const n = Math.min(v.length, Math.round(laju * 2));
  const rata = v.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let c = 0; let s = 0; let e = 0;
  for (let i = 0; i < n; i++) { const w = 2 * Math.PI * 50 * t[i]; const x = v[i] - rata; c += x * Math.cos(w); s += x * Math.sin(w); e += x * x; }
  return e ? Math.min(1, (2 * (c * c + s * s)) / (n * e)) : 0;
}

/** Cari penyimpangan dari garis awal. `tenang` adalah bagian awal rekaman yang dianggap belum dirangsang. */
export function analisis(asli: Deret, tenang = 0.1): Hasil {
  const laju = (asli.t.length - 1) / (asli.t[asli.t.length - 1] - asli.t[0]);
  const dengung = bagian50(asli);
  const { t, v } = ratakan(asli);
  const n = t.length;
  const awal = v.slice(0, Math.max(5, Math.round(n * tenang)));
  const dasar = median(awal);
  // Derau dari selisih titik berurutan dan sebaran di bagian tenang, diambil yang lebih besar.
  const derau = Math.max(1.4826 * median(awal.map((x) => Math.abs(x - dasar))), 1.05 * median(v.slice(1).map((x, i) => Math.abs(x - v[i]))));
  const beda = v.map((x) => x - dasar);
  const maks = Math.max(...beda.map(Math.abs));
  const ambang = Math.max(6 * derau, 0.12 * maks);
  const kejadian: Kejadian[] = [];
  const dt = t[1] - t[0];
  let i = 0;
  while (i < n) {
    if (Math.abs(beda[i]) <= ambang) { i++; continue; }
    const a = i; let b = i; let jeda = 0;
    while (i < n && jeda <= Math.max(2, n * 0.01)) { if (Math.abs(beda[i]) > ambang) { b = i; jeda = 0; } else jeda++; i++; }
    const potongan = beda.slice(a, b + 1);
    const k = potongan.reduce((m, x, j) => (Math.abs(x) > Math.abs(potongan[m]) ? j : m), 0);
    const arah = Math.sign(potongan[k]); const tinggi = potongan[k];
    // Hitung puncak: harus turun lagi paling sedikit seperempat tinggi sebelum puncak berikutnya dihitung.
    let jumlahPuncak = 0; let atas = -Infinity; let bawah = Infinity; let naik = true;
    for (const x of [...potongan, 0]) {
      const y = x * arah;
      if (naik) { atas = Math.max(atas, y); if (y < atas - Math.abs(tinggi) * 0.25) { if (atas > Math.abs(tinggi) * 0.25) jumlahPuncak++; naik = false; bawah = y; } }
      else { bawah = Math.min(bawah, y); if (y > bawah + Math.abs(tinggi) * 0.1) { naik = true; atas = y; } }
    }
    kejadian.push({ mulai: t[a], puncak: t[a + k], selesai: t[b], tinggi, lama: (b - a + 1) * dt, jumlahPuncak: Math.max(1, jumlahPuncak), terbuka: b >= n - 2 });
  }
  kejadian.sort((p, q) => Math.abs(q.tinggi) - Math.abs(p.tinggi));
  // Garis lurus yang tidak pernah kembali: hanyutan elektroda.
  const rt = t.reduce((x, y) => x + y, 0) / n; const rv = v.reduce((x, y) => x + y, 0) / n;
  let stt = 0; let stv = 0; let svv = 0;
  for (let j = 0; j < n; j++) { stt += (t[j] - rt) ** 2; stv += (t[j] - rt) * (v[j] - rv); svv += (v[j] - rv) ** 2; }
  const lurus = svv ? (stv * stv) / (stt * svv) : 0;
  const utama = kejadian[0];
  const dugaan: Dugaan = dengung > 0.4 ? 'dengung' : !utama ? 'tenang' : lurus > 0.93 ? 'hanyut' : utama.lama < 0.1 ? 'kilat' : utama.lama / utama.jumlahPuncak <= 60 ? 'aksi' : 'lambat';
  return { laju, dasar, derau, ambang, dengung, kejadian, dugaan };
}
