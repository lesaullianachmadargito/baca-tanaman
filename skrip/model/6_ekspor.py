"""Langkah 6. Kalibrasi tingkat yakin dari ujian ketat, lalu tulis berkas untuk situs.

Pakai: python 6_ekspor.py MAP REPO MAP/ketat.npz MAP/mudah.npz 0.75 0.5 tulis=MAP/jaring/small_f16.onnx
Tanpa `tulis`, hasilnya hanya dicetak."""

import sys, os, json, shutil, numpy as np

D, R, A, M, T, S = *sys.argv[1:5], float(sys.argv[5]), float(sys.argv[6])
O = dict(x.split('=', 1) for x in sys.argv[7:])
a = np.load(A)
m = np.load(M)
u = a['uji']
y, g, Q = a['y'][u], a['g'][u], np.clip(a['Q'][u], 1e-9, 1)
W, b = a['W'], a['b']
um = m['uji']
ym, Pm = m['y'][um], m['Q'][um]
# Tiap jenis tanaman bersuara sama, supaya jenis yang fotonya banyak tidak menentukan sendirian
kunci = np.array([f'{p}|{q}' for p, q in zip(g, y)])
w = np.zeros(len(y))
for c in range(4):
    ks = np.unique(kunci[y == c])
    w[y == c] = [1 / len(ks) / np.sum(kunci == k) for k in kunci[y == c]]
w /= w.sum()


def skala(P, s):
    B = P**s
    return B / B.sum(1, keepdims=True)


ss = np.arange(0.3, 2.6, 0.05)
s = float(ss[int(np.argmin([-(w * np.log(skala(Q, v)[np.arange(len(y)), y] + 1e-9)).sum() for v in ss]))])
Qs = skala(Q, s)
h = Qs.argmax(1)
p = Qs.max(1)
print('skala', round(s, 2))
for t in np.arange(0.35, 0.96, 0.05):
    q = p >= t
    print(round(t, 2), 'porsi', round(float(q.mean()), 2), 'benar', round(float((h[q] == y[q]).mean()), 3))
t = p >= T
r = p < S
bag = dict(tinggi=t, sedang=~t & ~r, rendah=r)
yakin = {k: float((h[v] == y[v]).mean()) for k, v in bag.items()}
porsi = {k: float(v.mean()) for k, v in bag.items()}
print('yakin', yakin, porsi)


def ringkas(P, y):
    k = P.argmax(1)
    d = y != 3
    ts = P[d, 0] > P[d, 1] + P[d, 2]
    ys = y[d]
    return dict(
        daun=float(((k[d] != 3).mean() + (k[~d] == 3).mean()) / 2),
        sehat_atau_tidak=float((ts[ys == 0].mean() + (~ts[ys > 0]).mean()) / 2),
        kondisi=float(np.mean([(P[d][ys == c, :3].argmax(1) == c).mean() for c in range(3)])),
    )


X = np.zeros((4, 4), int)
np.add.at(X, (y, h), 1)
print(X)
ahli = sorted(set(g) - {'lain'})
jenis = {k: round(float(((Q[g == k, 0] > Q[g == k, 1] + Q[g == k, 2]) == (y[g == k] == 0)).mean()), 2) for k in ahli}
print('per jenis', dict(sorted(jenis.items(), key=lambda v: v[1])))
asal = a['asal']
f = a['f']
pk = a['pakai'] if 'pakai' in a else np.ones(len(f), bool)
takson = len({os.path.basename(q).split('__')[2] for q, s_, k in zip(f, asal, pk) if s_ == 'inat' and k})
out = dict(
    besar=dict(wasm=os.path.getsize(f'{R}/node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm'), model=0),
    batas=dict(tinggi=T, sedang=S),
    kelas=4,
    jumlah=int(len(y)),
    latih=int(pk.sum()),
    jenis=len(ahli),
    takson=takson,
    uji=dict(acak=ringkas(Pm, ym), baru=ringkas(Q, y), yakin=yakin, porsi=porsi),
    rinci=json.load(open(f'{R}/src/data/model-daun.json'))['rinci'],
    matriks=X.tolist(),
)
print(json.dumps({k: v for k, v in out.items() if k != 'matriks'}, indent=1))
if 'tulis' in O:
    out['besar']['model'] = os.path.getsize(O['tulis'])
    shutil.copy(O['tulis'], f'{R}/public/model/daun.onnx')
    np.concatenate([(W * s).T.ravel(), b * s]).astype(np.float32).tofile(f'{R}/public/model/kepala.bin')
    json.dump(out, open(f'{R}/src/data/model-daun.json', 'w', encoding='utf8'))
    print('ditulis')
