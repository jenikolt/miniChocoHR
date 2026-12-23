# Дисковый телефон. Узел 'dial' крутить вокруг локальной Z. Трубка ложится на рычаги в (0, 0.094, -0.045).
p = Obj('desk_phone', ['plastic_red', 'plastic_cream', 'chrome', 'plastic_black'])
prof = [(0, .186, .186, 0), (.004, .196, .196, 0), (.012, .200, .200, 0), (.020, .197, .194, -.001), (.032, .186, .172, -.010), (.050, .166, .138, -.024), (.068, .146, .108, -.036), (.082, .130, .086, -.044), (.089, .122, .078, -.046), (.0925, .108, .066, -.046), (.0935, .090, .050, -.046)]
p.loft([[(x, y, z + cz) for x, z in superellipse(w, d, 40, 4.2, True)] for y, w, d, cz in prof], 'plastic_red')
p.loft([[(x, y, z) for x, z in superellipse(w, w, 40, 4.2, True)] for y, w in ((.0, .19), (.0045, .2), (.0075, .2))], 'plastic_black')
# Рычаги-рога
for s in (-1, 1):
    x = s * .036
    p.box(.020, .012, .052, 'plastic_red', (x, .0965, -.045), r=.004, seg=2)
    for q in (-1, 1): p.tube([(x, .098, -.045 + q * .019), (x, .108, -.045 + q * .0215), (x, .1165, -.045 + q * .026)], [.0065, .0060, .0035], 'plastic_red', 8, 3)
    p.lathe([(0, .0), (.0055, 0), (.0055, .004), (.004, .0055), (0, .006)], 'chrome', (x, .1005, -.045), seg=12)
# Площадка диска лежит на скосе
tilt = radians(36); n = (0, cos(tilt), sin(tilt)); c = (0, .0580, .0440)
rx = pi / 2 - tilt   # ось Z локально → нормаль
rot = (-rx, 0, 0); at = lambda k: tuple(a + b * k for a, b in zip(c, n))
p.lathe([(.0575, -.022), (.056, .001), (.0535, .004), (.0505, .0045), (.050, .0025), (0, .0025)], 'plastic_cream', at(0), (tilt, 0, 0), 40)
p.lathe([(.0505, .0043), (.0505, .0058), (.0490, .0058), (.0486, .0030)], 'chrome', at(0), (tilt, 0, 0), 40)
d = Obj('dial', ['chrome', 'plastic_red', 'plastic_cream', 'plastic_black'], at(.0078), rot, sharp=40)
# Диск с десятью сквозными отверстиями: 12 секторов, в каждом кольцо вокруг круга
R1, R2, RH, TH = .0225, .0470, .0082, .0022; N = 12
for s in range(N):
    a0, a1 = 2 * pi * s / N, 2 * pi * (s + 1) / N; pol = lambda r, a, z=0: (r * cos(a), r * sin(a), z); am = (a0 + a1) / 2; rm = .0355
    edge = [pol(R2, a0 + (a1 - a0) * k / 4) for k in range(4)] + [pol(R2 + (R1 - R2) * k / 4, a1) for k in range(4)] + [pol(R1, a1 + (a0 - a1) * k / 4) for k in range(4)] + [pol(R1 + (R2 - R1) * k / 4, a0) for k in range(4)]
    if s in (9, 10): d.raw(edge, [tuple(range(16))], 'chrome'); continue
    cx, cy, _ = pol(rm, am); first = math.atan2(edge[0][1] - cy, edge[0][0] - cx); hole = lambda r, z: [(cx + r * cos(first + 2 * pi * k / 16), cy + r * sin(first + 2 * pi * k / 16), z) for k in range(16)]
    v = edge + hole(RH + .0004, 0) + hole(RH, -TH - .001); f = [(o + k, o + (k + 1) % 16, o + 16 + (k + 1) % 16, o + 16 + k) for o in (0, 16) for k in range(16)]
    d.raw(v, f, 'chrome')
    d.lathe([(.0022, 0), (.0022, .0006), (0, .0006)], 'plastic_black', (cx, cy, -.0046), (pi / 2, 0, 0), 6)
zz = lambda pts, m: d.lathe([(r, z) for r, z in pts], m, rot=(pi / 2, 0, 0), seg=36)
zz([(.0470, -.0024), (.0476, -.0016), (.0476, -.0006), (.0470, 0)], 'chrome')
zz([(.0225, 0), (.0215, .0022), (.0195, .0030), (.0185, .0024)], 'chrome'); zz([(.0186, .0024), (0, .0032)], 'plastic_cream')
d.box(.022, .0045, .001, 'plastic_red', (0, 0, .0031), (0, 0, radians(-14)), r=.0004, seg=1)
# Упор для пальца
def loc(x, y, z): m = xf(at(.0078), rot); return tuple(m @ Vector((x, y, z)))
p.tube([loc(.0535, -.0235, -.004), loc(.0520, -.0228, .0035), loc(.0440, -.0190, .0040), loc(.0350, -.0150, .0012)], [.0028, .0028, .0026, .0018], 'chrome', 8, 3)
make('desk_phone', p, d)

h = Obj('phone_handset', ['plastic_red', 'plastic_black', 'chrome'])
for s in (-1, 1):
    h.lathe([(.0235, .0015), (.0262, .0025), (.0275, .006), (.0275, .012), (.0262, .0165), (.0225, .0235), (.0165, .0295), (.009, .033), (0, .034)], 'plastic_red', (s * .0775, 0, 0), seg=28)
    h.lathe([(0, .003), (.019, .002), (.0215, .0003), (.0240, 0), (.0252, .0016), (.0246, .003)], 'plastic_black', (s * .0775, 0, 0), seg=28)
    for k in range(7):
        a = k * pi / 3; r = .009 if k else 0; h.lathe([(0, .0008), (.0022, .0008), (.0022, .003)], 'chrome', (s * .0775 + r * cos(a), .0008, r * sin(a)), seg=6)
pts = [(-.0800, .018), (-.0705, .0290), (-.0520, .0365), (-.0260, .0392), (0, .0400), (.0260, .0392), (.0520, .0365), (.0705, .0290), (.0800, .018)]; wd = [.028, .030, .0275, .0245, .0235, .0245, .0275, .030, .028]; hh = [.022, .0215, .0195, .0185, .0180, .0185, .0195, .0215, .022]
q = spline([(a[0], a[1], w, t) for a, w, t in zip(pts, wd, hh)], 4); rings = []
for i, (x, y, w, t) in enumerate(q):
    a, b = q[max(i - 1, 0)], q[min(i + 1, len(q) - 1)]; T = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); U = Vector((-T.y, T.x, 0))
    rings.append([tuple(Vector((x, y, 0)) + U * v + Vector((0, 0, u))) for u, v in superellipse(w, t, 16, 2.8, True)])
h.loft(rings, 'plastic_red')
make('phone_handset', h)
