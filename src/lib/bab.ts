/** Lima perhentian jalur belajar. Dipakai beranda, kepala bab, dan tautan lanjut. */
export const BAB = [
  { slug: 'dasar', nama: 'Dasar', judul: 'Dari mana listriknya?', isi: 'Garam, membran, dan pompa mungil membuat tiap sel bertegangan.', gambar: 'sel', latar: 'langit', menit: 6, l: 720, t: 487 },
  { slug: 'jenis', nama: 'Jenis sinyal', judul: 'Empat macam sinyal', isi: 'Sentuhan, luka, hangat, dan cahaya punya bentuk masing-masing.', gambar: 'gelombang', latar: 'bunga', menit: 8, l: 594, t: 491 },
  { slug: 'kasus', nama: 'Kisah nyata', judul: 'Tanaman yang menghitung', isi: 'Venus flytrap, putri malu, jagung, dan gandum di laboratorium.', gambar: 'flytrap', latar: 'kuning', menit: 9, l: 681, t: 404 },
  { slug: 'mengukur', nama: 'Mengukur', judul: 'Menempelkan elektroda', isi: 'Cara merekam, dan cara tahu mana sinyal mana gangguan.', gambar: 'perekam', latar: 'jingga', menit: 7, l: 602, t: 478 },
  { slug: 'pemanfaatan', nama: 'Manfaat', judul: 'Lalu, buat apa?', isi: 'Yang sudah dipakai di rumah kaca, dan yang masih klaim.', gambar: 'tomat', latar: 'tunas', menit: 7, l: 617, t: 605 },
] as const;
export type SlugBab = (typeof BAB)[number]['slug'];
export type Halaman = 'beranda' | 'kamera' | 'lab' | 'kuis' | 'pustaka' | 'aplikasi' | SlugBab;
