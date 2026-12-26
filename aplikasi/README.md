# Aplikasi Android Baca Tanaman

Isinya sama dengan situsnya, tetapi disusun ulang untuk HP: tujuh pelajaran pendek yang ditempuh selangkah demi selangkah, kamera daun, lab, dan jurnal foto daun. Semuanya bekerja tanpa internet. Aplikasi ini bahkan tidak meminta izin internet, jadi foto tidak bisa keluar dari HP.

## Memasang

1. Dari HP Android, [unduh `baca-tanaman.apk`](https://github.com/lesaullianachmadargito/baca-tanaman/releases/latest/download/baca-tanaman.apk), lalu buka berkasnya.
2. Android akan meminta izin memasang aplikasi dari peramban. Nyalakan izinnya, kembali, lalu ketuk **Instal**.
3. Play Protect mungkin bertanya karena aplikasinya belum ada di Play Store. Buka rinciannya, lalu pilih tetap instal.

Google bertahap mewajibkan pembuat aplikasi Android mendaftarkan identitasnya. Per Desember 2026, pemasangan langsung dari berkas APK belum dibatasi, tetapi perluasannya ke semua sumber dimulai Januari 2027. Aplikasi ini belum terdaftar. Kalau HP menolak memasangnya, ikuti jalan resmi yang dijelaskan di [halaman aplikasi](https://lesaullianachmadargito.github.io/baca-tanaman/aplikasi/#pasang). Pendaftarannya dilakukan pemilik aplikasi di [Android Developer Console](https://developer.android.com/developer-verification/guides).

Perlu Android 7 atau lebih baru dengan Android System WebView 114 ke atas. HP yang rutin diperbarui lewat Play Store sudah memilikinya. Kalau belum, aplikasinya menampilkan cara memperbaruinya.

## Yang hanya ada di aplikasi

| Bagian | Isinya |
| --- | --- |
| Sulur belajar | Daun di beranda membuka satu per satu setiap pelajaran selesai |
| Rasakan sinyal | Rekaman asli diubah menjadi getaran HP. Lebar denyutnya mengikuti waktu, kuatnya mengikuti jauhnya tegangan dari keadaan tenang |
| Jurnal daun | Foto daun yang sama disimpan di HP dan dibandingkan dari waktu ke waktu |
| Goyangkan HP | Daun putri malu di beranda ikut menguncup |

Getaran adalah terjemahan, bukan sensasi yang dirasakan tanaman. Skala waktunya ditulis di layar.

## Cara kerjanya

Layarnya dibangun dengan Astro, lalu dibungkus dengan [Capacitor](https://capacitorjs.com). Data, grafik, model kamera, dan sebagian besar alat diambil langsung dari folder induk, jadi perbaikan di situs ikut masuk ke aplikasi.

| Folder | Isi |
| --- | --- |
| `src/pages` | Satu berkas untuk satu layar |
| `src/lib` | Jurnal, getaran, tombol kembali, dan penyimpanan |
| `src/gaya/alat-hp.css` | Penyesuaian alat dari situs untuk layar HP |
| `android` | Proyek Android. `PerangkatPlugin.java` mengatur getaran |
| `uji` | Uji kode, dan `emulator.mjs` yang memakai aplikasinya di Android tiruan |

## Membangun

Butuh Node 22.23.4 atau lebih baru, JDK 21, dan Android SDK 36. Isi `JAVA_HOME` dan `ANDROID_HOME`, lalu jalankan `npm ci` di folder induk dan di folder ini.

```sh
npm run dev               # melihat layarnya di peramban
node --test uji/*.test.ts # uji kode
node skrip/kunci.mjs      # sekali saja, membuat kunci tanda tangan di ~/.baca-tanaman
npm run apk               # hasilnya di folder hasil
```

Kuncinya tidak pernah masuk repo. Simpan salinannya: pembaruan aplikasi harus ditandatangani dengan kunci yang sama. Untuk versi baru, naikkan `version` di `package.json` serta `versionName` dan `versionCode` di `android/app/build.gradle`.

Setiap dorongan ke GitHub membangun APK percobaan, memasangnya di Android 15 dan 17 tiruan, lalu memakainya dengan ketukan sungguhan. Warna bilah sistem diperiksa juga di Android 14, dan layar untuk WebView yang terlalu lama di Android 7 dan 9. Tangkapan layarnya tersimpan di halaman Actions. APK rilis yang sudah dipadatkan dipakai dengan cara yang sama, dan ada uji khusus untuk ketukan yang datang saat beranda masih memuat 3D.
