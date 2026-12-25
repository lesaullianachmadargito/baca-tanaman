/** Kelas keluaran model, urutannya sama dengan baris di public/model/kepala.bin. */
export const KELAS = ['sehat', 'rusak', 'pudar', 'bukan'] as const;
export type Kelas = (typeof KELAS)[number];

export const KONDISI: Record<Kelas, { nama: string; isi: string; cek: string }> = {
  sehat: { nama: 'Tampak sehat', isi: 'Warnanya merata dan tidak ada kerusakan yang mencolok. Penyakit yang baru mulai belum terlihat di foto.', cek: 'Balik daunnya. Hama sering bersembunyi di sisi bawah.' },
  rusak: { nama: 'Ada jaringan rusak', isi: 'Ada bercak, bintik karat, bekas gigitan, atau bagian yang mati. Sebabnya bisa jamur, bakteri, hama, atau sengatan matahari, dan foto saja tidak bisa membedakannya.', cek: 'Foto lagi dua atau tiga hari kemudian. Kerusakan yang melebar perlu ditangani.' },
  pudar: { nama: 'Warnanya memudar', isi: 'Hijaunya menguning, belang, atau tertutup lapisan putih. Sebabnya bisa kurang hara, kelebihan air, virus, atau embun tepung.', cek: 'Usap pelan dengan jari, karena embun tepung akan terhapus. Lalu lihat daun mana yang kuning lebih dulu, yang tua atau yang muda.' },
  bukan: { nama: 'Sepertinya bukan daun', isi: 'Kamera tidak menemukan daun yang jelas di foto ini.', cek: 'Isi bingkai dengan satu daun, lalu coba lagi.' },
};

export type Yakin = 'tinggi' | 'sedang' | 'rendah';
export interface Bacaan { kelas: Kelas; peluang: number; yakin: Yakin; urut: { kelas: Kelas; peluang: number }[] }

/** Ubah peluang mentah menjadi bacaan. Batas yakin ditetapkan dari uji pada jenis tanaman yang belum pernah dilihat model. */
export function baca(peluang: ArrayLike<number>, batas: { tinggi: number; sedang: number }): Bacaan {
  const urut = KELAS.map((kelas, i) => ({ kelas, peluang: peluang[i] })).sort((a, b) => b.peluang - a.peluang);
  const [t] = urut; return { ...t, yakin: t.peluang >= batas.tinggi ? 'tinggi' : t.peluang >= batas.sedang ? 'sedang' : 'rendah', urut };
}
