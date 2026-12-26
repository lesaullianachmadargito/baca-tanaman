"""Percobaan awal. Latih tujuh kelas rinci dan uji pada jenis tanaman yang ditahan.

Hasilnya dipakai untuk memutuskan bahwa nama penyakit tidak ditebak.
Pakai: python 3_latih_rinci.py MAP"""
import sys, json, numpy as np, time
from scipy.optimize import minimize
D = sys.argv[1]
L2 = float(sys.argv[2]) if len(sys.argv) > 2 else 0.003
SIMPAN = len(sys.argv) > 3
z = np.load(f'{D}/ciri_semua.npz')
milik = np.char.startswith(z['f'], 'foto/')
f, X = np.char.replace(z['f'][milik], 'foto/', ''), z['x'][milik].astype(np.float32)
K = ['sehat', 'bercak', 'karat', 'tepung', 'kuning', 'hama', 'bukan']
SAMA = {'pd-grape': 'anggur', 'pd-potato': 'kentang', 'pd-bellpepper': 'cabai', 'pd-soyabean': 'kedelai'}
j = np.array([SAMA.get(p.split('__')[0], p.split('__')[0]) for p in f])
y0 = np.array([p.split('__')[1] for p in f])
CONTOH = {'sirih__sehat__Healthy_Leaf__1364.jpg', 'teh__bercak__Brown-Blight__3750.jpg', 'lemon__bercak__Citrus-Canker__822.jpg', 'kacang__bercak__angular_leaf_spot__131.jpg'}
ada = np.isin(f, list(CONTOH))
print('contoh disisihkan', int(ada.sum()))
ok = np.isin(y0, K) & ~ada
f, X, j, y0 = (f[ok], X[ok], j[ok], y0[ok])
y = np.array([K.index(v) for v in y0])



def berat(j, y):
    w = np.zeros(len(y), np.float32)
    for c in range(len(K)):
        g = [(j == s) & (y == c) for s in np.unique(j[y == c])]
        n = np.array([min(q.sum(), 160) for q in g], float)
        for q, m in zip(g, n):
            w[q] = m / n.sum() / q.sum()
    w *= np.where(y == 0, 1.6, np.where(y == 6, 1.6, 1))
    return w / w.sum()



def latih(tr, l2=L2, it=70):
    A = X[tr].reshape(-1, X.shape[2])
    Y = np.repeat(y[tr], 2)
    w = (np.repeat(berat(j[tr], y[tr]), 2) / 2).astype(np.float32)
    mu = A.mean(0)
    sd = A.std(0) + 0.02
    A = ((A - mu) / sd).astype(np.float32)
    T = np.zeros((len(Y), len(K)), np.float32)
    T[np.arange(len(Y)), Y] = 0.95
    T += 0.05 / len(K)
    d = A.shape[1]

    def g(v):
        W = v[:d * len(K)].reshape(d, -1).astype(np.float32)
        b = v[d * len(K):].astype(np.float32)
        s = A @ W + b
        s -= s.max(1, keepdims=True)
        p = np.exp(s)
        p /= p.sum(1, keepdims=True)
        r = (p - T) * w[:, None]
        return (float(-(w * (T * np.log(p + 1e-09)).sum(1)).sum() + l2 * (W ** 2).sum() / 2), np.concatenate([(A.T @ r + l2 * W).ravel(), r.sum(0)]).astype(np.float64))
    v = minimize(g, np.zeros((d + 1) * len(K)), jac=True, method='L-BFGS-B', options={'maxiter': it, 'maxcor': 8}).x
    W = v[:d * len(K)].reshape(d, -1) / sd[:, None]
    return (W.astype(np.float32), (v[d * len(K):] - mu @ W).astype(np.float32))



def pel(W, b, A, s=1):
    t = (A @ W + b) * s
    t -= t.max(1, keepdims=True)
    p = np.exp(t)
    return p / p.sum(1, keepdims=True)



def ba(a, b):
    return float(np.mean([(b[a == c] == c).mean() for c in np.unique(a)]))



def lapor(nama, P):
    d = y != 6
    h = P.argmax(1)
    sakit = 1 - P[:, 0] / (1 - P[:, 6] + 1e-09)
    r = dict(daun=(float((h[d] != 6).mean()) + float((h[~d] == 6).mean())) / 2, semua=ba(y, h), daun_dikenali=float((h[d] != 6).mean()), bukan_ditolak=float((h[~d] == 6).mean()), sehat_atau_tidak=ba(y[d] == 0, P[d, :6].argmax(1) == 0), kondisi=ba(y[d], P[d, :6].argmax(1)), dua_teratas=float(np.mean([(np.argsort(-P[y == c][:, :6], 1)[:, :2] == c).any(1).mean() for c in range(6)])))
    print(nama, {k: round(v, 3) for k, v in r.items()}, flush=True)
    return r


if __name__ == '__main__':
    t = time.time()
    W, b = latih(np.ones(len(y), bool))
    print('satu latihan', round(time.time() - t, 1), 'detik', flush=True)
    print({k: int((y == i).sum()) for i, k in enumerate(K)})
    rng = np.random.default_rng(0)
    lip = rng.integers(0, 4, len(y))
    P = np.zeros((len(y), len(K)))
    for q in range(4):
        W, b = latih(lip != q)
        P[lip == q] = pel(W, b, X[lip == q, 0])
    a = lapor('acak', P)
    Q = np.zeros_like(P)
    kel = [s for s in np.unique(j) if s != 'lain']
    tahan = [[s] for s in kel]
    lb = rng.integers(0, len(tahan), len(y))
    for n, s in enumerate(tahan):
        u = np.isin(j, s) | (j == 'lain') & (lb == n)
        W, b = latih(~u)
        Q[u] = pel(W, b, X[u, 0])
    c = lapor('jenis baru', Q)
    h = Q.argmax(1)
    M = np.zeros((7, 7), int)
    for p, q in zip(y, h):
        M[p, q] += 1
    print(K)
    print(M)
    print('per jenis', {s: (int((j == s).sum()), round(float(((h == 0) == (y == 0))[j == s].mean()), 2), round(float((h == y)[j == s].mean()), 2)) for s in kel})
    print(round(time.time() - t), 'detik')
    np.savez(f'{D}/uji.npz', P=P, Q=Q, y=y, j=j, f=f)
