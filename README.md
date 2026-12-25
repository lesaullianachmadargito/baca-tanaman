# Baca Tanaman

Media belajar interaktif tentang sinyal listrik tanaman, berbahasa Indonesia, untuk pelajar, guru, dan siapa saja yang penasaran. Dibuka di ponsel maupun komputer, tanpa akun dan tanpa pelacak.

Situs: https://lesaullianachmadargito.github.io/baca-tanaman/

## Isi

| Bab | Yang bisa dicoba |
| --- | --- |
| Beranda | Menetesi es atau mendekatkan api ke putri malu, lalu membaca tiga elektrodanya |
| Dasar | Mengubah kadar ion dan melihat tegangan sel |
| Jenis sinyal | Mencari ambang, memasang rintangan di jalur sinyal, balapan kecepatan |
| Kasus nyata | Mendorong rambut Venus flytrap, putri malu, jagung, gandum, daun yang terluka |
| Mengukur | Memilih elektroda dan alat, membedakan sinyal dari gangguan, mengukur kecepatan dengan kamera, membaca berkas CSV atau WAV |
| Pemanfaatan | Melihat bagaimana akurasi bisa menipu, memeriksa klaim, sejarah, ide penelitian |
| Latihan | Menebak jenis sinyal dari tujuh rekaman asli, istilah, dan daftar sumber |

Video, CSV, dan WAV yang dibuka di bab Mengukur diolah di perangkat pemakainya dan tidak dikirim ke mana pun.

## Aturan isi

- Kertas merah muda berarti hasil pengukuran sungguhan. Kertas putih bergaris putus berarti simulasi atau gambar penjelas.
- Warna garis menandai jenis sinyal, bukan tanamannya.
- Setiap angka harus punya sumber di `src/data/pustaka.json`. Angka dari perusahaan atau percobaan kecil disebut apa adanya.

## Menjalankan

Butuh Node 22.23.4 atau lebih baru.

```sh
npm ci
npm run dev
npm run uji
npm run build
```

Setiap dorongan ke cabang `main` menjalankan uji, membangun situs, lalu menerbitkannya ke GitHub Pages.

## Data dan lisensi

| Rekaman | Sumber | Lisensi | Perubahan |
| --- | --- | --- | --- |
| Venus flytrap, foto alat | [Burri dkk. 2020](https://doi.org/10.1371/journal.pbio.3000740) | CC BY 4.0 | Titik dikurangi, garis awal digeser ke nol, foto dipotong |
| Putri malu | [de Bakker dan Coronel 2023](https://doi.org/10.1371/journal.pone.0286103) | CC BY 4.0 | Dibaca ulang dari gambar, waktu rangsang digeser ke nol |
| Jagung | [Fromm dkk. 2013](https://doi.org/10.3389/fpls.2013.00239) | CC BY 3.0 | Dibaca ulang dari gambar |
| Gandum | [Yudina dkk. 2023](https://doi.org/10.3389/fpls.2023.1153731) | CC BY 4.0 | Dibaca ulang dari gambar, waktu rangsang digeser ke nol |
| Kacang babi | [Li dkk. 2019](https://doi.org/10.3389/fpls.2019.01407) | CC BY | Dibaca ulang dari gambar |

Pembacaan ulang gambar ada di `skrip/digitasi.mjs`, pengolahan data Venus flytrap di `skrip/olah-dionaea.py`. Keduanya butuh berkas asli dari makalahnya, yang tidak disimpan di repo ini. Titik hasil baca ulang gambar tidak seteliti data mentah.

Versi sebelumnya, tentang citra termal, tersimpan di riwayat git pada komit `0c13d97`.
