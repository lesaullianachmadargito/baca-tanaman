# Baca Tanaman

Media belajar interaktif tentang sinyal listrik tanaman, berbahasa Indonesia, untuk pelajar, guru, dan siapa saja yang penasaran. Dibuka di ponsel maupun komputer, tanpa akun dan tanpa pelacak.

Situs: https://lesaullianachmadargito.github.io/baca-tanaman/

Aplikasi Android, bekerja tanpa internet: [unduh APK](https://github.com/lesaullianachmadargito/baca-tanaman/releases/latest/download/baca-tanaman.apk), [cara memasang](https://lesaullianachmadargito.github.io/baca-tanaman/aplikasi/). Kodenya ada di [`aplikasi`](aplikasi/README.md).

## Isi

| Halaman | Yang bisa dicoba |
| --- | --- |
| Beranda | Menetesi es atau mendekatkan api ke putri malu 3D, lalu melihat denyutnya berjalan |
| Kamera | Memotret daun, membaca tebakan kondisinya, lalu mensimulasikan jalan sinyal listrik di daun itu |
| Belajar, lima bab | Tegangan sel, empat macam sinyal, kisah nyata, cara merekam, dan pemanfaatannya |
| Lab | Mengukur kecepatan sinyal dari video, memilah sinyal dari gangguan, membaca berkas CSV atau WAV |
| Kuis | Menebak jenis sinyal dari tujuh rekaman asli |
| Pustaka | Istilah, sumber, dan lisensi |

Foto, video, CSV, dan WAV diolah di perangkat pemakainya dan tidak dikirim ke mana pun.

## Aturan tampilan dan isi

- Yang timbul bisa ditekan. Yang datar hanya dibaca.
- Label **Rekaman asli** berarti hasil pengukuran sungguhan. **Simulasi** berarti dihitung atau digambar.
- Warna garis menandai jenis sinyal, bukan tanamannya.
- Penjelasan singkat selalu tampak. Mode **Ahli** membuka semua penjelasan dalam, menambah baris angka dan istilah Inggris, dan menuliskan nama penulis sumbernya. Mode **Santai** menyembunyikannya.
- Istilah yang asing bergaris titik-titik. Ketuk untuk melihat artinya. Daftarnya satu, di `src/lib/istilah.ts`.
- Tombol **Kenapa …?** menjawab pertanyaan yang wajar muncul dari pembaca awam, dan hanya dipasang di bagian yang memang membingungkan.
- Setiap angka harus punya sumber di `src/data/pustaka.json`. Angka dari perusahaan atau percobaan kecil disebut apa adanya.

## Kamera daun

Model memakai ciri dari MobileNetV4 (timm, Apache 2.0) dan satu lapis linear yang dilatih untuk situs ini dengan 29.820 foto: daun berlabel dari 101 kelompok tanaman, daun dari 2.345 jenis tumbuhan di iNaturalist, dan benda sehari-hari. Keluarannya empat: tampak sehat, ada jaringan rusak, warnanya memudar, atau bukan daun. Foto yang dipotret dinilai dari enam potongan, lalu digabung. Ketepatannya ada di `src/data/model-daun.json` dan tampil di halaman kamera. Angka utamanya dari ujian ketat, yaitu tanaman yang dipakai menguji tidak pernah ikut dilatihkan. Cara melatihnya ada di `skrip/model/BACA.md`.

Model ini alat belajar, bukan alat diagnosis. Simulasi sinyalnya dihitung dari bentuk daun di foto dan kecepatan sinyal di penelitian, karena kamera tidak bisa melihat listrik.

## Menjalankan

Butuh Node 22.23.4 atau lebih baru.

```sh
npm ci
npm run dev
npm run uji
npm run build
```

Setelah memasang atau mencopot paket di Windows, jalankan `npx npm@latest ci --dry-run --os=linux --cpu=x64 --libc=glibc`. npm di Windows kadang membuang paket `@emnapi` dari lockfile, dan pembangunan di GitHub jadi gagal.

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

Foto daun berlabel untuk melatih model berlisensi CC BY 4.0 atau CC0, daftarnya di `src/data/foto-latih.json`. Foto daun lain dari iNaturalist, CC BY atau CC0, dengan nama pemotretnya di `public/model/atribusi-foto.csv`. Foto benda sehari-hari dari Open Images, CC BY 2.0. Benda 3D yang bergerak dibuat dengan kode di `src/lib/tiga/`. Gambar diamnya dirender dengan Blender dari naskah di `skrip/render/`.

Versi sebelumnya, tentang citra termal, tersimpan di riwayat git pada komit `0c13d97`.
