# Монстера в кашпо 70-х на деревянной подставке.
p = Obj('plant', ['enamel_mint', 'wood_light', 'soil', 'leaf'], sharp=55)
p.lathe([(0, .085), (.105, .085), (.118, .089), (.127, .100), (.142, .160), (.150, .220), (.152, .270), (.1525, .278), (.158, .281), (.160, .288), (.160, .300), (.157, .306), (.150, .307), (.146, .303), (.144, .280)], 'enamel_mint', seg=30)
p.lathe([(.1445, .284), (.10, .290), (0, .297)], 'soil', seg=20)
for k in range(9): a = k * 2.4; r = .03 + .011 * k; p.sphere(.010 + .004 * (k % 3), 'soil', (r * cos(a), .292, r * sin(a)), scale=(1, .6, 1), seg=6, rings=3)
for k in range(4):
    a = pi / 4 + k * pi / 2; c, s = cos(a), sin(a); p.tube([(.172 * c, 0, .172 * s), (.167 * c, .10, .167 * s), (.1635 * c, .215, .1635 * s)], [.0085, .0125, .0095], 'wood_light', 10, 3)
for a in (pi / 4, -pi / 4): p.box(.33, .016, .022, 'wood_light', (0, .076, 0), (0, a, 0), r=.004)

def leaf(base, az, el, L, wd, droop, roll, lobes=5):
    out, up0 = Vector((cos(az), 0, sin(az))), Vector((0, 1, 0)); side = out.cross(up0); nm = 24; mid, nor = [Vector(base)], []
    for i in range(nm + 1):
        e = el - droop * (i / nm) ** 1.1; d = out * cos(e) + up0 * sin(e); nor.append((d, (up0 * cos(e) - out * sin(e))))
        if i < nm: mid.append(mid[-1] + d * L / nm)
    R = lambda t: min(max(t, 0), 1) * nm
    def at(t, lat, h):
        q = R(t); i = min(int(q), nm - 1); k = q - i; d, u = nor[i]; b = mid[i].lerp(mid[i + 1], k)
        if t < 0: b = b + d * t * L
        if t > 1: b = b + d * (t - 1) * L
        s = side * cos(roll) + u * sin(roll); u2 = u * cos(roll) - side * sin(roll); return b + s * lat + u2 * h
    W = lambda t: wd * (sin(pi * min(max(.10 + .90 * t, 0), 1) ** .62)) ** .75 + .012 * L
    v, f = [], []; U = (0, .60, .85, 1.0)
    for s in (-1, 1):
        for i in range(lobes):
            t0, t1 = i / lobes, (i + 1) / lobes; tc = (t0 + t1) / 2; h = (t1 - t0) / 2; o = len(v); w = W(tc)
            for u in U:
                k = {0: 1, .60: 1, .85: .86, 1.0: .50}[u]; sw = lambda t: u * u * (.20 * t - .20 * (1 - t) ** 2) + u * .03
                for q in (-1, 1): t = tc + q * h * k; ww = W(t) if u < .7 else w; v.append(at(t + sw(t if u < .7 else tc), s * ww * u, .16 * w * u - .34 * w * u * u + (.004 if q * s > 0 else 0) * u))
            for j in range(len(U) - 1): a = o + 2 * j; f.append((a, a + 1, a + 3, a + 2) if s > 0 else (a, a + 2, a + 3, a + 1))
    n0 = nor[nm // 3][1]; a, b, c = (v[k] for k in f[0][:3])
    if (b - a).cross(c - a).dot(n0) < 0: f = [q[::-1] for q in f]
    p.raw([x + n0 * .0008 for x in v], f, 'leaf'); p.raw([x - n0 * .0008 for x in v], [q[::-1] for q in f], 'leaf')
    p.tube([tuple(at(t, 0, .0012)) for t in (0, .35, .7, .97)], [.0030, .0026, .0018, .0008], 'leaf', 4, 1)

# азимут°, радиус и высота черешка, угол°, длина, полуширина, провис°
for i, (az, r, y, el, L, wd, dr) in enumerate([
    (20, .115, .47, 12, .150, .080, 75), (95, .120, .50, 15, .155, .082, 80), (165, .115, .45, 10, .150, .078, 75), (235, .120, .52, 14, .150, .080, 80), (305, .115, .48, 12, .155, .082, 78),
    (55, .110, .66, 25, .175, .094, 80), (130, .105, .70, 30, .180, .096, 85), (200, .110, .64, 25, .175, .094, 80), (275, .105, .72, 28, .180, .096, 85), (345, .110, .67, 26, .175, .094, 82),
    (80, .070, .86, 45, .190, .100, 85), (210, .065, .90, 48, .195, .102, 88), (330, .070, .88, 46, .190, .100, 86), (150, .025, 1.00, 74, .165, .076, 70)]):
    a = radians(az); c, s = cos(a), sin(a); r0 = .018 + .008 * (i % 3); b0 = (r0 * cos(a * 1.3), .288, r0 * sin(a * 1.3)); b = (r * c, y, r * s); k = y - .288
    r *= .93; b = (r * c, y, r * s); p.tube([b0, (b0[0] * .6 + b[0] * .28, .288 + k * .45, b0[2] * .6 + b[2] * .28), (b[0] * .72, .288 + k * .88, b[2] * .72), b], [.0075, .0062, .0052, .0038], 'leaf', 5, 2)
    leaf(b, a, radians(el), L * .97, wd * 1.2, radians(dr), radians(-10 + 7 * (i % 4)))
# Молодой свёрнутый лист
p.tube([(0, .29, 0), (.012, .70, -.008), (.018, .98, -.014), (.024, 1.07, -.018), (.028, 1.147, -.02)], [.006, .005, .005, .0085, .001], 'leaf', 6, 3)
make('plant', p)
