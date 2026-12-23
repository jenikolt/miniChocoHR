# Батончик ТВИПС: в обёртке, целая палочка, надкушенная палочка.
def rnd(i): return (sin(i * 127.1 + 11.7) * 43758.5453) % 1

w = Obj('twips_wrapped', ['wrapper_red', 'foil_gold'], sharp=60)
X = [.0850, .0815, .0780, .0745, .0720, .0700, .0670, .0630, .0570, .0480, .0380, .0280, .0180, .0090, 0]; X = [-x for x in X] + X[-2::-1]
def prof(x):
    a = abs(x); t = min(max((.0745 - a) / .0165, 0), 1); t = t * t * (3 - 2 * t); return .046 * (1 - t) + .046 * t + .003 * (1 - t), .0012 + .0258 * t, t
n = 36; rings = []
for j, x in enumerate(X):
    W, H, t = prof(x); r = []
    for i, (z, y) in enumerate(superellipse(W, H, n, 2.0 + 1.3 * t)):
        g = max(0, 1 - (z / .007) ** 2) * .0030 * t * (1 if y > 0 else .3)                      # ложбинка между двумя палочками
        wr = .0011 * sin(i * 2.4 + j * .3) * max(0, 1 - abs(abs(x) - .062) / .012)               # складки у запайки
        cr = .0007 * (1 if j % 2 else -1) if t == 0 else 0
        r.append((x, y - math.copysign(g, y) + .0140 + (wr if abs(y) > .002 else 0) + cr, z + (wr if abs(y) <= .002 else 0)))
    rings.append(r)
mid = [k for k, x in enumerate(X) if abs(x) <= .0701]
a, b = mid[0], mid[-1]
w.loft(rings[a:b + 1], 'wrapper_red', (False, False)); w.loft(rings[:a + 1], 'foil_gold', (False, False)); w.loft(rings[b:], 'foil_gold', (False, False))
# Зубчатый край
for q in (-1, 1):
    z = [-.0245 + .049 * i / 14 for i in range(15)]; v = [(q * .0850, .0140, k) for k in z] + [(q * .0874, .0140, (a + b) / 2) for a, b in zip(z, z[1:])]; f = [(i, i + 1, 15 + i) for i in range(14)]; w.raw(v, f + [t[::-1] for t in f], 'foil_gold')
# Косые золотые полосы поверх обёртки
def top(x, z):
    W, H, t = prof(x); p = 2 + 1.3 * t; k = max(0, 1 - abs(2 * z / W) ** p) ** (1 / p); return .0140 + H / 2 * k - max(0, 1 - (z / .007) ** 2) * .0030 * t + .0004
for x0, ww in ((-.046, .004), (-.039, .0022), (.046, .004), (.039, .0022)):
    m = 14; v, f = [], []
    for i in range(m + 1):
        z = -.0205 + .041 * i / m
        for s in (-1, 1): x = x0 - z * .35 + s * ww / 2; v.append((x, top(x, z), z))
        if i: f.append((2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 1))
    w.raw(v, f, 'foil_gold')
make('twips_wrapped', w)

def stick(name, L, bite):
    o = Obj(name, ['choco', 'wafer', 'caramel'], sharp=42); x0, x1 = -L / 2, L / 2; W, H, n = .0196, .0150, 28; base = superellipse(W, H, n, 3.4)
    def end(y, z):
        """Глубина откуса: два полукруга от зубов и крошка."""
        if not bite: return x1
        d = min(abs(z - .0046), abs(z + .0048)); return x1 - .0055 - .0060 * math.sqrt(max(0, 1 - (d / .0056) ** 2)) + .0022 * (y / .009) ** 2
    M = 34 if not bite else 26; R = []
    def section(x, k=1.0, inset=0):
        r = []
        for z, y in base:
            crest = 0
            if y > 0 and k == 1: a = max(0, y / (H / 2)); crest = a ** 2 * (.0016 * sin(x * 2 * pi / .0150 - abs(z) * 170) + .0012)
            r.append((x, y * k + .0076 + crest, z * k))
        return r
    for i in range(M + 1):
        f = i / M; x = x0 + (L if not bite else L - .008) * f; k = [.70, .90, .98][i] if i < 3 else 1; x = x0 + [0, .0009, .0028][i] if i < 3 else x
        r = section(x, k if i < 3 else 1.0)
        if bite: b0 = x; r = [(min(p[0], end(p[1] - .0076, p[2]) - (M - i) * .0002), p[1], p[2]) for p in r]
        R.append(r)
    if bite: R.append([(end(p[1] - .0076, p[2]), p[1], p[2]) for p in section(x1)])
    o.loft(R, 'choco', (True, False)); last = R[-1]
    # Срез: шоколадная кромка, внутри карамель сверху и вафельные листы снизу
    inn = [((end(y * .82, z * .84) if bite else x1) - .0005, y * .80 + .0074, z * .84) for z, y in base]; m = len(o.v); v = last + inn; f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    t = [Vector(v[k]) for k in f[0][:3]]; f = f if (t[1] - t[0]).cross(t[2] - t[0]).x > 0 else [q[::-1] for q in f]; o.raw(v, f, 'choco')
    ww, hh = W * .86, H * .82; ys = [(-.5, 0, 'wafer'), (-.30, 1, 'caramel'), (-.25, 0, 'wafer'), (-.06, 1, 'caramel'), (-.01, 0, 'wafer'), (.16, 1, 'caramel'), (.5, 1, None)]; nz = 12
    for (a, cr, mt), (b2, _, _) in zip(ys, ys[1:]):
        rows = [a, b2] if b2 - a < .1 else [a + (b2 - a) * q / 3 for q in range(4)]; v = []
        for yy in rows:
            y = yy * hh; hw = ww / 2 * max(0, 1 - abs(2 * yy) ** 3.4) ** (1 / 3.4) if abs(yy) < .5 else ww * .22
            for i in range(nz + 1):
                z = -hw + 2 * hw * i / nz; e = end(y, z) if bite else x1; j = (rnd(i * 7 + yy * 91) - .5) * (.0016 if bite else .0005) if mt == 'wafer' else (.0009 if bite else .0003); v.append((e - .0007 + j, y + .0074, z))
        k = nz + 1; f = [(r * k + i, (r + 1) * k + i, (r + 1) * k + i + 1, r * k + i + 1) for r in range(len(rows) - 1) for i in range(nz)]; t = [Vector(v[q]) for q in f[nz // 2][:3]]
        f = f if (t[1] - t[0]).cross(t[2] - t[0]).x > 0 else [q[::-1] for q in f]; o.raw(v, f, mt)
    g = [(end(y * .8, z * .84) if bite else x1, y * .84, z * .88) for z, y in base]; o.raw([(x - .0024, y + .0074, z) for x, y, z in g], [tuple(range(n)), tuple(reversed(range(n)))], 'caramel')
    make(name, o)
stick('twips_stick', .12, False); stick('twips_bitten', .085, True)
