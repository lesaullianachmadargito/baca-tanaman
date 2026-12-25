"""Mengambil potongan rekaman Venus flytrap dari S1 Data, Burri dkk. 2020 (CC BY 4.0).

Setiap potongan berisi waktu (detik, dihitung dari awal potongan), tegangan (mV, relatif
terhadap garis dasar sebelum sentuhan), dan sudut lentur rambut pemicu (radian).
Pemakaian: python skrip/olah-dionaea.py data/mentah/listrik/dionaea-s1data.xlsx src/data/rekaman/dionaea.json
"""
import json
import statistics
import sys

import openpyxl

# nama: (lembar, mulai, selesai, langkah minimum, saat perangkap menutup, jumlah potensial aksi)
POTONGAN = {
    "lemah": ("Fig 1C", 0.0, 6.0, 0.0, None, 0),
    "sedang": ("Fig 1C", 191.0, 199.0, 0.0, None, 1),
    "kuat": ("Fig 1C", 402.3, 406.37, 0.0, 404.95, 2),
    "lambat": ("Fig 4C", 0.0, 6.5, 0.0, 3.7, 2),
    "bolakbalik": ("Fig 4D", 0.0, 11.0, 0.0, 9.85, 2),
    "ditahan": ("Fig 1F", 0.0, 42.0, 0.06, None, 1),
}


def main(sumber, tujuan):
    buku = openpyxl.load_workbook(sumber, read_only=True, data_only=True)
    lembar = {}
    for nama in {p[0] for p in POTONGAN.values()}:
        lembar[nama] = [
            (b[1], b[3] or 0.0, b[7])
            for b in buku[nama].iter_rows(min_row=4, max_col=8, values_only=True)
            if isinstance(b[1], (int, float)) and b[7] is not None
        ]
    hasil = {}
    for nama, (asal, a, z, langkah, tutup, aksi) in POTONGAN.items():
        baris = [b for b in lembar[asal] if a <= b[0] <= z]
        awal_lentur = next(b[0] for b in baris if b[1] > 0.005)
        dasar = statistics.median(b[2] for b in baris if b[0] < awal_lentur - 0.02)
        simpan, terakhir = [], None
        for t, sudut, volt in baris:
            if terakhir is None or t - terakhir >= langkah:
                simpan.append((round(t - a, 3), round((volt - dasar) * 1000, 2), round(sudut, 4)))
                terakhir = t
        hasil[nama] = {
            "asal": asal,
            "t": [s[0] for s in simpan],
            "mV": [s[1] for s in simpan],
            "rad": [s[2] for s in simpan],
            "tutup": None if tutup is None else round(tutup - a, 2),
            "aksi": aksi,
        }
        print(nama, len(simpan), "titik; dasar", round(dasar * 1000, 1), "mV; min", min(hasil[nama]["mV"]), "maks sudut", max(hasil[nama]["rad"]))
    with open(tujuan, "w", encoding="utf8") as f:
        json.dump(hasil, f, separators=(",", ":"))


main(sys.argv[1], sys.argv[2])
