"""Langkah 4. Membuang foto iNaturalist yang tidak memperlihatkan daun, memakai kepala yang hanya dilatih dari foto berlabel.

Pakai: python 4_saring.py MAP MAP/ahli.npz MAP/lolos.npz"""

import sys, os, numpy as np

D, A, O = sys.argv[1:4]
z = np.load(f'{D}/ciri_semua.npz')
a = np.load(A)
f = z['f']
W, b = a['W'], a['b']
i = np.array([p.startswith('inat/') for p in f])
f = f[i]
X = z['x'][i].astype(np.float32)
s = X @ W + b
s -= s.max(-1, keepdims=True)
P = np.exp(s)
P /= P.sum(-1, keepdims=True)
P = P.mean(1)
sehat = np.array(['__sehat__' in p for p in f])
warna = np.array(['daunwarna' in p for p in f])
daun = 1 - P[:, 3]
baik = np.where(sehat, (P[:, 3] < 0.12) & (P[:, 0] > np.where(warna, 0.12, 0.3)), P[:, 3] < 0.25)
print('iNat', len(f), 'lolos', int(baik.sum()))
from collections import Counter

k = [os.path.basename(p).split('__')[0] + '/' + os.path.basename(p).split('__')[1] for p in f]
n, m = Counter(k), Counter(np.array(k)[baik].tolist())
print({q: (m[q], n[q]) for q in n})
np.savez(O, f=f[baik], p=P[baik])
