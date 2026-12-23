# Общий набор моделлера. Вся геометрия задаётся в координатах three.js (Y вверх, лицо в +Z), в Blender переводится при сборке.
import bpy, bmesh, math, os
from math import sin, cos, pi, radians
from mathutils import Matrix, Vector, Euler

ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models')
COL = dict(plastic_cream='e9d9b8', plastic_black='26221f', plastic_red='c8372d', plastic_grey='8d8a84', chrome='dddddd', brass='c99a45', metal='b9b9b4', metal_dark='4b4a48',
  ceramic_white='f4efe6', enamel_red='c2342b', enamel_cream='efe0bd', enamel_mint='8fc0ac', choco='5a2f1a', choco_dark='35190e', choco_wet='4a2412', caramel='d9902f', wafer='e0b169',
  foil_gold='d8a640', wrapper_red='c5281f', wood_light='c48a4f', wood_dark='4a2a1a', rubber='1e1b1a', leaf='4e7a3a', soil='3a261a', fabric_red='9c2f2a', fabric_mint='7da796', skin='e8b08c', nail='f0c4b0')
SLOT = {n: i for i, n in enumerate(['laptop_base', 'laptop_lid', 'desk_phone', 'phone_handset', 'mug', 'stamp', 'twips_wrapped', 'twips_stick', 'twips_bitten', 'desk_lamp', 'plant', 'visitor_chair', 'trophy', 'sorter_robot', 'hand_r'])}
TO_BL = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # three → blender

def scene():
    s = bpy.data.scenes.get('ChocoHR') or bpy.data.scenes.new('ChocoHR')
    bpy.context.window.scene = s
    return s

def material(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    h = COL[name]; c = [(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)] + [1]
    m.diffuse_color = c; m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    if b: b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = 0.6
    return m

def collection(name):
    """Чистая коллекция модели внутри сцены ChocoHR; удаляются только собственные прежние объекты."""
    s = scene(); c = bpy.data.collections.get('choco_' + name)
    if c is None: c = bpy.data.collections.new('choco_' + name)
    if c.name not in s.collection.children: s.collection.children.link(c)
    for o in list(c.objects):
        d = o.data; bpy.data.objects.remove(o)
        if d and d.users == 0: (bpy.data.meshes if isinstance(d, bpy.types.Mesh) else bpy.data.armatures).remove(d)
    return c

def xf(pos=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    # Порядок поворота как в three.js (XYZ): R = Rx·Ry·Rz
    r = Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[2], 4, 'Z')
    return Matrix.Translation(pos) @ r @ Matrix.Diagonal((*scale, 1))

def spline(pts, n):
    """Catmull–Rom через точки любой размерности, n отрезков на пролёт."""
    p = [tuple(map(float, q)) for q in pts]; out = []
    ext = [tuple(2 * a - b for a, b in zip(p[0], p[1]))] + p + [tuple(2 * a - b for a, b in zip(p[-1], p[-2]))]
    for i in range(1, len(ext) - 2):
        for k in range(n):
            t = k / n; a, b, c, d = ext[i - 1:i + 3]
            out.append(tuple(0.5 * (2 * q + (r - o) * t + (2 * o - 5 * q + 4 * r - s) * t * t + (3 * q - o - 3 * r + s) * t ** 3) for o, q, r, s in zip(a, b, c, d)))
    return out + [p[-1]]

def superellipse(w, d, n=24, p=4.0, dense=False):
    """Кольцо (x, z) скруглённого прямоугольника; dense — точки гуще на углах."""
    r = []
    if dense:
        g = lambda v: math.copysign(abs(v) ** (2 / p), v); return [(g(cos(2 * pi * (i + .5) / n)) * w / 2, g(sin(2 * pi * (i + .5) / n)) * d / 2) for i in range(n)]
    for i in range(n):
        a = 2 * pi * (i + .5) / n; c, s = cos(a), sin(a); k = (abs(c) ** p + abs(s) ** p) ** (-1 / p); r.append((c * k * w / 2, s * k * d / 2))
    return r

class Obj:
    def __init__(self, name, mats, pos=(0, 0, 0), rot=(0, 0, 0), sharp=50):
        self.name, self.mats, self.m, self.sharp = name, mats, xf(pos, rot), sharp
        self.v, self.f, self.fm = [], [], []
    def raw(self, verts, faces, mat, m=None):
        m = m or Matrix(); o = len(self.v); flip = m.determinant() < 0
        self.v += [m @ Vector(p) for p in verts]
        for f in faces: self.f.append(tuple(o + i for i in (reversed(f) if flip else f))); self.fm.append(self.mats.index(mat))
        return self
    def bm(self, bm, mat, m=None):
        bm.verts.index_update(); self.raw([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], mat, m); bm.free(); return self
    def box(self, w, h, d, mat, pos=(0, 0, 0), rot=(0, 0, 0), r=.004, seg=2, open_bottom=False, taper=1):
        """Брусок с центром в pos; taper — сужение верха."""
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
        for v in b.verts:
            k = taper if v.co.y > 0 else 1; v.co = Vector((v.co.x * w * k, v.co.y * h, v.co.z * d * k))
        if open_bottom: bmesh.ops.delete(b, geom=[f for f in b.faces if f.calc_center_median().y < -h / 2 + 1e-6], context='FACES_ONLY')
        if r > 0: bmesh.ops.bevel(b, geom=[e for e in b.edges if not e.is_boundary], offset=min(r, w / 2.05, h / 2.05, d / 2.05), segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        return self.bm(b, mat, xf(pos, rot))
    def lathe(self, pts, mat, pos=(0, 0, 0), rot=(0, 0, 0), seg=24, scale=(1, 1, 1), arc=None):
        """pts: [(радиус, высота)] снизу вверх по наружной стороне, ось Y."""
        v, f, rows = [], [], []
        for r, y in pts:
            if r < 1e-6: rows.append([len(v)]); v.append((0, y, 0))
            else: rows.append(list(range(len(v), len(v) + seg))); v += [(r * sin(2 * pi * i / seg), y, r * cos(2 * pi * i / seg)) for i in range(seg)]
        for a, b in zip(rows, rows[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                if len(a) == 1 and len(b) == 1: continue
                if len(a) == 1: f.append((a[0], b[j], b[i]))
                elif len(b) == 1: f.append((a[i], a[j], b[0]))
                else: f.append((a[i], a[j], b[j], b[i]))
        return self.raw(v, f, mat, xf(pos, rot, scale))
    def sphere(self, r, mat, pos=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), seg=16, rings=10, frm=0, to=1):
        a0, a1 = pi * (1 - frm), pi * (1 - to)
        return self.lathe([(r * sin(a0 + (a1 - a0) * i / rings), r * cos(a0 + (a1 - a0) * i / rings)) for i in range(rings + 1)], mat, pos, rot, seg, scale)
    def loft(self, rings, mat, caps=(True, True), m=None):
        """rings: список колец равной длины из точек (x,y,z)."""
        n = len(rings[0]); v = [p for r in rings for p in r]; f = []
        for k in range(len(rings) - 1):
            for i in range(n): j = (i + 1) % n; f.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
        if caps[0]: f.append(tuple(reversed(range(n))))
        if caps[1]: f.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
        # Ориентация наружу: знак объёма
        vol = sum(Vector(v[a[0]]).dot(Vector(v[a[1]]).cross(Vector(v[a[2]]))) + (Vector(v[a[0]]).dot(Vector(v[a[2]]).cross(Vector(v[a[3]]))) if len(a) == 4 else 0) for a in f)
        if vol < 0: f = [tuple(reversed(a)) for a in f]
        return self.raw(v, f, mat, m)
    def tube(self, pts, r, mat, seg=8, n=4, caps=True, flat=1, closed=False, m=None):
        """Трубка по сплайну; r — число или список радиусов по точкам; flat — сплющивание сечения."""
        rr = r if isinstance(r, (list, tuple)) else [r] * len(pts)
        q = spline([(*p, k) for p, k in zip(pts, rr)], n) if n > 1 else [(*p, k) for p, k in zip(pts, rr)]
        P = [Vector(a[:3]) for a in q]; rings = []; t = (P[1] - P[0]).normalized()
        u = t.cross(Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))).normalized()
        for i, p in enumerate(P):
            t2 = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = (t.rotation_difference(t2) @ u); u = (u - t2 * u.dot(t2)).normalized(); w = t2.cross(u); t = t2
            rings.append([tuple(p + (u * cos(2 * pi * k / seg) + w * sin(2 * pi * k / seg) * flat) * q[i][3]) for k in range(seg)])
        return self.loft(rings, mat, (caps, caps), m)
    def build(self, col, parent=None, weighted=True):
        me = bpy.data.meshes.new(self.name); pts = [TO_BL @ p for p in self.v]
        me.from_pydata(pts, [], self.f); me.validate()
        for n in self.mats: me.materials.append(material(n))
        for p, k in zip(me.polygons, self.fm): p.material_index = k; p.use_smooth = True
        project_uv(me); mark_sharp(me, self.sharp)
        o = bpy.data.objects.new(self.name, me); col.objects.link(o); me.update()
        o.matrix_world = TO_BL @ self.m @ TO_BL.inverted()
        if weighted: w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True
        if parent: o.parent = parent
        return o

def project_uv(me):
    """Кубическая проекция, 1 UV = 1 м, та же раскладка осей, что в kit.js. Экспортёр переворачивает V, поэтому храним 1−v."""
    uv = (me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')).data
    for p in me.polygons:
        n = p.normal; x, y, z = abs(n.x), abs(n.z), abs(n.y)
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co; X, Y, Z = c.x, c.z, -c.y
            s, t = (X, -Z) if y >= x and y >= z else (Z, Y) if x >= z else (X, Y)
            uv[li].uv = (s, 1 - t)

def mark_sharp(me, deg):
    b = bmesh.new(); b.from_mesh(me)
    for e in b.edges:
        e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > radians(deg))
    b.to_mesh(me); b.free()

def export(name, col):
    os.makedirs(OUT, exist_ok=True); bpy.context.view_layer.update()
    for o in bpy.context.view_layer.objects: o.select_set(False)
    objs = list(col.objects)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, use_active_scene=True, export_yup=True, export_apply=(name != 'hand_r'), export_animations=False, export_morph=False,
        export_texcoords=True, export_normals=True, export_tangents=False, export_extras=False, export_cameras=False, export_lights=False, export_def_bones=False)
    dg = bpy.context.evaluated_depsgraph_get(); tris = 0; lo, hi = [9e9] * 3, [-9e9] * 3
    for o in objs:
        if o.type != 'MESH': continue
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
        for v in o.data.vertices:
            c = o.matrix_world @ v.co; t = (c.x, c.z, -c.y); lo = [min(a, b) for a, b in zip(lo, t)]; hi = [max(a, b) for a, b in zip(hi, t)]
    print(f"{name}: {tris} тр., {os.path.getsize(path) / 1024:.0f} КБ, X {lo[0]:.3f}..{hi[0]:.3f} Y {lo[1]:.3f}..{hi[1]:.3f} Z {lo[2]:.3f}..{hi[2]:.3f}")
    # Разложить модели в ряд, чтобы в сцене они не лежали друг в друге
    for o in objs:
        if o.parent is None: o.location.x += (SLOT[name] - 7) * .7

def make(name, *objs):
    """objs: первый — корень, остальные становятся его детьми."""
    c = collection(name); root = objs[0].build(c)
    done = {}
    for o in objs[1:]: done[o.name] = o.build(c, done.get(getattr(o, 'parent', None), root))   # o.parent — имя узла-родителя, координаты тогда в его осях
    bpy.context.view_layer.update(); export(name, c)
