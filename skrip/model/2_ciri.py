"""Langkah 2. Ciri tiap foto dari MobileNetV4, dua pandangan per foto: potongan tengah, dan potongan acak yang cahayanya digeser.

Pakai: python 2_ciri.py MAP MAP/jaring/small_potong.onnx semua 8 foto,foto2,inat [CPU]
Hasilnya MAP/ciri_semua.npz. Bisa dihentikan lalu dilanjutkan. Tanpa CPU, dipakai DirectML."""

import sys, os, glob, zlib, time, numpy as np, onnxruntime as ort
from PIL import Image, ImageEnhance, ImageFilter
from concurrent.futures import ThreadPoolExecutor

D, MODEL, NAMA, T, FOTO = sys.argv[1:6]
T = int(T)
PENYEDIA = sys.argv[6] if len(sys.argv) > 6 else 'Dml'
M = np.array([0.485, 0.456, 0.406], np.float32)
S = np.array([0.229, 0.224, 0.225], np.float32)
o = ort.SessionOptions()
o.log_severity_level = 3
o.enable_mem_pattern = False
o.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
if PENYEDIA != 'Dml':
    o.intra_op_num_threads = 5
s = ort.InferenceSession(
    MODEL, o, providers=[PENYEDIA + 'ExecutionProvider'] if PENYEDIA != 'Dml' else ['DmlExecutionProvider', 'CPUExecutionProvider']
)
masuk = s.get_inputs()[0].name
f16 = 'float16' in s.get_inputs()[0].type
simpan = f'{D}/ciri_{NAMA}.npz'
lama = {}
if os.path.exists(simpan):
    z = np.load(simpan, allow_pickle=False)
    lama = dict(zip(z['f'].tolist(), z['x']))
    z.close()
f = sorted((m + '/' + os.path.basename(p)) for m in FOTO.split(',') for p in glob.glob(f'{D}/{m}/*.jpg'))
baru = [p for p in f if p not in lama]
TIAP = int(os.environ.get('TIAP', '1'))
f = [p for p in f if zlib.crc32(('x' + p).encode()) % TIAP == 0]
baru = [p for p in baru if zlib.crc32(('x' + p).encode()) % TIAP == 0]
norm = lambda im: ((np.asarray(im.resize((224, 224), Image.BILINEAR), np.float32) / 255 - M) / S).transpose(2, 0, 1)


def baca(p):
    try:
        im = Image.open(f'{D}/{p}').convert('RGB')
        im.load()
    except Exception:
        return None
    w, h = im.size
    k = min(w, h)
    a = norm(im.crop(((w - k) // 2, (h - k) // 2, (w + k) // 2, (h + k) // 2)))
    r = np.random.default_rng(zlib.crc32(os.path.basename(p).encode()))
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
    return a, norm(Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)))


def tulis():
    k = sorted(lama)
    np.savez(simpan + '.baru.npz', f=np.array(k), x=np.stack([lama[q] for q in k]))
    os.replace(simpan + '.baru.npz', simpan)


def ringkas(y):
    return np.concatenate([y[:, 0], y[:, -256:].mean(1)], 1) if y.ndim == 3 else y.mean((2, 3)) if y.ndim == 4 else y


t = time.time()
n = 0
batas = float(os.environ.get('BATAS', '1e9'))
with ThreadPoolExecutor(3) as ex:
    antre = [ex.submit(baca, p) for p in baru[: T * 3]]
    for i in range(0, len(baru), T):
        antre += [ex.submit(baca, p) for p in baru[i + T * 3 : i + T * 4]]
        g = [(p, q.result()) for p, q in zip(baru[i : i + T], antre[:T])]
        antre = antre[T:]
        g = [(p, v) for p, v in g if v is not None]
        if not g:
            continue
        X = np.concatenate([np.stack(v) for _, v in g])
        if len(g) < T:
            X = np.concatenate([X, np.zeros((2 * (T - len(g)), 3, 224, 224), np.float32)])
        y = (
            ringkas(s.run(None, {masuk: X.astype(np.float16) if f16 else X})[0].astype(np.float32))[: 2 * len(g)]
            .reshape(len(g), 2, -1)
            .astype(np.float16)
        )
        lama.update((p, q) for (p, _), q in zip(g, y))
        n += len(g)
        if (i // T) % 60 == 59:
            print(len(lama), 'dari', len(f), round(n / (time.time() - t), 1), 'foto/dtk', flush=True)
        if (i // T) % 300 == 299:
            tulis()
        if time.time() - t > batas:
            break
if n:
    tulis()
print('selesai', len(lama), round(n / max(1e-9, time.time() - t), 1), 'foto/dtk')
