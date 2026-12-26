# Melatih model kamera daun

Naskah di folder ini membuat empat berkas yang dipakai situs: `public/model/daun.onnx`, `public/model/kepala.bin`, `public/model/atribusi-foto.csv`, dan `src/data/model-daun.json`.

`MAP` adalah folder kerja di luar repo. Isinya:

- `foto/`, `foto2/`, `inat/`: foto latih berukuran kecil dengan nama `jenis__keadaan__label__nomor.jpg`. Keadaannya `sehat`, `bercak`, `karat`, `tepung`, `kuning`, `hama`, atau `bukan`. Naskah di `unduh/` mengisinya. Asal foto berlabel ada di `src/data/foto-latih.json`.
- `jaring/small_potong.onnx`: MobileNetV4 small dari timm, dipotong sebelum lapis klasifikasi. Keluarannya peta ciri 960×7×7.

Foto tidak disimpan di repo.

| Urutan | Naskah | Hasil |
| --- | --- | --- |
| 1 | `1_setengah.py` | Bobot float16, ukurannya separuh |
| 2 | `2_ciri.py` | Ciri tiap foto, dua pandangan |
| 3 | `5_latih.py` dengan `inat=0` | Kepala sementara, hanya dari foto berlabel |
| 4 | `4_saring.py` | Foto iNaturalist yang memang memperlihatkan daun |
| 5 | `5_latih.py` | Kepala akhir, ujian ketat, dan ujian mudah |
| 6 | `6_ekspor.py` | Tingkat yakin dan berkas untuk situs |
| 7 | `7_atribusi.py` | Nama pemotret foto iNaturalist |

Perintah lengkapnya ada di awal tiap naskah. Empat foto contoh di halaman kamera disisihkan dari latihan.

Butuh Python dengan `numpy`, `scipy`, `pillow`, `onnx`, dan `onnxruntime`. Naskah unduh memakai Node dan `sharp`, yang sudah ada di repo.

## Hasil ujian ketat

Tanaman yang diuji tidak pernah ada di latihan. Angkanya rata-rata antarkelas.

| | Sehat atau tidak | Tiga keadaan |
| --- | --- | --- |
| Versi pertama, diuji pada 27 kelompok tanaman | 79,5% | 61,4% |
| Versi ini, 27 kelompok yang sama | 81,6% | 65,0% |
| Versi ini, semua 101 kelompok | 77,3% | 59,2% |

## Yang sudah dicoba dan tidak dipakai

- **Menebak nama masalahnya.** Pada tanaman baru tepatnya hanya 32%. Naskahnya `3_latih_rinci.py`.
- **Jaringan yang lebih besar.** MobileNetV4 medium tidak lebih tepat (76,4% lawan 77,9%), padahal unduhannya jauh lebih besar.
- **Melatih ulang ujung jaringannya, bukan hanya kepalanya.** Pada satu lipatan, sehat atau tidak naik dari 74,8% ke 75,9%, tetapi tiga keadaan turun dari 62,2% ke 61,5%. Sorotan bukti di foto juga jadi lebih sulit dijelaskan.
