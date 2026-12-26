"""Langkah 3 dan 5. Kepala empat kelas di atas ciri beku, diuji pada tanaman yang seluruhnya disisihkan.

Langkah 3, hanya foto berlabel: python 5_latih.py MAP semua inat=0 simpan=MAP/ahli.npz
Langkah 5, semua foto: python 5_latih.py MAP semua lipatan=5 saring=MAP/lolos.npz simpan=MAP/ketat.npz
Ujian mudah: perintah yang sama ditambah acak=1 dan simpan=MAP/mudah.npz
Pilihan lain: l2, it, benih, batasinat."""

import sys, os, json, time, zlib, re, numpy as np

try:
    from scipy.optimize import minimize
except ImportError:
    minimize = None
D, NAMA = sys.argv[1], sys.argv[2]
O = dict(a.split('=') for a in sys.argv[3:])
K = int(O.get('lipatan', 8))
L2 = float(O.get('l2', 0.01))
IT = int(O.get('it', 60))
t0 = time.time()
LABEL = dict(sehat=0, bercak=1, karat=1, hama=1, tepung=2, kuning=2, bukan=3)
C = 4
SAMA = {
    'pd-tomato': 'tomat',
    'pd-apple': 'apel',
    'pd-corn': 'jagung',
    'pd-potato': 'kentang',
    'pd-grape': 'anggur',
    'pd-soyabean': 'kedelai',
    'pd-cherry': 'ceri',
    'pd-peach': 'persik',
    'pd-raspberry': 'rasberi',
    'pd-strawberry': 'stroberi',
    'pd-bellpepper': 'cabai',
    'pd-blueberry': 'bluberi',
    'pd-squash': 'labu',
    'betel': 'sirih',
    'papaya': 'pepaya',
    'lemon': 'lemon',
    'tomato': 'tomat',
    'coffee': 'kopi',
    'turmeric': 'kunyit',
    'chilly': 'cabai',
    'chilli': 'cabai',
    'pepper': 'lada',
    'spinach': 'bayam',
    'palakspinach': 'bayam',
    'malabarspinach': 'gendola',
    'radish': 'lobak',
    'rose': 'mawar',
    'beans': 'kacang',
    'potato': 'kentang',
    'pumpkin': 'labu',
    'mint': 'mint',
    'lemongrass': 'sereh',
    'grape': 'anggur',
    'apple': 'apel',
    'cherry': 'ceri',
    'peach': 'persik',
    'corn': 'jagung',
    'bean': 'kacang',
    'eggplant': 'terung',
    'citronlime': 'lemon',
    'sweetlime': 'lemon',
    'citronlimeherelikai': 'lemon',
    'neem': 'mimba',
    'azadirachtaindica': 'mimba',
    'arjun': 'arjuna',
    'terminaliaarjuna': 'arjuna',
    'marshpennywort': 'pegagan',
    'centellaasiatica': 'pegagan',
    'amla': 'amla',
    'phyllanthusemblica': 'amla',
    'ocimumtenuiflorum': 'selasih',
    'tulsi': 'selasih',
    'bhrami': 'brahmi',
    'kacanghitam': 'kacanghijau',
    'raddish': 'lobak',
    'onion': 'bawang',
    'malabarnut': 'justiciaadhatoda',
    'kohlrabi': 'kembangkol',
}
MARGA = dict(
    tomat='Solanum',
    kentang='Solanum',
    terung='Solanum',
    apel='Malus',
    jagung='Zea',
    anggur='Vitis',
    kedelai='Glycine',
    ceri='Prunus',
    persik='Prunus',
    plum='Prunus',
    aprikot='Prunus',
    rasberi='Rubus',
    stroberi='Fragaria',
    cabai='Capsicum',
    bluberi='Vaccinium',
    labu='Cucurbita',
    sirih='Piper',
    lada='Piper',
    pepaya='Carica',
    lemon='Citrus',
    kopi='Coffea',
    kunyit='Curcuma',
    bayam='Spinacia',
    gendola='Basella',
    lobak='Raphanus',
    mawar='Rosa',
    kacang='Phaseolus',
    mint='Mentha',
    teh='Camellia',
    padi='Oryza',
    pisang='Musa',
    durian='Durio',
    kacangtanah='Arachis',
    kacanghijau='Vigna',
    kacangpanjang='Vigna',
    bawang='Allium',
    kapas='Gossypium',
    semangka='Citrullus',
    okra='Abelmoschus',
    rosela='Hibiscus',
    bungamatahari='Helianthus',
    tebu='Saccharum',
    mimba='Azadirachta',
    arjuna='Terminalia',
    pegagan='Centella',
    amla='Phyllanthus',
    selasih='Ocimum',
    calotropisgigantea='Calotropis',
    arali='Nerium',
    hibiscusrosasinensis='Hibiscus',
    catharanthus='Catharanthus',
    castor='Ricinus',
    henna='Lawsonia',
    guava='Psidium',
    drumstick='Moringa',
    coriender='Coriandrum',
    mikaniamicrantha='Mikania',
    kalanchoepinnata='Kalanchoe',
    doddpathre='Coleus',
    justiciaadhatoda='Justicia',
    brahmi='Bacopa',
    bringaraja='Eclipta',
    balloonvine='Cardiospermum',
    amruthaballi='Tinospora',
    curry='Murraya',
    caricature='Graptophyllum',
    tin='Ficus',
    kurma='Phoenix',
    salam='Laurus',
    sereh='Cymbopogon',
    kembangkol='Brassica',
    lentil='Lens',
    yute='Corchorus',
    sirihgading='Epipremnum',
    kundur='Benincasa',
    gaharu='Aquilaria',
    belimbing='Averrhoa',
    kedondong='Spondias',
    lokuat='Eriobotrya',
    pir='Pyrus',
    kenari='Juglans',
    kesemek='Diospyros',
    naga='Selenicereus',
    chitrak='Plumbago',
    bamboo='Bambusa',
    mango='Mangifera',
    marigold='Tagetes',
    jackfruit='Artocarpus',
    sapota='Manilkara',
    seethapala='Annona',
    tamarind='Tamarindus',
    tecoma='Tecoma',
    nerale='Syzygium',
    honge='Millettia',
    padri='Stereospermum',
    pomoegranate='Punica',
    ganike='Solanum',
    commonruenaagdalli='Ruta',
)
z = np.load(f'{D}/ciri_{NAMA}.npz', allow_pickle=False)
f = z['f']
X = z['x']
z.close()
b = [os.path.basename(p) for p in f]
asal = np.array([p.split('/')[0] for p in f])
y = np.array([LABEL[q.split('__')[1]] for q in b])
rinci = np.array([q.split('__')[1] for q in b])
g = np.array([SAMA.get(q.split('__')[0], q.split('__')[0]) for q in b])
if 'hanya' in O:
    m = asal == O['hanya']
    f, X, y, rinci, g, asal = f[m], X[m], y[m], rinci[m], g[m], asal[m]
    b = [os.path.basename(p) for p in f]
CONTOH = [
    'sirih__sehat__Healthy_Leaf__1364.jpg',
    'teh__bercak__Brown-Blight__3750.jpg',
    'lemon__bercak__Citrus-Canker__822.jpg',
    'kacang__bercak__angular_leaf_spot__131.jpg',
]  # foto contoh di situs, tidak ikut dilatih
pakai = ~np.isin(np.array(b), CONTOH)
if (asal == 'inat').any():
    if O.get('inat', '1') == '0':
        pakai &= asal != 'inat'
    elif 'saring' in O:
        s = set(np.load(O['saring'], allow_pickle=False)['f'].tolist())
        pakai &= np.array([a != 'inat' or p in s for a, p in zip(asal, f)])
marga = np.array([(q.split('__')[2].split('-')[0] if a == 'inat' else '') for q, a in zip(b, asal)])
if O.get('ciri') == 'patch':
    X = X[:, :, X.shape[2] // 2 :]
if O.get('ciri') == 'cls':
    X = X[:, :, : X.shape[2] // 2]
d = X.shape[2]
uji = pakai & (asal != 'inat')


def berat():  # tiap jenis dan masalah ikut bersuara, yang fotonya banyak tidak mendominasi
    w = np.zeros(len(y))
    kunci = np.array([f'{a}|{r}' if a != 'x' else r for a, r in zip(np.where(asal == 'inat', 'i:' + rinci, g), rinci)])
    for c in range(C):
        ks = [k for k in np.unique(kunci[(y == c) & pakai])]
        n = np.array([min(((kunci == k) & pakai).sum(), float(O.get('batasinat', 900)) if k.startswith('i:') else 160) for k in ks], float)
        for k, v in zip(ks, n):
            q = (kunci == k) & pakai
            w[q] = v / n.sum() / q.sum()
    return w * np.where((y == 0) | (y == 3), 1.3, 1)


BW = berat()


def latih(tr):
    A = X[tr].reshape(-1, d).astype(np.float32)
    Y = np.repeat(y[tr], 2)
    w = BW[tr].copy()
    for c in range(C):
        w[y[tr] == c] *= BW[y == c].sum() / w[y[tr] == c].sum()
    w = (np.repeat(w / w.sum(), 2) / 2).astype(np.float32)
    mu = A.mean(0)
    sd = A.std(0) + 0.02
    A -= mu
    A /= sd
    T = np.full((len(Y), C), 0.05 / C, np.float32)
    T[np.arange(len(Y)), Y] += 0.95

    def h(v):
        W = v[: d * C].reshape(d, -1).astype(np.float32)
        c = v[d * C :].astype(np.float32)
        s = A @ W + c
        s -= s.max(1, keepdims=True)
        p = np.exp(s)
        p /= p.sum(1, keepdims=True)
        r = (p - T) * w[:, None]
        return float(-(w * (T * np.log(p + 1e-9)).sum(1)).sum() + L2 * (W**2).sum() / 2), np.concatenate(
            [(A.T @ r + L2 * W).ravel(), r.sum(0)]
        ).astype(np.float64)

    v = minimize(h, np.zeros((d + 1) * C), jac=True, method='L-BFGS-B', options={'maxiter': IT, 'maxcor': 8}).x
    W = v[: d * C].reshape(d, -1) / sd[:, None]
    return W.astype(np.float32), (v[d * C :] - mu @ W).astype(np.float32)


def pel(W, c, Z):
    s = Z.astype(np.float32) @ W + c
    s -= s.max(1, keepdims=True)
    p = np.exp(s)
    return p / p.sum(1, keepdims=True)


def nilai(P, y, g=None):
    k = P.argmax(1)
    daun = y != 3
    r = lambda *a: float(np.mean(a))
    m = daun
    S = P[m][:, :3]
    ys = y[m]
    ts = S[:, 0] > S[:, 1] + S[:, 2]
    o = dict(
        daun=r((k[daun] != 3).mean(), (k[~daun] == 3).mean()) if (~daun).any() else 0,
        sehat=r(ts[ys == 0].mean(), (~ts[ys > 0]).mean()),
        kondisi=r(*[(S[ys == c].argmax(1) == c).mean() for c in range(3)]),
        empat=r(*[(k[y == c] == c).mean() for c in range(4) if (y == c).any()]),
    )
    return {a: round(100 * v, 1) for a, v in o.items()}


if __name__ == '__main__':
    kel = sorted(set(g[uji]) - {'lain'})
    urut = np.random.default_rng(int(O.get('benih', 0))).permutation(len(kel))
    lip = {kel[i]: n % K for n, i in enumerate(urut)}
    lb = np.random.default_rng(1).integers(0, K, len(y))
    Q = np.zeros((len(y), C), np.float32)
    for q in range(K):
        u = uji & ((lb == q) if O.get('acak') == '1' else np.where(g == 'lain', lb == q, np.array([lip.get(a, -1) == q for a in g])))
        jaga = {MARGA[a] for a in kel if lip[a] == q and a in MARGA}
        tr = pakai & ~u & (~np.isin(marga, list(jaga)) if O.get('acak') != '1' else True)
        if O.get('acak') != '1' and any(lip.get(a) == q for a in ('tomat', 'jagung')):
            tr &= g != 'ccmt'
        W, c = latih(np.where(tr)[0])
        Q[u] = pel(W, c, X[u, 0])
    lama = uji & (asal == 'foto')
    print(
        NAMA,
        O,
        'latih',
        int(pakai.sum()),
        'jenis',
        len(kel),
        '| semua',
        nilai(Q[uji], y[uji]),
        '| set lama',
        nilai(Q[lama], y[lama]),
        round(time.time() - t0),
        'dtk',
        flush=True,
    )
    if 'simpan' in O:
        W, c = latih(np.where(pakai)[0])
        np.savez(O['simpan'], Q=Q, uji=uji, y=y, g=g, f=f, asal=asal, rinci=rinci, pakai=pakai, W=W, b=c)
