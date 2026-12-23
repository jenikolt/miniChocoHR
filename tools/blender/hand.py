# Правая кисть: поле расстояний (скруглённые конусы с плавным слиянием) → сетка → упрощение → кости и веса.
import numpy as np
D = np.float32
def nrm(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def seg(P, a, b, ra, rb):
    """Капсула с разными радиусами."""
    a, b = np.asarray(a, D), np.asarray(b, D); ab = b - a; h = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - a - h[..., None] * ab, axis=-1) - (ra + (rb - ra) * h)
def ell(P, c, r, R=None):
    q = P - np.asarray(c, D)
    if R is not None: q = q @ np.asarray(R, D)
    r = np.asarray(r, D); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

# имя: пястный сустав, длины фаланг, радиусы (основание, ср. сустав, дальний сустав, кончик), разведение °, сгибы покоя °
FING = dict(
  index=((-.0275, .0035, -.084), (.042, .0255, .0195), (.0104, .0093, .0084, .0071), 7, (10, 20, 11)),
  middle=((-.0055, .0065, -.0885), (.046, .029, .0205), (.0106, .0095, .0086, .0073), 1.5, (13, 23, 12)),
  ring=((.0155, .0040, -.0835), (.042, .0265, .0200), (.0101, .0090, .0081, .0069), -5, (16, 26, 13)),
  pinky=((.0340, -.0020, -.0735), (.033, .0205, .0175), (.0090, .0079, .0071, .0060), -13, (17, 26, 13)))
CH = {}   # имя → (4 точки, 3 направления, 3 «к ладони», радиусы)
for n, (mcp, L, R, sp, fl) in FING.items():
    a = radians(sp); fwd = np.array([-sin(a), 0, -cos(a)]); down = np.array([0, -1., 0]); p = [np.array(mcp, float)]; ds, ns = [], []; t = 0
    for l, f in zip(L, fl): t += radians(f); d = fwd * cos(t) + down * sin(t); ds.append(d); ns.append(-fwd * sin(t) + down * cos(t)); p.append(p[-1] + d * l)
    CH[n] = (p, ds, ns, R)
tp = [np.array([-.0165, -.0065, -.0200])]; tds = [nrm((-.66, -.24, -.72)), nrm((-.40, -.20, -.90)), nrm((-.20, -.20, -.96))]; tns = []
for d, l in zip(tds, (.044, .0325, .0215)):
    tp.append(tp[-1] + d * l); c = nrm((.62, -.72, -.10)); tns.append(nrm(c - d * (c @ d)))
CH['thumb'] = (tp, tds, tns, (.0145, .0118, .0106, .0083))

def finger(P, n):
    p, ds, ns, R = CH[n]; k = .0016
    if n == 'thumb':
        d = seg(P, p[0], p[1], .0140, .0118); d = smin(d, seg(P, p[1], p[2], .0112, .0102), .004)
    else:
        mid = (p[0] + p[1]) / 2; d = smin(seg(P, p[0], mid, R[0], R[0] * .95), seg(P, mid, p[1], R[0] * .95, R[1]), k)
        m2 = (p[1] + p[2]) / 2; d = smin(d, smin(seg(P, p[1], m2, R[1], R[1] * .95), seg(P, m2, p[2], R[1] * .95, R[2]), k), k)
        d = smin(d, ell(P, p[1] - ns[1] * R[1] * .17, np.array([1, 1, 1]) * R[1] * .90), .008)            # косточка среднего сустава
        d = smin(d, ell(P, (p[0] + p[1]) / 2 + ns[0] * R[0] * .16, np.array([1, 1, 1.5]) * R[0] * .88), .009)  # подушечка
        d = smin(d, ell(P, m2 + ns[1] * R[1] * .14, np.array([1, 1, 1.2]) * R[1] * .86), .008)
    # Концевая фаланга: приплюснута сверху, снизу мягкая подушечка
    r2, r3 = R[2], R[3]; e = p[3]; d = smin(d, seg(P, p[2], e, r2, r3), k)
    return smin(d, ell(P, p[2] + (e - p[2]) * .62 + ns[2] * r2 * .16, np.array([1, 1, 1]) * r2 * .98), .005)

def field(P):
    P = np.asarray(P, D); x, y, z = P[..., 0], P[..., 1], P[..., 2]
    # Предплечье: овальный конус, чуть плотнее к локтю
    t = np.clip(z / .26, 0, 1); s = t * t * (3 - 2 * t); a = .0245 + .0160 * s; b = .0170 + .0180 * s; c = np.clip((-z - .002) / .030, 0, .8); c = np.sqrt(1 - c * c); a = a * c; b = b * c
    k0 = np.sqrt((x / a) ** 2 + ((y + .001) / b) ** 2 + 1e-9); arm = np.maximum((k0 - 1) * np.minimum(a, b), np.maximum(-.030 - z, z - .26))
    arm = smin(arm, ell(P, (.0165, .0080, .0130), (.0085, .0080, .0110)), .012)   # головка локтевой кости
    # Ладонь: лучи пястных костей
    base = dict(index=(-.0140, .0015, -.006), middle=(-.0045, .0030, -.004), ring=(.0065, .0025, -.004), pinky=(.0155, -.0005, -.006)); pal = None
    for n, c in base.items():
        q = CH[n][0][0]; r1 = CH[n][3][0]; d = seg(P, c, q + (0, -.002, .002), .0128, r1 * 1.10); pal = d if pal is None else smin(pal, d, .012)
    pal = smin(pal, ell(P, (.003, -.006, -.052), (.034, .0125, .034)), .012)
    pal = smin(pal, ell(P, (.0240, -.0100, -.036), (.0145, .0125, .030)), .012)      # возвышение мизинца
    pal = smin(pal, ell(P, (.004, -.0085, -.078), (.034, .0085, .0115)), .010)        # подушечки под пальцами
    d = smin(arm, pal, .008)
    for n in ('index', 'middle', 'ring', 'pinky'):
        q = CH[n][0][0]; d = smin(d, ell(P, q + (0, .0035, .0015), (.0088, .0080, .0100)), .009)  # костяшки
    th = smin(finger(P, 'thumb'), ell(P, (-.0205, -.0105, -.0330), (.0150, .0140, .0235), np.array([[.80, 0, -.60], [0, 1, 0], [.60, 0, .80]])), .012)
    d = smin(d, th, .014)
    f = None
    for n in ('index', 'middle', 'ring', 'pinky'): g = finger(P, n); f = g if f is None else smin(f, g, .0022)
    return smin(d, f, .0065)

def grad(P, e=4e-4):
    P = np.asarray(P, D); g = np.stack([field(P + np.eye(3, dtype=D)[i] * e) - field(P - np.eye(3, dtype=D)[i] * e) for i in range(3)], -1); return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
def project(P, it=4):
    for _ in range(it): P = P - grad(P) * field(P)[:, None] * .9
    return P

def surface_nets(lo, hi, h):
    n = [int(math.ceil((b - a) / h)) + 1 for a, b in zip(lo, hi)]; ax = [np.arange(k, dtype=D) * h + a for k, a in zip(n, lo)]
    F = np.empty(n, D)
    for i in range(0, n[0], 12):  # пластами, чтобы не занимать память
        X = np.stack(np.meshgrid(ax[0][i:i + 12], ax[1], ax[2], indexing='ij'), -1); F[i:i + 12] = field(X)
    S = F < 0; cnt = np.zeros([k - 1 for k in n], np.int16); pos = np.zeros([k - 1 for k in n] + [3], D); sl = lambda o: tuple(slice(q, k - 1 + q) for q, k in zip(o, n))
    for a in range(3):
        u, w = [q for q in range(3) if q != a]
        for i in (0, 1):
            for j in (0, 1):
                o = [0, 0, 0]; o[u] = i; o[w] = j; o2 = list(o); o2[a] = 1; A, B = F[sl(o)], F[sl(o2)]; c = (A < 0) != (B < 0); t = np.where(c, A / np.where(c, A - B, 1), 0)
                cnt += c; q = np.zeros_like(pos); q[..., 0], q[..., 1], q[..., 2] = o; q[..., a] = t; pos += q * c[..., None]
    act = cnt > 0; idx = np.full(cnt.shape, -1, np.int64); idx[act] = np.arange(act.sum()); cell = np.argwhere(act); V = (cell + pos[act] / cnt[act][:, None]) * h + np.array(lo); Q = []
    for a in range(3):
        u, w = (a + 1) % 3, (a + 2) % 3; o = [slice(None)] * 3; o2 = list(o); o[a] = slice(0, -1); o2[a] = slice(1, None); A, B = S[tuple(o)], S[tuple(o2)]
        e = np.argwhere(A != B); e = e[(e[:, u] > 0) & (e[:, w] > 0) & (e[:, u] < n[u] - 1) & (e[:, w] < n[w] - 1)]; ins = A[tuple(e.T)]; du, dw = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[w]
        q = np.stack([idx[tuple((e - du - dw).T)], idx[tuple((e - dw).T)], idx[tuple(e.T)], idx[tuple((e - du).T)]], 1); q[~ins] = q[~ins][:, ::-1]; Q.append(q)
    return V, np.concatenate(Q)

V, Q = surface_nets((-.088, -.075, -.196), (.058, .05, .266), .0014)
col = collection('hand_r')
me = bpy.data.meshes.new('hand_r'); me.from_pydata([TO_BL @ Vector(p) for p in V], [], Q.tolist()); me.validate(); ob = bpy.data.objects.new('hand_r', me); col.objects.link(ob)
# Упрощение: ошибка квадрик сама оставляет пальцы подробными, а предплечье грубым
vg = ob.modifiers.new('dec', 'DECIMATE'); bpy.context.view_layer.update()
me.calc_loop_triangles(); vg.ratio = 5300 / len(me.loop_triangles); vg.use_collapse_triangulate = True
dg = bpy.context.evaluated_depsgraph_get(); low = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
# Разгладить треугольники вдоль поверхности и вернуть на поле
bm = bmesh.new(); bm.from_mesh(low); bpy.data.meshes.remove(low); bmesh.ops.triangulate(bm, faces=bm.faces)
T = lambda c: np.array([c.x, c.z, -c.y]); cut = .2595
for _ in range(4):
    bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if v.co.y > -.25], factor=.4, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    P = np.array([T(v.co) for v in bm.verts]); P2 = project(P, 2)
    for v, p in zip(bm.verts, P2):
        if v.co.y > -.25: v.co = TO_BL @ Vector(p)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.y < -cut + .004 for v in f.verts) and abs(f.normal.y) > .8], context='FACES')
bm.verts.index_update(); VV = [T(v.co) for v in bm.verts]; FF = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
nv = len(VV); NN = list(grad(np.array(VV))); fm = [0] * len(FF)

# Ногти: выпуклая пластинка, лежит на поверхности и утоплена по краю
own = [None] * nv
def trace(o, d):
    o = np.array(o, float)
    for _ in range(40): o = o + d * float(field(o[None])[0]) * .9
    return o
NU, NV = 8, 8
for n, (p, ds, ns, R) in CH.items():
    up, ax, w0 = -ns[2], ds[2], R[3]; side = np.cross(up, ax); thumb = n == 'thumb'; W = w0 * (.86 if thumb else .84); L0 = w0 * (1.02 if thumb else 1.12); c = p[3] - ax * w0 * (.12 if thumb else .30); o = len(VV); G = []
    for j in range(NV + 1):
        v = -1 + 2 * j / NV
        for i in range(NU + 1):
            u = -1 + 2 * i / NU; ed = max(abs(u), abs(v)); k = (1 - abs(v) ** (5 if v < 0 else 3.4) * (.34 if v < 0 else .42)); qx = u * W * k; qz = v * L0 + (-.10 * L0 * u * u if v > 0 else .10 * L0 * u * u) * abs(v)
            s = trace(c + ax * qz + side * qx + up * .022, -up); lift = .00055 * (1 - max(0, (ed - .80) / .20) ** 2) ; G.append(s + up * (lift + .0002 + .0003 * max(0, v)))
    G = np.array(G); VV += list(G); own += [n] * len(G); g = G.reshape(NV + 1, NU + 1, 3); gu, gv = np.gradient(g, axis=1), np.gradient(g, axis=0); nn = np.cross(gu, gv); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); nn *= np.sign((nn @ up))[..., None]; NN += list(nn.reshape(-1, 3))
    for j in range(NV):
        for i in range(NU):
            q = [o + j * (NU + 1) + i, o + j * (NU + 1) + i + 1, o + (j + 1) * (NU + 1) + i + 1, o + (j + 1) * (NU + 1) + i]; a, b, cc = (VV[q[k]] for k in (0, 1, 2))
            if np.cross(b - a, cc - a) @ up < 0: q.reverse()
            FF.append(q); fm.append(1)
    # Торец пластинки: кайма уходит под кожу
    k = NU + 1; rim = [i for i in range(k)] + [j * k + NU for j in range(1, NV + 1)] + [NV * k + i for i in range(NU - 1, -1, -1)] + [j * k for j in range(NV - 1, 0, -1)]; o2 = len(VV); mid = G.mean(0)
    for i in rim: out = G[i] - mid; out -= up * (out @ up); VV.append(G[i] - up * .0016); NN.append(nrm(NN[o + i] + .8 * nrm(out))); own.append(n)
    for a in range(len(rim)):
        b = (a + 1) % len(rim); q = [o + rim[a], o + rim[b], o2 + b, o2 + a]; x, y, w = VV[q[0]], VV[q[1]], VV[q[2]]
        if np.cross(y - x, w - x) @ (x - mid) < 0: q.reverse()
        FF.append(q); fm.append(1)
VV = np.array(VV); NN = np.array(NN)

# Скелет: Y вдоль кости, Z к ладони → +X сгибает к ладони
arm = bpy.data.armatures.new('hand_rig'); ao = bpy.data.objects.new('hand_rig', arm); col.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
def bone(n, a, b, z, par): e = arm.edit_bones.new(n); e.head = TO_BL @ Vector(a); e.tail = TO_BL @ Vector(b); e.align_roll((TO_BL @ Vector(z)).normalized()); e.parent = par; e.use_connect = False; return e
root = bone('arm', (0, 0, .26), (0, 0, .002), (0, -1, 0), None); wr = bone('wrist', (0, 0, 0), (0, 0, -.07), (0, -1, 0), root)
J = {}
for n, (p, ds, ns, R) in CH.items():
    q = [np.array(a) for a in p]; par = wr
    for i in (range(1, 3) if n == 'thumb' else range(3)): q[i] = q[i] - ns[i] * R[i] * .18   # ось сустава ближе к тыльной стороне: на сгибе не проваливается костяшка
    J[n] = q
    for i in range(3): par = bone(f'{n}{i + 1}', q[i], q[i + 1], ns[i], par)
bpy.ops.object.mode_set(mode='OBJECT')

# Веса
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); names = ['arm', 'wrist'] + [f'{n}{i}' for n in CH for i in (1, 2, 3)]; W = np.zeros((len(VV), len(names)))
dist = np.stack([np.min([seg(VV, J[n][i], J[n][i + 1], CH[n][3][i], CH[n][3][i + 1]) for i in range(3)], 0) for n in CH], 1); soft = np.exp(-(dist - dist.min(1, keepdims=True)) / .0011); soft /= soft.sum(1, keepdims=True)
wf = ss(-.022, .020, VV[:, 2]); W[:, 0] = wf
for fi, n in enumerate(CH):
    p, ds, R, q = CH[n][0], CH[n][1], CH[n][3], J[n]; prev = np.array([0, 0, -1.]) if n != 'thumb' else ds[0]; m = 1 - wf; inc = []
    for i in range(3):
        bis = nrm(prev + ds[i]); s = (VV - q[i]) @ bis; r = R[i]
        if i == 0 and n == 'thumb': inc.append(ss(.002, .034, s) * ss(.030, .012, dist[:, fi] + .010))
        elif i == 0: inc.append(ss(-r * .95, r * .95, s))
        else: inc.append(ss(-r * .72, r * .72, s))
        prev = ds[i]
    a, b, c = inc; b, c = b * a, c * b * a; k = soft[:, fi] * m; base = 2 + fi * 3; W[:, 1] += k * (1 - a); W[:, base] += k * (a - b); W[:, base + 1] += k * (b - c); W[:, base + 2] += k * c
for vi in range(nv, len(VV)): W[vi] = 0; W[vi, names.index(own[vi] + '3')] = 1
# Сгладить веса по рёбрам: один-два прохода убирают ступеньки
E1 = np.array([(f[i], f[(i + 1) % 3]) for f in FF[:sum(1 for k in fm if k == 0)] for i in range(3)])
for _ in range(2):
    A = np.zeros_like(W); C = np.zeros(len(VV)); np.add.at(A, E1[:, 0], W[E1[:, 1]]); np.add.at(C, E1[:, 0], 1); np.add.at(A, E1[:, 1], W[E1[:, 0]]); np.add.at(C, E1[:, 1], 1); W[:nv] = .6 * W[:nv] + .4 * A[:nv] / np.maximum(C[:nv], 1)[:, None]
th = np.sort(W, 1)[:, -4][:, None]; W[W < np.maximum(th, .004)] = 0; W /= W.sum(1, keepdims=True)

me = bpy.data.meshes.new('hand_r'); me.from_pydata([TO_BL @ Vector(p) for p in VV], [], [list(map(int, f)) for f in FF]); [me.materials.append(material(n)) for n in ('skin', 'nail')]
for p, k in zip(me.polygons, fm): p.material_index = k; p.use_smooth = True
project_uv(me); me.normals_split_custom_set_from_vertices([(TO_BL @ Vector(n)).normalized() for n in NN]); ob = bpy.data.objects.new('hand_r', me); col.objects.link(ob)
for i, n in enumerate(names):
    g = ob.vertex_groups.new(name=n)
    for vi in np.nonzero(W[:, i])[0]: g.add([int(vi)], float(W[vi, i]), 'REPLACE')
ob.parent = ao; md = ob.modifiers.new('rig', 'ARMATURE'); md.object = ao
export('hand_r', col)
