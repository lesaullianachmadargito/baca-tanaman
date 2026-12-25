"""Langkah 5. Gabungkan ujian ketat, sesuaikan tingkat yakin, dan tulis berkas untuk situs.

Pakai: python 5_ekspor.py MAP REPO 0.75 0.5 tulis"""
import sys, json, os, shutil, numpy as np
D, R, T, S = (sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]))
a = np.load(f'{D}/empat_acak.npz', allow_pickle=False)
P, y, y7, j, f, W, b = [a[k] for k in ('P', 'y', 'y7', 'j', 'f', 'W', 'b')]
Q = np.zeros_like(P)
ada = np.zeros(len(y), int)
for i in range(3):
    z = np.load(f'{D}/empat_{i}.npz')
    Q[z['ada']] = z['Q'][z['ada']]
    ada += z['ada']
assert (ada == 1).all(), 'tiap foto harus diuji tepat sekali'
w = np.array([1 / np.sum(y == c) for c in y])
w /= w.sum()



def skala(A, s):
    B = np.clip(A, 1e-09, 1) ** s
    return B / B.sum(1, keepdims=True)
ss = np.arange(0.3, 2.5, 0.05)
s = float(ss[int(np.argmin([-(w * np.log(skala(Q, v)[np.arange(len(y)), y] + 1e-09)).sum() for v in ss]))])
Qs = skala(Q, s)
h = Qs.argmax(1)
m = Qs.max(1)
print('skala', round(s, 2))
for t in np.arange(0.35, 0.96, 0.05):
    g = m >= t
    print(round(t, 2), 'porsi', round(float(g.mean()), 2), 'benar', round(float((h[g] == y[g]).mean()), 3))
t = m >= T
r = m < S
g = ~t & ~r
bag = dict(tinggi=t, sedang=g, rendah=r)
yakin = {k: float((h[v] == y[v]).mean()) for k, v in bag.items()}
porsi = {k: float(v.mean()) for k, v in bag.items()}
print('yakin', yakin, porsi)
ba = lambda u, v: float(np.mean([(v[u == c] == c).mean() for c in np.unique(u)]))



def ringkas(A):
    d = y != 3
    b = A.argmax(1)
    return dict(daun=(float((b[d] != 3).mean()) + float((b[~d] == 3).mean())) / 2, sehat_atau_tidak=ba(y[d] == 0, A[d, :3].argmax(1) == 0), kondisi=ba(y[d], A[d, :3].argmax(1)))
M = np.zeros((4, 4), int)
for p, q in zip(y, h):
    M[p, q] += 1
print(M)
u = np.load(f'{D}/uji.npz')
d = u['y'] != 6
rinci = dict(acak=ba(u['y'][d], u['P'][d, :6].argmax(1)), baru=ba(u['y'][d], u['Q'][d, :6].argmax(1)))
out = dict(besar=dict(wasm=os.path.getsize(f'{R}/node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm'), model=os.path.getsize(f'{D}/jaring/small_f16.onnx')), batas=dict(tinggi=T, sedang=S), kelas=4, jumlah=int(len(y)), jenis=int(len(set(j.tolist())) - 1), uji=dict(acak=ringkas(P), baru=ringkas(Q), yakin=yakin, porsi=porsi), rinci=rinci, matriks=M.tolist())
print(json.dumps(dict(uji=out['uji'], rinci=rinci), indent=1))
print('per jenis', {str(k): round(float(((h == 0) == (y == 0))[j == k].mean()), 2) for k in np.unique(j) if k != 'lain'})
if len(sys.argv) > 5:
    W, b = (W * s, b * s)
    np.concatenate([W.T.ravel(), b]).astype(np.float32).tofile(f'{R}/public/model/kepala.bin')
    shutil.copy(f'{D}/jaring/small_f16.onnx', f'{R}/public/model/daun.onnx')
    json.dump(out, open(f'{R}/src/data/model-daun.json', 'w', encoding='utf8'))
    X = np.load(f'{D}/ciri2.npz')
    fx = {n: i for i, n in enumerate(X['f'])}
    ac = {}
    for n in f[::700]:
        v = X['x'][fx[n], 0].astype(np.float32) @ W + b
        v = np.exp(v - v.max())
        ac[str(n)] = [round(float(q), 4) for q in v / v.sum()]
    json.dump(ac, open(f'{D}/acuan.json', 'w'))
    print('ditulis')
