"""Gambar-gambar situs. blender -b -P benda.py -- <map keluaran> <nama,nama> [contoh]"""
import math, os, random, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mainan import *
ke, nama = sys.argv[sys.argv.index('--') + 1:][:2]; CONTOH = int((sys.argv[sys.argv.index('--') + 1:] + ['', '', ''])[2] or 128)
G = {}


def gambar(f): G[f.__name__.replace('_', '-')] = f; return f


def daun_malu(lipat, kulai, denyut=(), induk=None, letak=(0, 0, 0), putar=(0, 0, 0)):
    """Satu daun putri malu: tangkai, sendi merah muda di pangkal, empat sirip berisi anak daun. lipat(u) 0 terbuka, 1 terlipat."""
    g = grup(letak, putar, induk); L = 1.9; poros = grup((0, 0, 0), (0, kulai, 0), g)
    tabung([(0, 0, 0), (L * 0.5, 0, 0.1), (L, 0, 0.06)], 0.07, bahan('tangkai', 0.5), 0.05, poros); bola(0.14, bahan('bunga', 0.45), (0, 0, 0), (1.35, 1, 1), induk=poros)
    ujung = grup((L, 0, 0.06), (0, 0, 0), poros); bola(0.085, bahan('bunga', 0.45), (0, 0, 0), induk=ujung)
    for k, sudut in enumerate((-68, -23, 23, 68)):
        s = grup((0, 0, 0), (0, 0, sudut * (1 - 0.35 * lipat(0.0, k))), ujung); P = 1.75 if abs(sudut) < 30 else 1.5; n = 12
        tabung([(0, 0, 0), (P * 0.5, 0, 0.1), (P, 0, 0)], 0.036, bahan('tangkai', 0.5), 0.02, s)
        for j in range(n):
            u = (j + 0.9) / (n + 0.4); f = lipat(u, k); uk = 0.44 * (0.42 + 0.66 * math.sin(math.pi * (0.1 + 0.72 * u))); w = 'muda' if u > 0.75 else 'daun'
            for sisi in (1, -1):
                h = bola(0.5, bahan(w, 0.42, serap=0.1), (0.5, 0, 0), (1, 0.44, 0.15), sisi=20)
                a = grup((u * P, sisi * 0.02, 0.1 * math.sin(math.pi * u) + 0.02), (0, 0, 0), s, uk); a.rotation_euler = Euler((-sisi * (0.1 + 1.32 * f), 0, sisi * (1.36 - 0.86 * f)), 'XYZ'); h.parent = a
    for u in denyut:  # butir kuning: sinyal yang sedang berjalan di tangkai
        bola(0.15, bahan('kuning', 0.3, 0.3), (L * u, -0.02, 0.4 * u * (1 - u) + 0.06 * u), induk=poros)
    return g


def batang_malu(t=2.6, letak=(0, 0, 0)):
    g = grup(letak); tabung([(0, 0, 0), (0.05, 0, t * 0.5), (0, 0, t)], 0.13, bahan('batang', 0.5), 0.1, g)
    for z in (0.35, 0.95, 1.9): silinder(0.05, 0.16, bahan('putik', 0.5), (0.13, -0.05, z), 0.01, (0, 65, 0), g, r2=0.004)
    return g


@gambar
def malu_buka(): batang_malu(3.0); daun_malu(lambda u, k: 0.0, -14, letak=(0.08, 0, 1.7)); return dict(lebar=1000, tinggi=720, arah=(0.12, -1, 0.72), lantai=None)


@gambar
def malu_sentuh():
    batang_malu(2.6); daun_malu(lambda u, k: min(1.0, max(0.0, (u - 0.36) / 0.14)) if k == 1 else 0.0, -14, letak=(0.08, 0, 1.45)); tangan((3.66, -0.66, 2.1), (0, -28, -12), 0.8); return dict(lebar=1000, tinggi=760, arah=(0.12, -1, 0.95), lantai=None)


@gambar
def malu_jalar():
    batang_malu(2.6); daun_malu(lambda u, k: 1.0, -14, (0.2, 0.42, 0.64, 0.86), letak=(0.08, 0, 1.45)); return dict(lebar=1000, tinggi=760, arah=(0.12, -1, 0.95), lantai=None)


@gambar
def malu_kulai(): batang_malu(3.0); daun_malu(lambda u, k: 1.0, 48, letak=(0.08, 0, 1.7)); return dict(lebar=1000, tinggi=720, arah=(0.12, -1, 0.72), lantai=None)


def engsel(kempis):
    """Sendi di pangkal tangkai, dibelah. Sel bawahnya penuh air atau kempis."""
    tabung([(0, 0, -1.7), (0, 0, 0), (0, 0, 1.9)], 0.42, bahan('batang', 0.5), 0.4); p = grup((0.3, 0, 0), (0, 34 if kempis else -20, 0))
    kulit = bahan('bunga', 0.45); random.seed(5)
    kotak((1.9, 0.5, 1.3), kulit, (0.95, 0.42, 0), 0.24, induk=p); kotak((1.7, 0.2, 1.1), bahan('putik', 0.6), (0.95, 0.14, 0), 0.1, induk=p)
    tabung([(-0.2, -0.02, 0), (1.0, -0.02, 0.0), (2.2, -0.02, 0.0)], 0.085, bahan('kuning', 0.45, 0.25), 0.085, p)
    tabung([(1.8, 0.2, 0), (2.8, 0.2, 0.05), (4.0, 0.2, 0.0)], 0.22, bahan('tangkai', 0.5), 0.17, p)
    for atas in (1, 0):
        for i in range(5):
            for j in range(2):
                isi = 1.0 if atas or not kempis else 0.66; x = 0.27 + i * 0.34; z = (0.24 + j * 0.27) * (1 if atas else -1); q = 0.165
                m = bahan('air' if isi == 1 else 'a9cfe8', 0.22, lapis=0.8); b = bola(q, m, (x, -0.02, z), (1.0, 0.75, 0.88) if isi == 1 else (0.78 + 0.1 * random.random(), 0.45, 0.46 + 0.08 * random.random()), (0, random.uniform(-14, 14), 0), p, 24)
    if kempis:  # airnya pindah ke sela-sela sel, tidak menetes keluar
        for i in range(5):
            for j in range(2): bola(0.05 + 0.012 * (i % 2), bahan('air', 0.15, lapis=0.9), (0.44 + i * 0.34, -0.1, -0.24 - j * 0.27 + 0.03 * (i % 3)), (1, 0.8, 1.25), induk=p, sisi=16)
    return dict(lebar=1000, tinggi=820, arah=(0.1, -1, 0.16), lantai=None, sasaran=(1.95, 0, -0.12), jarak=14.6)  # kamera sama, supaya dua gambarnya bisa saling menggantikan


@gambar
def engsel_penuh(): return engsel(False)


@gambar
def engsel_kempis(): return engsel(True)


@gambar
def daun_sehat():
    g, di = daun(3.0, 1.75, 'daun', 'muda', lengkung=0.3, putar=(24, -12, 0)); tabung([(0, 0, 0), (-0.5, 0, -0.1), (-0.95, 0, -0.3)], 0.06, bahan('muda', 0.45), 0.07, g); return dict(lebar=900, tinggi=640, arah=(0.05, -0.55, 1), lantai=-0.75)


@gambar
def daun_rusak():
    L = [(0.9, 0.42, 0.24), (1.95, 0.72, 0.3), (2.35, -0.42, 0.2)]; g, di = daun(3.0, 1.75, 'daun', 'muda', lengkung=0.3, putar=(24, -12, 0), bolong=L); tabung([(0, 0, 0), (-0.5, 0, -0.1), (-0.95, 0, -0.3)], 0.06, bahan('muda', 0.45), 0.07, g)
    bercak(g, di, [(0.2, -0.45, 0.12), (0.34, -0.7, 0.09), (0.45, -0.35, 0.17), (0.6, -0.66, 0.12), (0.5, 0.35, 0.13), (0.8, 0.3, 0.1), (0.18, 0.4, 0.08)], 'cokelat', 'pucat'); return dict(lebar=900, tinggi=640, arah=(0.05, -0.55, 1), lantai=-0.75)


@gambar
def daun_pudar():
    g, di = daun(3.0, 1.75, 'e8dc5e', 'daun', lengkung=0.3, putar=(24, -12, 0)); tabung([(0, 0, 0), (-0.5, 0, -0.1), (-0.95, 0, -0.3)], 0.06, bahan('daun', 0.45), 0.07, g); return dict(lebar=900, tinggi=640, arah=(0.05, -0.55, 1), lantai=-0.75)


@gambar
def bukan_daun():
    m = bahan('langit', 0.4); silinder(0.85, 1.6, m, (0, 0, 0.8), 0.12); silinder(0.7, 0.2, bahan('6b3d22', 0.25), (0, 0, 1.52), 0.02); cincin(0.85, 0.075, m, (0, 0, 1.6)); cincin(0.48, 0.13, m, (0.95, 0, 0.85), (90, 0, 0)); return dict(lebar=760, tinggi=640, arah=(0.15, -1, 0.62))


def rumpun(n, warna, layu=0.0, induk=None, bulir=True, tinggi=2.0):
    """Rumpun gandum. layu 0 tegak, 1 rebah."""
    for i in range(n):
        a = i * 2.4 + 0.3; r = 0.12 + 0.16 * (i % 3) / 2; h = tinggi * (0.82 + 0.2 * ((i * 7) % 5) / 4) * (1 - 0.2 * layu); c = math.cos(a); d = math.sin(a) * 0.6; m = 0.25 + 1.15 * layu
        P = [(r * c, r * d, 1.05), (r * c * 1.6 + c * m * 0.15, r * d * 1.6 + d * m * 0.15, 1.05 + h * 0.5), (r * c * 2 + c * m * 0.55, r * d * 2 + d * m * 0.55, 1.05 + h * (0.93 - 0.18 * layu)), (r * c * 2 + c * m * 0.95, r * d * 2 + d * m * 0.95, 1.05 + h * (1.02 - 0.55 * layu))]
        tabung(P, 0.04, bahan(warna, 0.5), 0.028, induk)
        if bulir and i % 2 == 0:
            x, y, z = P[-1]; arah = Vector(P[-1]) - Vector(P[-2]); q = arah.to_track_quat('Z', 'Y').to_euler(); g = grup((x, y, z), induk=induk); g.rotation_euler = q
            for k in range(5):
                for s_ in (1, -1): bola(0.1, bahan('e6b93c' if layu < 0.9 else 'b98a3a', 0.5), (0.07 * s_, 0, 0.02 + k * 0.13), (0.72, 0.6, 1.15), (0, 22 * s_, 0), g, 16)
            bola(0.08, bahan('e6b93c' if layu < 0.9 else 'b98a3a', 0.5), (0, 0, 0.7), (0.7, 0.7, 1.3), induk=g, sisi=16)
        else:
            gd, _ = daun(1.1, 0.16, warna, None, 'pita', lengkung=0.7 + layu * 0.5, tebal=0.03, induk=induk, letak=(r * c * 1.3, r * d * 1.3, 1.05 + h * 0.35), putar=(0, -58 + 62 * layu, math.degrees(math.atan2(d, c))))


@gambar
def gandum():
    for x, w, layu, retak in ((-2.35, 'daun', 0.0, False), (0, 'a8b84a', 0.42, True), (2.35, 'c9a24e', 1.0, True)):
        g = grup((x, 0, 0)); pot(r=0.72, t=1.05, induk=g, tanah='3a2220' if not retak else '9a6a48', retak=retak); random.seed(3); rumpun(9, w, layu, g)
    return dict(lebar=1300, tinggi=800, arah=(0.0, -1, 0.3))


@gambar
def jagung_es():
    pot((0, 0, 0), 0.8, 1.05); tabung([(0, 0, 0.9), (0.03, 0, 2.0), (0, 0, 3.2)], 0.17, bahan('6cc63f', 0.45), 0.09)
    for z, a, p, naik in ((1.45, 0, 2.7, -40), (1.85, 182, 2.4, -46), (2.3, 35, 1.7, -54), (2.55, 150, 1.6, -58), (3.0, 100, 1.1, -72)): d, di = daun(p, 0.62, 'daun', 'muda', 'pita', lengkung=1.0, tebal=0.045, urat=0, letak=(0, 0, z), putar=(0, naik, a), lipat=0.35); ujung = (d, di(0.93, 0)) if a == 0 else ujung if z > 1.5 else None
    bpy.context.view_layer.update(); x, y, z = ujung[0].matrix_world @ Vector(ujung[1])
    es = grup((x + 0.05, y - 0.05, z + 0.36), (6, 10, 24)); k = bahan('bfe8ff', 0.12, lapis=1.0, tembus=0.35); kotak((0.72, 0.72, 0.72), k, bulat=0.13, induk=es); kotak((0.4, 0.4, 0.4), k, (-0.42, -0.5, -0.02), 0.09, (0, 0, 28), es)
    for x, z in ((0.1, -0.62), (-0.36, -0.66)): bola(0.075, bahan('air', 0.15, lapis=0.9), (x, -0.1, z), (1, 1, 1.35), induk=es, sisi=16)
    return dict(lebar=1100, tinggi=860, arah=(0.12, -1, 0.26))


def ulat_badan(letak, putar=(0, 0, 0), skala=1.0, warna='kuning'):
    g = grup(letak, putar, skala=skala)
    for i in range(6): bola(0.27 - 0.012 * abs(i - 2), bahan(warna if i % 2 else 'jingga', 0.42), (i * 0.34, 0, 0.27 + 0.16 * math.sin(i * 1.15 + 0.4)), induk=g, sisi=24)
    k = grup((-0.36, 0, 0.42), induk=g); bola(0.33, bahan('jingga', 0.42), induk=k)
    for s_ in (1, -1):
        bola(0.085, bahan('ffffff', 0.3), (-0.2, 0.15 * s_, 0.13), induk=k, sisi=18); bola(0.05, bahan('111111', 0.2), (-0.262, 0.165 * s_, 0.14), induk=k, sisi=14); tabung([(0, 0.12 * s_, 0.28), (-0.06, 0.2 * s_, 0.48)], 0.025, bahan('tinta', 0.5), 0.02, k); bola(0.055, bahan('merah', 0.4), (-0.06, 0.2 * s_, 0.5), induk=k, sisi=14)
        for i in range(1, 6): bola(0.06, bahan('tinta', 0.5), (i * 0.34, 0.2 * s_, 0.04 + 0.12 * max(0, math.sin(i * 1.15 + 0.4))), (1, 1, 1.4), induk=g, sisi=12)
    return g


@gambar
def ulat():
    L = [(2.95, 0.5, 0.33), (2.62, 0.78, 0.3), (3.3, 0.12, 0.3), (2.2, 1.0, 0.26)]; g, di = daun(3.5, 2.1, 'daun', 'muda', lengkung=0.22, bolong=L, lipat=0.1); tabung([(0, 0, 0), (-0.6, 0, -0.1), (-1.1, 0, -0.35)], 0.075, bahan('muda', 0.45), 0.09, g)
    ulat_badan((1.72, 0.18, 0.3), (0, 0, 205), 0.72); return dict(lebar=1100, tinggi=760, arah=(0.1, -0.85, 0.85), lantai=-0.6)


@gambar
def belalang():
    g, di = daun(3.6, 1.9, 'daun', 'muda', lengkung=0.2, bolong=[(3.25, 0.1, 0.34), (2.95, 0.45, 0.3)], lipat=0.1); tabung([(0, 0, 0), (-0.6, 0, -0.1)], 0.075, bahan('muda', 0.45), 0.09, g)
    b = grup((1.5, -0.05, 0.78), (0, -8, 0)); h = bahan('a9d63c', 0.4); t = bahan('5f9e2a', 0.45); bola(0.3, h, (0, 0, 0), (2.9, 0.95, 0.95), induk=b); bola(0.36, h, (0.72, 0, 0.08), (0.95, 1, 1.05), induk=b); bola(0.3, h, (1.12, 0, 0.1), (0.85, 0.95, 1.15), induk=b)
    for s_ in (1, -1):
        bola(0.1, bahan('111111', 0.15), (1.2, 0.22 * s_, 0.24), (1, 0.7, 1.2), induk=b, sisi=18); tabung([(1.25, 0.09 * s_, 0.38), (1.6, 0.2 * s_, 0.75), (2.05, 0.3 * s_, 0.72)], 0.022, bahan('tinta', 0.5), 0.012, b)
        tabung([(-0.05, 0.27 * s_, 0.0), (-0.75, 0.42 * s_, 0.85)], 0.12, t, 0.07, b); tabung([(-0.75, 0.42 * s_, 0.85), (-1.15, 0.44 * s_, -0.52)], 0.055, t, 0.04, b)
        for x in (0.45, 0.85): tabung([(x, 0.22 * s_, -0.08), (x + 0.08, 0.5 * s_, 0.05), (x + 0.15, 0.56 * s_, -0.5)], 0.05, t, 0.035, b)
        w, _ = daun(1.75, 0.42, '7fbf35', None, 'lanset', lengkung=0.12, tebal=0.03, induk=b, letak=(0.62, 0.1 * s_, 0.32), putar=(20 * s_, 2, 180 - 5 * s_))
    return dict(lebar=1100, tinggi=800, arah=(0.35, -1, 0.42), lantai=-0.5)


@gambar
def batang_belah():
    """Batang dipotong: xilem biru membawa air ke atas, floem kuning membawa gula."""
    silinder(1.25, 2.6, bahan('daun', 0.45), (0, 0, 1.3), 0.06); silinder(1.12, 0.05, bahan('d8f0b8', 0.6), (0, 0, 2.62), 0.01); silinder(0.5, 0.05, bahan('f1f8dc', 0.6), (0, 0, 2.65), 0.01)
    for i in range(8):
        a = i * math.pi / 4 + 0.2; x, y = math.cos(a), math.sin(a)
        for r, q, w in ((0.66, 0.115, 'air'), (0.92, 0.09, 'kuning')):
            t = 0.35 if (i in (5, 6)) else 0.1; silinder(q, t + 0.12, bahan(w, 0.35), (x * r, y * r, 2.62 + t / 2), 0.02); silinder(q * 0.62, 0.02, bahan('1763a5' if w == 'air' else 'b98f00', 0.6), (x * r, y * r, 2.69 + t), 0)
    a = 5.5 * math.pi / 4 + 0.2
    for z in (3.75, 4.25): bola(0.13, bahan('air', 0.15, lapis=0.9), (math.cos(a) * 0.66 - 0.18, math.sin(a) * 0.66, z - 0.35), (1, 1, 1.25))
    for z, dx in ((3.55, 0.45), (3.95, 0.5)): kotak((0.2, 0.2, 0.2), bahan('ffffff', 0.35), (math.cos(a) * 0.92 + dx, math.sin(a) * 0.92, z - 0.3), 0.04, (20, 30, 40))
    daun(1.8, 0.95, 'muda', 'daun', letak=(1.15, 0, 1.3), putar=(0, -28, -12), lengkung=0.3); return dict(lebar=960, tinggi=900, arah=(0.1, -1, 0.62))


@gambar
def domino():
    W_ = ['bunga', 'kuning', 'langit', 'muda', 'jingga']; n = 9
    for i in range(n):
        x = i * 0.62; m = [74, 62, 47, 30, 12][i] if i < 5 else 0; g = grup((x, 0, 0), (0, m, 0)); kotak((0.17, 0.78, 1.45), bahan(W_[i % 5], 0.38), (-0.085, 0, 0.725), 0.06, induk=g)
        for z in (0.45, 1.0): bola(0.085, bahan('ffffff', 0.4), (-0.176, 0, z), (0.25, 1, 1), induk=g, sisi=16)
    tangan((-0.42, 0, 1.05), (0, 20, 180), 0.62); return dict(lebar=1300, tinggi=640, arah=(-0.32, -1, 0.42))


@gambar
def baterai():
    b = grup((-1.5, 0, 0)); silinder(0.62, 2.1, bahan('tinta', 0.35), (0, 0, 1.05), 0.06, induk=b); silinder(0.63, 0.75, bahan('kuning', 0.35), (0, 0, 2.02), 0.05, induk=b); silinder(0.22, 0.2, bahan('d5dfe0', 0.25, logam=0.8), (0, 0, 2.48), 0.03, induk=b)
    kotak((0.34, 0.05, 0.09), bahan('tinta', 0.5), (0, -0.63, 2.02), 0.02, induk=b); kotak((0.09, 0.05, 0.34), bahan('tinta', 0.5), (0, -0.63, 2.02), 0.02, induk=b); kotak((0.34, 0.05, 0.09), bahan('ffffff', 0.5), (0, -0.62, 0.6), 0.02, induk=b)
    s_ = grup((1.35, 0, 1.05)); kotak((2.1, 1.0, 1.9), bahan('daun', 0.4), (0, 0.12, 0), 0.32, induk=s_); kotak((1.82, 0.8, 1.62), bahan('d9f5d0', 0.5), (0, -0.1, 0), 0.28, induk=s_); bola(0.6, bahan('9adcf5', 0.25), (0.22, -0.36, -0.1), (1, 0.4, 0.9), induk=s_); bola(0.24, bahan('ungu', 0.35), (-0.55, -0.42, 0.4), (1, 0.6, 1), induk=s_)
    for x, z in ((-0.62, -0.3), (-0.35, -0.55), (0.62, 0.55), (0.1, 0.6)): bola(0.12, bahan('muda', 0.35), (x, -0.46, z), (1.3, 0.6, 0.8), induk=s_, sisi=18)
    return dict(lebar=1100, tinggi=720, arah=(0.05, -1, 0.3))


@gambar
def saraf():
    """Saraf hewan di atas, deretan sel tumbuhan di bawah."""
    n = grup((0, 0, 1.9)); m = bahan('bunga', 0.42); bola(0.5, m, (-2.1, 0, 0), induk=n); bola(0.2, bahan('ungu', 0.35), (-2.1, -0.4, 0.05), (1, 0.6, 1), induk=n)
    for a, p in ((150, 0.75), (195, 0.85), (105, 0.7), (240, 0.72), (65, 0.55), (285, 0.55)): c, d = math.cos(math.radians(a)), math.sin(math.radians(a)); tabung([(-2.1 + 0.4 * c, 0, 0.4 * d), (-2.1 + (0.45 + p * 0.5) * c, 0.05, (0.45 + p * 0.5) * d + 0.06), (-2.1 + (0.5 + p) * c, 0, (0.5 + p) * d)], 0.12, m, 0.035, n)
    tabung([(-1.7, 0, 0), (0.3, 0, 0.1), (2.35, 0, 0)], 0.085, m, 0.07, n)
    for i in range(5): kapsul((-1.25 + i * 0.7, 0, 0.055), (-0.85 + i * 0.7, 0, 0.075), 0.19, bahan('langit', 0.4), induk=n)
    for a in (28, 0, -28): tabung([(2.3, 0, 0), (2.75, 0, 0.55 * math.sin(math.radians(a)) * 1.2), (2.95, 0, 0.8 * math.sin(math.radians(a)) * 1.3)], 0.06, m, 0.05, n); bola(0.11, bahan('kuning', 0.4), (2.98, 0, 0.8 * math.sin(math.radians(a)) * 1.3), induk=n, sisi=18)
    for i in range(6):
        t = grup((-2.45 + i * 1.02, 0, 0)); kotak((0.98, 0.7, 0.98), bahan('daun' if i != 2 else 'dcb400', 0.4), (0, 0.1, 0), 0.2, induk=t); kotak((0.8, 0.5, 0.8), bahan('d9f5d0' if i != 2 else 'kuning', 0.5), (0, -0.08, 0), 0.17, induk=t); bola(0.23, bahan('9adcf5' if i != 2 else 'fff3a8', 0.25), (0.08, -0.3, -0.03), (1, 0.5, 1), induk=t, sisi=22)
    return dict(lebar=1300, tinggi=720, arah=(0.05, -1, 0.14), lantai=None)


@gambar
def gangguan():
    kotak((1.7, 0.22, 1.7), bahan('ffffff', 0.4), (-0.9, 0.5, 1.35), 0.2); silinder(0.62, 0.12, bahan('e3ece9', 0.4), (-0.9, 0.36, 1.35), 0.03, (90, 0, 0)); silinder(0.53, 0.05, bahan('c4d3ce', 0.5), (-0.9, 0.315, 1.35), 0.01, (90, 0, 0))
    for x in (-0.22, 0.22): silinder(0.085, 0.06, bahan('tinta', 0.5), (-0.9 + x, 0.28, 1.35), 0.01, (90, 0, 0))
    P = [(2.62, 0.2, 0.09), (2.5, -0.5, 0.09), (1.55, -0.85, 0.09), (0.6, -0.95, 0.1), (-0.4, -1.0, 0.1), (0.1, -0.2, 0.14), (0.9, 0.1, 0.3), (1.0, -0.1, 1.0), (0.95, -0.15, 1.35)]; tabung(P, 0.075, bahan('merah', 0.4))
    c = grup((0.95, -0.15, 1.35), (0, -12, 0)); kotak((0.62, 0.42, 0.46), bahan('tinta', 0.4), (0, 0, 0.15), 0.12, (0, 0, 0), c)
    for y in (-0.11, 0.11): silinder(0.045, 0.42, bahan('d5dfe0', 0.25, logam=0.8), (-0.48, y, 0.15), 0.01, (0, 90, 0), c)
    k = grup((2.7, 0.55, 0)); silinder(0.5, 0.14, bahan('kuning', 0.4), (0, 0, 0.07), 0.04, induk=k); tabung([(0, 0, 0.1), (0.1, 0, 1.1), (-0.35, 0, 1.85)], 0.06, bahan('tinta', 0.4), induk=k); silinder(0.52, 0.62, bahan('kuning', 0.4), (-0.55, 0, 1.75), 0.04, (0, 38, 0), k, r2=0.2); bola(0.24, bahan('fff6c4', 0.3, 2.5), (-0.72, 0, 1.52), induk=k)
    return dict(lebar=1200, tinggi=760, arah=(0.05, -1, 0.36))


@gambar
def rekam_video():
    pot((-1.5, 0.2, 0), 0.72, 0.95); t = grup((-1.5, 0.2, 0.85)); tabung([(0, 0, 0), (0.05, 0, 0.8), (0, 0, 1.5)], 0.085, bahan('batang', 0.5), 0.06, t)
    for z, a, kl in ((1.45, 10, -16), (1.0, 165, -20), (1.5, 100, -40), (0.75, -60, -12)): h = grup((0, 0, z), (0, 0, a), t, 0.5); daun_malu(lambda u, k: 1.0 if (a == 10 and u > 0.45) else 0.0, kl, induk=h)
    r = grup((-0.35, -0.95, 0.03), (0, 0, 4)); kotak((3.0, 0.4, 0.06), bahan('kuning', 0.4), bulat=0.03, induk=r)
    for i in range(15): kotak((0.025, 0.2 if i % 5 == 0 else 0.11, 0.012), bahan('tinta', 0.5), (-1.4 + i * 0.2, 0.09 if i % 5 == 0 else 0.13, 0.036), 0.002, induk=r)
    h = grup((2.0, -0.3, 1.5), (0, 0, -62)); kotak((1.05, 0.13, 2.0), bahan('tinta', 0.3), bulat=0.14, induk=h); kotak((0.92, 0.03, 1.82), bahan('tunas' if 'tunas' in W else 'b9ecb4', 0.3, 0.25), (0, -0.07, 0), 0.1, induk=h); silinder(0.12, 0.03, bahan('merah', 0.3, 0.4), (0, -0.09, -0.68), 0.01, (90, 0, 0), h)
    d, _ = daun(0.75, 0.42, 'daun', 'muda', induk=h, letak=(-0.3, -0.12, 0.05), putar=(90, -30, 0), tebal=0.03)
    kotak((0.5, 0.36, 0.2), bahan('jingga', 0.4), (0, 0.05, -1.05), 0.06, induk=h)
    for a in (20, 140, 260): c, s_ = math.cos(math.radians(a)), math.sin(math.radians(a)); tabung([(2.0, -0.25, 0.55), (2.0 + 0.62 * c, -0.25 + 0.62 * s_, 0.04)], 0.055, bahan('jingga', 0.4), 0.05)
    tabung([(2.0, -0.25, 0.5), (2.0, -0.27, 0.75)], 0.075, bahan('jingga', 0.4)); return dict(lebar=1200, tinggi=840, arah=(0.22, -1, 0.42))


@gambar
def rumah_kaca():
    k = bahan('d6f1ff', 0.08, lapis=1.0, tembus=0.88); f = bahan('ffffff', 0.4); w, p, h = 3.6, 2.4, 1.5; kotak((w + 0.5, p + 0.5, 0.2), bahan('jingga', 0.5), (0, 0, 0.1), 0.08); kotak((w, p, 0.16), bahan('tanah', 0.9, lapis=0), (0, 0, 0.22), 0.05)
    for x in (-w / 2, -w / 6, w / 6, w / 2):
        for y in (-p / 2, p / 2): tabung([(x, y, 0.2), (x, y, 0.2 + h)], 0.05, f); tabung([(x, y, 0.2 + h), (x, 0, 0.2 + h + 0.85)], 0.05, f)
    for y, z in ((-p / 2, 0.2 + h), (p / 2, 0.2 + h), (0, 1.05 + h)): tabung([(-w / 2, y, z), (w / 2, y, z)], 0.055, f)
    for i in range(3):
        x = -w / 3 + i * w / 3; kotak((w / 3 - 0.14, 0.03, h - 0.12), k, (x, p / 2, 0.2 + h / 2), 0.01)
        for s_ in (1, -1): kotak((w / 3 - 0.14, math.hypot(p / 2, 0.85) - 0.12, 0.03), k, (x, s_ * p / 4, 0.2 + h + 0.425), 0.01, (-s_ * math.degrees(math.atan2(0.85, p / 2)), 0, 0))
    for i in range(4):
        x = -1.3 + i * 0.87; tabung([(x, -0.55, 0.25), (x + 0.03, -0.55, 0.9), (x, -0.55, 1.45)], 0.05, bahan('6cc63f', 0.45), 0.035)
        for z, a in ((0.6, 20), (0.8, 200), (1.05, -40), (1.2, 150), (1.4, 60)): daun(0.55, 0.34, 'daun', None, letak=(x, -0.55, z), putar=(0, -25, a + i * 30), tebal=0.03)
        for z, dx in ((0.7, 0.16), (0.98, -0.17), (1.22, 0.14)): bola(0.115, bahan('merah', 0.25, lapis=0.8), (x + dx, -0.74, z), sisi=20)
    kotak((0.62, 0.3, 0.5), bahan('tinta', 0.35), (2.45, -1.15, 0.45), 0.08); kotak((0.46, 0.03, 0.3), bahan('kuning', 0.35, 0.5), (2.45, -1.31, 0.5), 0.03); tabung([(2.2, -1.15, 0.4), (1.9, -1.35, 0.22), (1.5, -1.0, 0.5), (1.33, -0.6, 0.75)], 0.03, bahan('kuning', 0.4)); silinder(0.09, 0.05, bahan('d5dfe0', 0.3, logam=0.7), (1.32, -0.61, 0.76), 0.01, (90, 0, 0)); return dict(lebar=1200, tinggi=900, arah=(0.5, -1, 0.48))


@gambar
def kaca_pembesar():
    g, di = daun(3.2, 1.9, 'daun', 'muda', lengkung=0.12, lipat=0.06, putar=(0, 0, 14)); k = grup((1.75, 0.2, 0.75), (16, -8, 0)); cincin(0.95, 0.12, bahan('tinta', 0.35), induk=k); silinder(0.9, 0.05, bahan('eaf8ff', 0.02, tembus=0.93, lapis=1.0), bulat=0.01, induk=k); a = math.radians(-38)
    kapsul((math.cos(a) * 1.05, math.sin(a) * 1.05, 0), (math.cos(a) * 1.35, math.sin(a) * 1.35, 0), 0.09, bahan('d5dfe0', 0.25, logam=0.7), induk=k); kapsul((math.cos(a) * 1.45, math.sin(a) * 1.45, 0), (math.cos(a) * 2.6, math.sin(a) * 2.6, 0), 0.17, bahan('bunga', 0.4), 0.2, k)
    P = [(-0.72, 0), (-0.38, 0), (-0.25, 0.5), (-0.05, -0.38), (0.1, 0.12), (0.22, 0), (0.72, 0)]
    for (x, y), (x2, y2) in zip(P, P[1:]): kapsul((x, y, 0.09), (x2, y2, 0.09), 0.045, bahan('kuning', 0.35, 0.5), induk=k)
    return dict(lebar=1050, tinggi=800, arah=(0.05, -0.75, 1), lantai=-0.25)


@gambar
def buku():
    for s_ in (1, -1):
        g = grup((0, 0, 0.12), (0, -9 * s_, 0)); kotak((1.75, 2.4, 0.09), bahan('tinta', 0.4), (0.9 * s_, 0, -0.09), 0.04, induk=g)
        for i in range(3): kotak((1.62 - 0.03 * i, 2.22, 0.07), bahan('ffffff' if i % 2 == 0 else 'eef3f1', 0.6), (0.85 * s_, 0, 0.0 + 0.07 * i), 0.03, induk=g)
        for i in range(6): kotak((1.15 if i % 3 != 2 else 0.7, 0.07, 0.012), bahan('bunga' if i == 0 else 'c4d3ce', 0.6), (0.85 * s_ - (0.22 if i % 3 == 2 else 0), 0.8 - i * 0.28, 0.18), 0.004, induk=g)
    tabung([(0, 0, 0.1), (0.05, 0, 0.8), (-0.04, 0, 1.5)], 0.07, bahan('6cc63f', 0.45), 0.05)
    for z, a, p in ((0.95, 10, 1.15), (1.2, 175, 1.05), (1.48, 75, 0.7)): daun(p, p * 0.6, 'daun', 'muda', letak=(0, 0, z), putar=(0, -32, a), tebal=0.045, urat=4)
    return dict(lebar=960, tinggi=820, arah=(0.15, -1, 0.72))


# --- Untuk aplikasi Android ---
def denyut(P, r, m, induk=None, z=0.0):
    """Garis denyut timbul. Ruasnya dilebur menjadi satu benda, supaya tikungannya tidak berbayang dari dalam."""
    lama = set(bpy.data.objects)
    for (x, y), (x2, y2) in zip(P, P[1:]): kapsul((x, y, z), (x2, y2, z), r, m, induk=induk)
    ruas = [o for o in bpy.data.objects if o not in lama and o.type == 'MESH']
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
    for o in ruas: o.select_set(True)
    bpy.context.view_layer.objects.active = ruas[0]; bpy.ops.object.join(); o = bpy.context.object
    lebur = o.modifiers.new('lebur', 'REMESH'); lebur.mode = 'VOXEL'; lebur.voxel_size = r / 7; lebur.use_smooth_shade = True
    halus = o.modifiers.new('halus', 'SMOOTH'); halus.iterations = 6; halus.factor = 0.5; return o


@gambar
def daun_tunas():
    """Daun yang membuka di sulur belajar. Pangkalnya di kiri bawah, tempat ia menempel pada sulur."""
    g = grup((0, 0, 0), (0, 0, 40)); tabung([(-0.5, -0.12, 0), (-0.2, -0.02, 0.05), (0.12, 0, 0.03)], 0.075, bahan('6cc63f', 0.45), 0.06, g)
    daun(2.5, 1.65, 'daun', 'muda', lengkung=0.1, lipat=0.12, tebal=0.09, urat=5, induk=g); return dict(lebar=700, tinggi=700, arah=(0.05, -0.55, 1), lantai=None)


@gambar
def ikon_daun():
    """Ikon aplikasi: daun mainan dengan garis denyut timbul."""
    g = grup((0, 0, 0), (0, 0, 42)); tabung([(-0.42, -0.1, 0), (-0.15, -0.02, 0.06), (0.15, 0, 0.04)], 0.13, bahan('14804a', 0.4), 0.1, g)
    daun(2.55, 2.2, 'daun', None, lengkung=0.05, lipat=0.05, tebal=0.24, induk=g, kasar=0.34)
    p = grup((0.88, 0.8, 0.32), (4, -4, 0)); denyut([(-0.6, -0.08), (-0.34, -0.08), (-0.14, 0.44), (0.12, -0.5), (0.3, -0.08), (0.56, -0.08)], 0.1, bahan('kuning', 0.36, 0.12), p); return dict(lebar=1000, tinggi=1000, arah=(0.05, -0.5, 1), lantai=None)


@gambar
def jurnal():
    g = grup((0, 0, 0), (0, 0, 9)); kotak((2.3, 3.0, 0.16), bahan('bunga', 0.42), (0, 0, 0.08), 0.12, induk=g); kotak((2.1, 2.82, 0.2), bahan('ffffff', 0.6), (0.06, 0, 0.22), 0.05, induk=g); kotak((2.3, 3.0, 0.14), bahan('bunga', 0.42), (0, 0, 0.37), 0.12, induk=g)
    silinder(0.13, 3.0, bahan('ffb3d1', 0.4), (-1.13, 0, 0.22), 0.05, (90, 0, 0), g)
    f = grup((0.16, 0.12, 0.47), (0, 0, -7), g); kotak((1.45, 1.75, 0.05), bahan('ffffff', 0.5), (0, 0, 0), 0.05, induk=f); kotak((1.22, 1.22, 0.03), bahan('b3e4ff', 0.5), (0, 0.16, 0.03), 0.03, induk=f)
    daun(1.15, 0.72, 'daun', 'muda', induk=f, letak=(-0.42, -0.22, 0.08), putar=(0, -4, 42), tebal=0.05, urat=4, lengkung=0.12)
    kotak((0.34, 0.9, 0.03), bahan('kuning', 0.5), (0.62, -1.24, 0.3), 0.01, (0, 0, 0), g); return dict(lebar=860, tinggi=860, arah=(0.18, -0.85, 1))


@gambar
def hp_getar():
    g = grup((0, 0, 1.75), (0, 8, 0)); kotak((1.75, 0.24, 3.3), bahan('tinta', 0.3), bulat=0.24, induk=g); kotak((1.55, 0.05, 3.05), bahan('kuning', 0.35, 0.2), (0, -0.11, 0), 0.16, induk=g)
    p = grup((0, -0.17, 0), (90, 0, 0), g); denyut([(-0.62, -0.06), (-0.34, -0.06), (-0.18, 0.5), (0.06, -0.55), (0.24, 0.1), (0.34, -0.06), (0.62, -0.06)], 0.06, bahan('tinta', 0.35), p)
    for s_ in (1, -1):
        for i, (d, h) in enumerate(((1.3, 0.75), (1.68, 0.5))): tabung([(s_ * d, 0, -h), (s_ * (d + 0.16), 0, 0), (s_ * d, 0, h)], 0.085 - 0.012 * i, bahan('bunga', 0.42), induk=g)
    return dict(lebar=900, tinggi=860, arah=(0.12, -1, 0.14), lantai=0.0)


for n in (nama.split(',') if nama != 'semua' else list(G)):
    t0 = time.time(); mulai(); o = G[n](); o.setdefault('contoh', CONTOH); t1 = time.time(); potret(os.path.join(ke, n + '.png'), **o); print('JADI', n, 'contoh', o['contoh'], 'bentuk %.0f d, potret %.0f d' % (t1 - t0, time.time() - t1), flush=True)
