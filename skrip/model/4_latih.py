"""Langkah 4. Latih empat kelas yang dipakai situs.

Pakai: python 4_latih.py MAP acak, lalu python 4_latih.py MAP 0 3, 1 3, dan 2 3 untuk ujian ketat."""
import os, sys, runpy, time, numpy as np
D, B = (sys.argv[1], sys.argv[2])
N = int(sys.argv[3]) if len(sys.argv) > 3 else 1
sys.argv = ['latih', D]
m = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), '3_latih_rinci.py'), run_name='modul')
X, y7, j, f = (m['X'], m['y'], m['j'], m['f'])
PETA = np.array([0, 1, 1, 2, 2, 1, 3])
y = PETA[y7]
C = 4
t = time.time()
from scipy.optimize import minimize



def berat():
    w = np.zeros(len(y), np.float32)
    for c in range(C):
        g = [(j == s) & (y7 == k) for k in range(7) if PETA[k] == c for s in np.unique(j[y7 == k])]
        n = np.array([min(q.sum(), 160) for q in g], float)
        for q, a in zip(g, n):
            w[q] = a / n.sum() / q.sum()
    return w * np.where((y == 0) | (y == 3), 1.3, 1)
BW = berat()



def latih(tr, l2=0.01, it=60):
    A = X[tr].reshape(-1, X.shape[2])
    Y = np.repeat(y[tr], 2)
    w = BW[tr].copy()
    for c in range(C):
        w[y[tr] == c] *= BW[y == c].sum() / w[y[tr] == c].sum()
    w = np.repeat(w / w.sum(), 2) / 2
    mu = A.mean(0)
    sd = A.std(0) + 0.02
    A = ((A - mu) / sd).astype(np.float32)
    T = np.full((len(Y), C), 0.05 / C, np.float32)
    T[np.arange(len(Y)), Y] += 0.95
    d = A.shape[1]
    w = w.astype(np.float32)

    def g(v):
        W = v[:d * C].reshape(d, -1).astype(np.float32)
        b = v[d * C:].astype(np.float32)
        s = A @ W + b
        s -= s.max(1, keepdims=True)
        p = np.exp(s)
        p /= p.sum(1, keepdims=True)
        r = (p - T) * w[:, None]
        return (float(-(w * (T * np.log(p + 1e-09)).sum(1)).sum() + l2 * (W ** 2).sum() / 2), np.concatenate([(A.T @ r + l2 * W).ravel(), r.sum(0)]).astype(np.float64))
    v = minimize(g, np.zeros((d + 1) * C), jac=True, method='L-BFGS-B', options={'maxiter': it, 'maxcor': 8}).x
    W = v[:d * C].reshape(d, -1) / sd[:, None]
    return (W.astype(np.float32), (v[d * C:] - mu @ W).astype(np.float32))
rng = np.random.default_rng(0)
kel = [s for s in np.unique(j) if s != 'lain']
lb = rng.integers(0, len(kel), len(y))
lip = rng.integers(0, 4, len(y))
Q = np.zeros((len(y), C), np.float32)
ada = np.zeros(len(y), bool)
if B == 'acak':
    for q in range(4):
        W, b = latih(lip != q)
        Q[lip == q] = m['pel'](W, b, X[lip == q, 0])
    W, b = latih(np.ones(len(y), bool))
    np.savez(f'{D}/empat_acak.npz', P=Q, y=y, y7=y7, j=j, f=f, W=W, b=b)
else:
    for n, s in enumerate(kel):
        if n % N != int(B):
            continue
        u = (j == s) | (j == 'lain') & (lb == n)
        W, b = latih(~u)
        Q[u] = m['pel'](W, b, X[u, 0])
        ada |= u
    np.savez(f'{D}/empat_{B}.npz', Q=Q, ada=ada)
print(B, 'selesai', round(time.time() - t), 'detik', flush=True)
