"""Langkah 7. Nama pemotret foto iNaturalist yang dipakai melatih.

Pakai: python 7_atribusi.py MAP MAP/ketat.npz REPO/public/model/atribusi-foto.csv"""

import sys, json, csv, re, numpy as np

D, A, O = sys.argv[1:4]
pakai = {p.split('/')[1] for p in np.load(A, allow_pickle=False)['f'].tolist() if p.startswith('inat/')}
n = 0
with open(O, 'w', encoding='utf-8', newline='') as h:
    w = csv.writer(h)
    w.writerow(['jenis', 'pemotret', 'lisensi', 'pengamatan'])
    for l in open(f'{D}/inat.jsonl', encoding='utf-8'):
        r = json.loads(l)
        if r['f'] not in pakai:
            continue
        o = re.sub(r'^\(c\)\s*', '', r['oleh'])
        o = re.sub(r',?\s*(some|no) rights reserved.*$', '', o)
        w.writerow([r['taxon'], o or 'tanpa nama', 'CC0' if r['l'] == 'cc0' else 'CC BY', f'https://www.inaturalist.org/observations/{r["o"]}'])
        n += 1
print(n, 'dari', len(pakai))
