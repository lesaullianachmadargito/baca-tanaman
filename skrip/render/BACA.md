# Membuat gambar

Gambar di `public/gambar/render/` dirender dengan Blender 4.5 dari naskah di folder ini. Tidak ada berkas `.blend`, semua bentuk dibangun oleh kode.

```sh
blender -b -P skrip/render/benda.py -- MAP_KELUARAN malu-sentuh,malu-jalar 36
node skrip/render/siapkan.mjs MAP_KELUARAN 860
```

Angka terakhir pada perintah pertama adalah jumlah contoh cahaya per piksel. Variabel lingkungan `PERSEN` mengatur ukuran, dan `HALUS=1` menyalakan penghalus derau.

| Berkas | Isi |
| --- | --- |
| `mainan.py` | Bahan, lampu, kamera, dan bentuk dasar |
| `benda.py` | Satu fungsi untuk tiap gambar, ditandai `@gambar` |
| `siapkan.mjs` | Memangkas, melembutkan bayangan, menulis WebP dan ukurannya ke `src/data/gambar.json` |

Kedua gambar engsel (`engsel-penuh` dan `engsel-kempis`) memakai kamera yang sama dan tidak dipangkas, supaya bisa bertukar tanpa bergeser.
