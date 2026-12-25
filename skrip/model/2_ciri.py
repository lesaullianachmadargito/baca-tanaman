"""Langkah 2. Hitung ciri tiap foto dari dua pandangan: potongan tengah (sama dengan di browser) dan potongan acak.

Pakai: python 2_ciri.py MAP"""
import sys, os, glob, zlib, numpy as np, onnxruntime as ort
from PIL import Image, ImageEnhance, ImageFilter
from concurrent.futures import ThreadPoolExecutor
D = sys.argv[1]
M = np.array([0.485, 0.456, 0.406], np.float32)
S = np.array([0.229, 0.224, 0.225], np.float32)
o = ort.SessionOptions()
o.intra_op_num_threads = 5
s = ort.InferenceSession(f'{D}/jaring/small_f16.onnx', o, providers=['CPUExecutionProvider'])
simpan = f'{D}/ciri2.npz'
lama = {}
if os.path.exists(simpan):
    z = np.load(simpan, allow_pickle=False)
    lama = dict(zip(z['f'], z['x']))
f = sorted((os.path.basename(p) for p in glob.glob(f'{D}/foto/*.jpg')))
baru = [p for p in f if p not in lama]
norm = lambda im: ((np.asarray(im.resize((224, 224), Image.BILINEAR), np.float32) / 255 - M) / S).transpose(2, 0, 1)



def baca(p):
    try:
        im = Image.open(f'{D}/foto/{p}').convert('RGB')
    except Exception:
        return None
    w, h = im.size
    k = min(w, h)
    a = norm(im.crop(((w - k) // 2, (h - k) // 2, (w + k) // 2, (h + k) // 2)))
    r = np.random.default_rng(zlib.crc32(p.encode()))
    q = int(k * r.uniform(0.55, 0.95))
    x = int(r.integers(0, w - q + 1))
    y = int(r.integers(0, h - q + 1))
    b = im.crop((x, y, x + q, y + q))
    if r.random() < 0.5:
        b = b.transpose(Image.FLIP_LEFT_RIGHT)
    if r.random() < 0.3:
        b = b.transpose(Image.ROTATE_90)
    b = ImageEnhance.Brightness(b).enhance(r.uniform(0.65, 1.35))
    b = ImageEnhance.Contrast(b).enhance(r.uniform(0.75, 1.25))
    b = ImageEnhance.Color(b).enhance(r.uniform(0.75, 1.25))
    if r.random() < 0.3:
        b = b.filter(ImageFilter.GaussianBlur(r.uniform(0.3, 1.6)))
    c = np.asarray(b, np.float32) * np.array([r.uniform(0.9, 1.1), 1, r.uniform(0.88, 1.12)], np.float32)
    return (a, norm(Image.fromarray(np.clip(c, 0, 255).astype(np.uint8))))



def tulis():
    k = sorted(lama)
    np.savez(simpan, f=np.array(k), x=np.stack([lama[q] for q in k]).astype(np.float32))
with ThreadPoolExecutor(2) as ex:
    for i in range(0, len(baru), 12):
        g = [(p, v) for p, v in zip(baru[i:i + 12], ex.map(baca, baru[i:i + 12])) if v is not None]
        if not g:
            continue
        y = s.run(None, {'pixel_values': np.concatenate([np.stack(v) for _, v in g])})[0].mean((2, 3)).reshape(len(g), 2, -1)
        lama.update(((p, q) for (p, _), q in zip(g, y)))
        if i % 1200 == 0:
            tulis()
            print(i, len(baru), flush=True)
tulis()
print('selesai', len(lama))
