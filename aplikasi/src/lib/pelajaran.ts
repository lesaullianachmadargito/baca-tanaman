/** Tujuh pelajaran di sulur beranda. Urutannya jalan yang disarankan, tetapi semuanya boleh dibuka kapan saja. */
export const PELAJARAN = [
  { slug: 'kenalan', nama: 'Kenalan dengan putri malu', isi: 'Kenapa daunnya menguncup saat disentuh.', gambar: 'render/malu-sentuh', latar: 'bunga', menit: 4 },
  { slug: 'listrik', nama: 'Dari mana listriknya?', isi: 'Garam, selaput tipis, dan pompa kecil di tiap sel.', gambar: 'render/baterai', latar: 'langit', menit: 5 },
  { slug: 'jenis', nama: 'Empat macam sinyal', isi: 'Lihat bentuknya, lalu rasakan getarannya.', gambar: '3d/gelombang', latar: 'kuning', menit: 6 },
  { slug: 'berjalan', nama: 'Cara sinyal berjalan', isi: 'Ambang, rintangan, dan balapan tujuh sinyal.', gambar: 'render/domino', latar: 'jingga', menit: 4 },
  { slug: 'menghitung', nama: 'Tanaman yang menghitung', isi: 'Venus flytrap, jagung, gandum, dan daun yang digigit.', gambar: '3d/flytrap', latar: 'tunas', menit: 7 },
  { slug: 'mengukur', nama: 'Menempelkan elektroda', isi: 'Cara merekam, dan cara mencurigai rekaman.', gambar: '3d/perekam', latar: 'langit', menit: 5 },
  { slug: 'manfaat', nama: 'Lalu, buat apa?', isi: 'Yang sudah dipakai, dan yang masih klaim.', gambar: '3d/tomat', latar: 'bunga', menit: 6 },
] as const;
export type SlugPelajaran = (typeof PELAJARAN)[number]['slug'];

export const LAB = [
  { slug: 'rasakan', nama: 'Rasakan sinyal', isi: 'Rekaman asli menjadi getaran di tanganmu', gambar: 'render/hp-getar', latar: 'kuning', kelompok: 'Main' },
  { slug: 'tebak', nama: 'Tebak sinyalnya', isi: 'Tujuh rekaman tanpa nama', gambar: 'render/kaca-pembesar', latar: 'jingga', kelompok: 'Main' },
  { slug: 'gangguan', nama: 'Sinyal atau gangguan?', isi: 'Enam rekaman, enam keputusan', gambar: 'render/gangguan', latar: 'bunga', kelompok: 'Main' },
  { slug: 'flytrap', nama: 'Dorong rambut flytrap', isi: 'Berapa sentuhan sampai menutup?', gambar: '3d/flytrap', latar: 'tunas', kelompok: 'Main' },
  { slug: 'balapan', nama: 'Balapan sinyal', isi: 'Kecepatan sebenarnya di layarmu', gambar: 'render/malu-jalar', latar: 'langit', kelompok: 'Main' },
  { slug: 'gerak', nama: 'Ukur kecepatan sinyal', isi: 'Dari video putri malu', gambar: 'render/rekam-video', latar: 'langit', kelompok: 'Alat' },
  { slug: 'rekaman', nama: 'Baca rekamanmu', isi: 'Berkas CSV atau WAV', gambar: '3d/perekam', latar: 'tunas', kelompok: 'Alat' },
] as const;
export type SlugLab = (typeof LAB)[number]['slug'];
