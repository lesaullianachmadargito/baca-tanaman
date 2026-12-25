# Baca Tanaman

Situs belajar interaktif tentang cara membaca kesehatan tanaman lewat berbagai modalitas penginderaan. Bagian yang sudah ada: beranda dan halaman Termal.

Situs: https://lesaullianachmadargito.github.io/baca-tanaman/

## Menjalankan

```
npm install
npm run dev      # pratinjau lokal
npm run uji      # uji rumus dan kecocokan data
npm run data     # unduh data mentah dan olah ulang
```

Uji yang membandingkan hasil olahan dengan data mentah dilewati jika `data/mentah/` kosong. Jalankan `npm run data` lebih dulu untuk mengaktifkannya.

## Data

| Berkas | Asal | Lisensi | Perubahan |
|---|---|---|---|
| `public/data/pennycress.bin` | `FLIR0077.csv`, [PlantCV thermal image analysis tutorial](https://doi.org/10.5281/zenodo.10552709) | CC BY 4.0 | Dipotong ke area tanaman, dibulatkan ke 0,05 °C, ditambah nomor tanaman per piksel |
| `public/data/termal.webp` | sama | CC BY 4.0 | Diperbesar dengan interpolasi, diwarnai 21–31 °C |
| `public/data/gambar.webp` | sama | CC BY 4.0 | Bentuk daun dari ambang suhu; warna hijau digambar |
| `src/data/pennycress.json` | sama | CC BY 4.0 | Suhu rata-rata, terendah, dan tertinggi tiap tanaman tanpa piksel tepi |

Dataset tidak mencatat perlakuan tiap tanaman, jadi situs ini hanya membandingkan suhunya.
