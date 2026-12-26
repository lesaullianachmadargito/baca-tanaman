"""Perpustakaan kecil untuk gambar bergaya mainan vinil. Dijalankan di dalam Blender 4.5."""
import math, os, random
import bmesh
import bpy
from mathutils import Vector, Matrix, Euler

W = dict(daun='1f9e52', muda='6cc63f', tua='14804a', tangkai='7a4a5c', batang='8a4f55', bunga='ff5fa2', putik='ffd6e8', pot='ff8a3d', tanah='4a2c2a',
         kuning='ffd91f', putih='ffffff', langit='4cc4ff', merah='f2415c', tinta='0b3b34', ungu='8f5bff', air='2f9df0', kulit='f2b48c', cokelat='8a5630', pucat='e3d96a', jingga='ff8a3d', kabut='edf5f2', abu='c4d3ce')


def linear(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in v] + [1.0]


_bahan = {}


def bahan(warna, kasar=0.42, nyala=0.0, tembus=0.0, lapis=0.35, serap=0.0, logam=0.0):
    """Vinil: warna rata dan pantulan lembut. `tembus` untuk kaca dan air, `nyala` untuk sinyal, `serap` untuk daun yang ditembus cahaya."""
    k = (warna, kasar, nyala, tembus, lapis, serap, logam)
    if k in _bahan:
        return _bahan[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']; c = linear(W.get(warna, warna))
    p.inputs['Base Color'].default_value = c; p.inputs['Roughness'].default_value = kasar; p.inputs['Metallic'].default_value = logam
    p.inputs['Coat Weight'].default_value = lapis; p.inputs['Coat Roughness'].default_value = 0.25
    p.inputs['Sheen Weight'].default_value = 0.15; p.inputs['Sheen Roughness'].default_value = 0.5
    if nyala: p.inputs['Emission Color'].default_value = c; p.inputs['Emission Strength'].default_value = nyala
    if tembus >= 0.9: p.inputs['Alpha'].default_value = 0.3  # kaca tipis: bening, bayangannya ikut terang
    if tembus: p.inputs['Transmission Weight'].default_value = tembus; p.inputs['IOR'].default_value = 1.3
    if serap: p.inputs['Subsurface Weight'].default_value = serap; p.inputs['Subsurface Radius'].default_value = (0.08, 0.14, 0.04)
    _bahan[k] = m
    return m


def mulai():
    bpy.ops.wm.read_factory_settings(use_empty=True); _bahan.clear(); _jala.clear(); random.seed(7)


def _objek(nama, data, induk=None):
    o = bpy.data.objects.new(nama, data); bpy.context.scene.collection.objects.link(o)
    if induk: o.parent = induk
    return o


def grup(letak=(0, 0, 0), putar=(0, 0, 0), induk=None, skala=1.0):
    o = _objek('grup', None, induk); o.location = letak; o.rotation_euler = [math.radians(a) for a in putar]
    o.scale = (skala,) * 3 if isinstance(skala, (int, float)) else skala
    return o


def _selesai(o, m, letak, putar, skala, induk, halus=True):
    o.location = letak; o.rotation_euler = [math.radians(a) for a in putar]
    o.scale = (skala,) * 3 if isinstance(skala, (int, float)) else skala
    if m: o.data.materials.append(m)
    if halus: o.data.shade_smooth()
    if induk: o.parent = induk
    return o


_jala = {}


def bola(r, m, letak=(0, 0, 0), skala=1.0, putar=(0, 0, 0), induk=None, sisi=32):
    """Semua bola dengan bahan dan kehalusan yang sama memakai satu jala, supaya hemat memori."""
    k = (m.name, sisi)
    if k not in _jala:
        b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=sisi, v_segments=sisi // 2, radius=1); d = bpy.data.meshes.new('bola'); b.to_mesh(d); b.free(); d.shade_smooth(); d.materials.append(m); _jala[k] = d
    x, y, z = (skala,) * 3 if isinstance(skala, (int, float)) else skala
    return _selesai(_objek('bola', _jala[k]), None, letak, putar, (r * x, r * y, r * z), induk, halus=False)


def kotak(uk, m, letak=(0, 0, 0), bulat=0.08, putar=(0, 0, 0), induk=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = uk; bpy.ops.object.transform_apply(location=False, rotation=False)
    b = o.modifiers.new('b', 'BEVEL'); b.width = min(bulat, min(uk) * 0.499); b.segments = 6
    return _selesai(o, m, letak, putar, 1, induk)


def silinder(r, t, m, letak=(0, 0, 0), bulat=0.03, putar=(0, 0, 0), induk=None, r2=None, sisi=64):
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r if r2 is None else r2, depth=t, vertices=sisi); o = bpy.context.object
    if bulat: b = o.modifiers.new('b', 'BEVEL'); b.width = bulat; b.segments = 4; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    return _selesai(o, m, letak, putar, 1, induk)


def cincin(R, r, m, letak=(0, 0, 0), putar=(0, 0, 0), induk=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=20); return _selesai(bpy.context.object, m, letak, putar, 1, induk)


def tabung(titik, r, m, r2=None, induk=None, letak=(0, 0, 0), putar=(0, 0, 0)):
    """Tabung halus lewat titik-titik, bisa menipis ke ujung."""
    c = bpy.data.curves.new('tabung', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1.0; c.bevel_resolution = 6; c.resolution_u = 10; c.use_fill_caps = True
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(titik) - 1); r2 = r if r2 is None else r2
    for i, (p, t) in enumerate(zip(s.bezier_points, titik)):
        p.co = t; p.handle_left_type = p.handle_right_type = 'AUTO'; p.radius = r + (r2 - r) * i / max(1, len(titik) - 1)
    o = _objek('tabung', c, induk); o.location = letak; o.rotation_euler = [math.radians(a) for a in putar]; c.materials.append(m)
    for p, q in ((titik[0], r), (titik[-1], r2)): u = bola(q * 0.995, m, p, sisi=20); u.parent = o
    return o


def kapsul(a, b, r, m, r2=None, induk=None): return tabung([a, b], r, m, r2, induk)


def jala(nama, titik, muka, m, induk=None, tebal=0.0, haluskan=0, letak=(0, 0, 0), putar=(0, 0, 0)):
    d = bpy.data.meshes.new(nama); d.from_pydata(titik, [], muka); d.update(); o = _objek(nama, d, induk)
    if tebal: s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = tebal; s.offset = 0
    if haluskan: s = o.modifiers.new('h', 'SUBSURF'); s.levels = s.render_levels = haluskan
    return _selesai(o, m, letak, putar, 1, induk)


def bentuk_daun(u, bentuk='bulat'):
    """Setengah lebar daun pada jarak u (0 pangkal, 1 ujung), nilai 0 sampai 1."""
    if bentuk == 'pita': return min(1, (u * 7) ** 0.7) * (1 - u ** 3.2) ** 0.8
    if bentuk == 'lanset': return (math.sin(math.pi * u ** 0.72)) ** 0.9
    return (math.sin(math.pi * u ** 0.62)) ** 0.72


def daun(panjang=2.0, lebar=1.1, warna='daun', tulang='muda', bentuk='bulat', lengkung=0.25, lipat=0.18, tebal=0.05, urat=5, induk=None, letak=(0, 0, 0), putar=(0, 0, 0), bolong=(), kasar=0.42, tepi=0.0):
    """Daun tebal dengan ibu tulang dan urat. Pangkal di titik nol, ujung ke arah +X, muka atas ke +Z. `bolong`: lubang gigitan (u, v, r) pada bidang daun."""
    g = grup(letak, putar, induk); nu, nv = 48, 20; T = []; F = []

    def di(u, v):
        w = bentuk_daun(min(0.9995, max(0.0005, u)), bentuk) * lebar / 2 * (1 + tepi * math.sin(u * 40) * abs(v))
        return ((u * panjang), v * w, lengkung * math.sin(math.pi * u) * panjang * 0.35 - lengkung * u * u * panjang * 0.3 + lipat * abs(v) ** 1.5 * w)
    for i in range(nu + 1):
        for j in range(nv + 1): T.append(di(i / nu, j / nv * 2 - 1))
    for i in range(nu):
        for j in range(nv):
            cx, cy, _ = di((i + 0.5) / nu, (j + 0.5) / nv * 2 - 1)
            if any(math.hypot(cx - x, cy - y) < r for x, y, r in bolong): continue
            a = i * (nv + 1) + j; F.append((a, a + nv + 1, a + nv + 2, a + 1))
    o = jala('daun', T, F, bahan(warna, kasar, serap=0.12), g, tebal=tebal, haluskan=1)
    if tulang:
        mt = bahan(tulang, 0.45); naik = tebal * 0.55
        tabung([(x, y, z + naik) for x, y, z in (di(u, 0) for u in [i / 10 * 0.96 for i in range(11)])], 0.032 * lebar ** 0.5, mt, 0.008, g)
        for k in range(urat):
            u0 = 0.14 + 0.66 * k / max(1, urat - 1)
            for s in (1, -1):
                L = []
                for t in (0, 0.35, 0.7, 0.92): u = min(0.97, u0 + 0.16 * t + 0.05 * t * t); x, y, z = di(u, s * t * 0.9); L.append((x, y, z + naik * 0.8))
                if not any(math.hypot(p[0] - x, p[1] - y) < r for p in L for x, y, r in bolong): tabung(L, 0.013 * lebar ** 0.5, mt, 0.005, g)
    g['di'] = 1
    return g, di


def bercak(g, di, titik, warna='cokelat', cincin_w=None, tebal=0.05):
    """Bercak timbul di muka daun. titik: (u, v, besar)."""
    for u, v, r in titik:
        x, y, z = di(u, v)
        if cincin_w: bola(r * 1.5, bahan(cincin_w, 0.5), (x, y, z + tebal * 0.32), (1, 0.92, 0.16), (0, 0, random.uniform(0, 90)), g, 20)
        bola(r, bahan(warna, 0.6), (x, y, z + tebal * 0.55), (1, 0.85, 0.22), (0, 0, random.uniform(0, 90)), g, 20)


def pot(letak=(0, 0, 0), r=0.8, t=1.1, warna='pot', tanah='tanah', induk=None, retak=False):
    g = grup(letak, induk=induk); m = bahan(warna, 0.5)
    silinder(r * 0.74, t * 0.8, m, (0, 0, t * 0.4), 0.05, induk=g, r2=r * 0.93); silinder(r * 1.06, t * 0.24, m, (0, 0, t * 0.88), 0.06, induk=g)
    bola(r * 0.9, bahan(tanah, 0.9, lapis=0), (0, 0, t * 0.97), (1, 1, 0.16), induk=g)
    if retak:
        for a in range(5): b = a * 1.25 + 0.3; tabung([(0.1 * math.cos(b), 0.1 * math.sin(b), t * 0.97 + r * 0.146), (r * 0.4 * math.cos(b + 0.25), r * 0.4 * math.sin(b + 0.25), t * 0.97 + r * 0.128), (r * 0.72 * math.cos(b), r * 0.72 * math.sin(b), t * 0.97 + r * 0.085)], 0.018, bahan('2b1716', 0.9, lapis=0), 0.006, g)
    return g


def satukan(objek, m, ukuran=0.03, haluskan=6):
    """Melebur beberapa bentuk menjadi satu, seperti tanah liat."""
    bpy.ops.object.select_all(action='DESELECT'); semua = []
    for o in objek:
        for x in [o, *o.children_recursive]:
            if x.type in ('MESH', 'CURVE'): semua.append(x)
    bpy.context.view_layer.update()
    for x in semua: x.select_set(True)
    bpy.context.view_layer.objects.active = semua[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.join()
    o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(m)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = ukuran; r.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = haluskan; s.factor = 0.6
    return o


def tangan(letak=(0, 0, 0), putar=(0, 0, 0), skala=1.0, induk=None, warna='kulit', lengan='bunga'):
    """Tangan mainan yang menunjuk. Ujung telunjuk di titik nol, tangan memanjang ke arah +X."""
    m = bahan(warna, 0.5, serap=0.1); k = lambda a, b, r, r2=None: kapsul(a, b, r, m, r2)
    b = [k((0.13, 0, 0), (0.78, 0, 0.1), 0.125, 0.14), k((0.78, 0, 0.1), (1.35, 0, 0.12), 0.145, 0.2), k((1.0, 0.0, 0.08), (1.75, 0.05, 0.1), 0.24, 0.3), k((1.05, 0.0, -0.2), (1.75, 0, -0.18), 0.2, 0.27),
         k((0.98, 0, -0.17), (0.86, -0.12, -0.36), 0.13), k((1.12, 0.02, -0.38), (0.98, -0.12, -0.52), 0.125), k((1.3, 0.02, -0.52), (1.16, -0.1, -0.64), 0.11), k((1.5, -0.2, 0.05), (1.02, -0.34, -0.05), 0.15, 0.12), k((1.75, 0.02, -0.02), (2.2, 0.02, -0.02), 0.27, 0.25)]
    o = satukan(b, m, 0.035, 8); g = grup(letak, putar, induk, skala); o.parent = g
    if lengan: silinder(0.36, 0.75, bahan(lengan, 0.55), (2.5, 0.02, -0.02), 0.1, (0, 90, 0), g)
    return g


def lingkup(objek):
    """Kotak pembatas dunia untuk semua bentuk di bawah objek."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
    for o in objek:
        for x in [o, *o.children_recursive]:
            if x.type in ('MESH', 'CURVE') and not x.get('abaikan'): e = x.evaluated_get(dg); P += [e.matrix_world @ Vector(c) for c in e.bound_box]
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])


def potret(berkas, lebar=900, tinggi=900, arah=(0.25, -1.0, 0.42), sasaran=None, jarak=None, isi=0.9, lantai=0.0, contoh=128, fov=24, gelap=0.42, terang=1.0, tepi=1.0):
    """Cahaya studio, lantai penangkap bayangan, latar tembus, lalu render. `isi`: bagian bingkai yang terisi."""
    s = bpy.context.scene; akar = [o for o in s.objects if o.parent is None and o.type in ('MESH', 'CURVE', 'EMPTY')]; lo, hi = lingkup(akar); tengah = (lo + hi) / 2 if sasaran is None else Vector(sasaran)
    besar = max((hi - lo).length / 2, 0.1)
    if lantai is not None:
        bpy.ops.mesh.primitive_plane_add(size=besar * 30, location=(0, 0, lantai)); p = bpy.context.object; p.is_shadow_catcher = True; p.data.materials.append(bahan('ffffff', 0.9, lapis=0))
    v = Vector(arah).normalized(); k = bpy.data.cameras.new('k'); k.lens_unit = 'FOV'; k.angle = math.radians(fov); ko = _objek('k', k)
    s.render.resolution_x, s.render.resolution_y = lebar, tinggi; s.render.resolution_percentage = int(os.environ.get('PERSEN', 100))
    ko.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); bpy.context.view_layer.update()
    if jarak is None:  # mundur sampai semua titik masuk bingkai
        R = ko.rotation_euler.to_matrix(); dg = bpy.context.evaluated_depsgraph_get(); P = []
        for o in akar:
            for x in [o, *o.children_recursive]:
                if x.type in ('MESH', 'CURVE') and not x.get('abaikan'):
                    e = x.evaluated_get(dg); d = e.to_mesh(); n = max(1, len(d.vertices) // 300); P += [e.matrix_world @ d.vertices[i].co for i in range(0, len(d.vertices), n)]; e.to_mesh_clear()
        th = math.tan(k.angle / 2); tx, ty = (th, th * tinggi / lebar) if lebar >= tinggi else (th * lebar / tinggi, th); L = [R.transposed() @ (p - tengah) for p in P]
        cx = cy = 0.0; jarak = 5.0
        for _ in range(40):
            xs = [(q.x - cx) / (jarak - q.z) for q in L]; ys = [(q.y - cy) / (jarak - q.z) for q in L]
            cx += (max(xs) + min(xs)) / 2 * jarak * 0.8; cy += (max(ys) + min(ys)) / 2 * jarak * 0.8; f = max((max(xs) - min(xs)) / 2 / tx, (max(ys) - min(ys)) / 2 / ty) / isi; jarak = max(besar * 0.6, jarak * (0.4 + 0.6 * f))
        tengah = tengah + R @ Vector((cx, cy, 0))
    ko.location = tengah + v * jarak; s.camera = ko

    def lampu(ke, daya, uk, warna):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = daya * besar * besar; l.size = uk * besar; l.color = linear(warna)[:3]; o = _objek('l', l); o.location = tengah + Vector(ke) * besar; o.rotation_euler = Vector(ke).to_track_quat('Z', 'Y').to_euler()
    lampu((2.2, -2.4, 4.0), 215 * terang, 1.6, 'fff3dc'); lampu((-3.4, 2.6, 2.0), 150 * tepi, 2.0, 'ffb7dc'); lampu((-3.0, -3.4, 1.4), 34 * terang, 3.0, 'dff6ff')
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = linear('dcefff'); w.node_tree.nodes['Background'].inputs[1].default_value = gelap
    s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = contoh; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.012; c.use_denoising = os.environ.get('HALUS') == '1'; c.denoising_use_gpu = False; c.denoising_prefilter = 'FAST'; c.sample_clamp_indirect = 3.0; c.max_bounces = 5; c.transparent_max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.film_exposure = 1.0
    s.render.threads_mode = 'FIXED'; s.render.threads = 6; s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.use_persistent_data = False
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'; s.render.filepath = str(berkas); bpy.ops.render.render(write_still=True)
