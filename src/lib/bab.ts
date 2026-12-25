/** Urutan bab; dipakai navigasi, beranda, dan tautan lanjut. */
export const BAB = [
  { slug: 'dasar', nama: 'Dasar', judul: 'Dari mana listriknya', tanya: 'Kenapa sel tanaman punya tegangan, padahal tidak ada baterai?' },
  { slug: 'jenis', nama: 'Jenis sinyal', judul: 'Jenis-jenis sinyal', tanya: 'Apa bedanya sinyal karena sentuhan, luka, dan cahaya?' },
  { slug: 'kasus', nama: 'Kasus nyata', judul: 'Kasus dari tanaman sungguhan', tanya: 'Bagaimana Venus flytrap menghitung sampai dua?' },
  { slug: 'mengukur', nama: 'Mengukur', judul: 'Merekam dan membaca', tanya: 'Bagaimana membedakan sinyal tanaman dari gangguan kabel?' },
  { slug: 'pemanfaatan', nama: 'Pemanfaatan', judul: 'Untuk apa, dan sejauh mana', tanya: 'Apa yang sudah dipakai, dan apa yang masih klaim?' },
  { slug: 'latihan', nama: 'Latihan', judul: 'Latihan dan istilah', tanya: 'Bisakah kamu menebak jenis sinyal dari rekamannya?' },
] as const;

export type SlugBab = (typeof BAB)[number]['slug'];
