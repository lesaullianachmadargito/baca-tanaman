"""Membuat semua ukuran ikon Android dari satu render daun.

Pakai: python skrip/ikon.py <ikon-daun.png>
Rendernya dibuat oleh skrip/render/benda.py di folder induk dengan nama ikon-daun.
"""
import sys
from math import hypot
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

RES = Path(__file__).resolve().parents[1] / 'android/app/src/main/res'
UKURAN = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
BUNGA, BUNGA_TUA = (255, 179, 209), (222, 98, 150)
# Peluncur boleh memotong ikon sampai lingkaran bergaris tengah 66dp. Daunnya harus utuh di dalamnya.
BIDANG, AMAN = 108, 32

daun = Image.open(sys.argv[1]).convert('RGBA')
daun = daun.crop(daun.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox())
alfa = daun.getchannel('A').resize((daun.width // 8, daun.height // 8))
titik = [(x * 8, y * 8) for y in range(alfa.height) for x in range(alfa.width) if alfa.getpixel((x, y)) > 40]
# Pusat lingkaran terkecil yang memuat daunnya, dicari dengan melangkah ke titik terjauh
px, py = daun.width / 2, daun.height / 2
for i in range(2000):
    jx, jy = max(titik, key=lambda t: hypot(t[0] - px, t[1] - py))
    px += (jx - px) / (i + 2); py += (jy - py) / (i + 2)
jari = max(hypot(x - px, y - py) for x, y in titik)

BESAR = 4 * 4  # piksel per dp di gambar induk
def depan():
    s = AMAN * BESAR / jari
    d = daun.resize((round(daun.width * s), round(daun.height * s)), Image.LANCZOS)
    k = Image.new('RGBA', (BIDANG * BESAR,) * 2); letak = (round(BIDANG * BESAR / 2 - px * s), round(BIDANG * BESAR / 2 - py * s))
    bayang = Image.new('L', k.size); bayang.paste(d.getchannel('A'), (letak[0], letak[1] + round(2.6 * BESAR)))
    bayang = bayang.filter(ImageFilter.GaussianBlur(1.5 * BESAR)).point(lambda a: round(a * 0.62))
    k.paste(Image.new('RGBA', k.size, (*BUNGA_TUA, 255)), (0, 0), bayang); k.alpha_composite(d, letak); return k

lapis = depan()
def lama(bulat):
    """Ikon untuk Android 7, yang belum punya ikon berlapis."""
    n = 72 * BESAR; tepi = (BIDANG * BESAR - n) // 2
    k = Image.new('RGBA', (n, n), (*BUNGA, 255)); k.alpha_composite(lapis.crop((tepi, tepi, tepi + n, tepi + n)))
    m = Image.new('L', (n, n)); g = ImageDraw.Draw(m); g.ellipse((0, 0, n - 1, n - 1), fill=255) if bulat else g.rounded_rectangle((0, 0, n - 1, n - 1), n * 0.24, fill=255)
    k.putalpha(ImageChops.multiply(k.getchannel('A'), m)); luar = Image.new('RGBA', (round(n * 48 / 44),) * 2); luar.alpha_composite(k, ((luar.width - n) // 2,) * 2); return luar

for nama, x in UKURAN.items():
    tujuan = RES / f'mipmap-{nama}'
    lapis.resize((round(BIDANG * x),) * 2, Image.LANCZOS).save(tujuan / 'ic_launcher_foreground.png', optimize=True)
    lama(False).resize((round(48 * x),) * 2, Image.LANCZOS).save(tujuan / 'ic_launcher.png', optimize=True)
    lama(True).resize((round(48 * x),) * 2, Image.LANCZOS).save(tujuan / 'ic_launcher_round.png', optimize=True)
print('ikon untuk', ', '.join(UKURAN), 'selesai')
