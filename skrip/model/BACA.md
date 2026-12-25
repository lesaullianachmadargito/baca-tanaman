# Melatih model kamera daun

Naskah di folder ini membuat tiga berkas yang dipakai situs: `public/model/daun.onnx`, `public/model/kepala.bin`, dan `src/data/model-daun.json`.

`MAP` adalah folder kerja di luar repo. Isinya:

- `foto/`: foto latih berukuran kecil dengan nama `jenis__keadaan__label__nomor.jpg`. Keadaannya `sehat`, `bercak`, `karat`, `tepung`, `kuning`, `hama`, atau `bukan`. Asal fotonya ada di `src/data/foto-latih.json`. Kelas `bukan` diambil dari Open Images.
- `jaring/small_potong.onnx`: MobileNetV4 small dari timm, dipotong sebelum lapis klasifikasi. Keluarannya peta ciri 960×7×7.

Foto tidak disimpan di repo, jadi unduh sendiri dari sumbernya.

| Urutan | Naskah | Hasil |
| --- | --- | --- |
| 1 | `1_setengah.py` | Bobot float16, ukurannya separuh |
| 2 | `2_ciri.py` | Ciri tiap foto |
| 3 | `3_latih_rinci.py` | Ujian tujuh kelas. Pada jenis tanaman baru tepatnya hanya 32%, jadi nama masalahnya tidak dipakai |
| 4 | `4_latih.py` | Kepala empat kelas dan ujian ketatnya |
| 5 | `5_ekspor.py` | Tingkat yakin dan berkas untuk situs |

Empat foto contoh di halaman kamera disisihkan dari latihan.

Butuh Python dengan `numpy`, `scipy`, `pillow`, `onnx`, dan `onnxruntime`.
