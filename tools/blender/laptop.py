# Ноутбук: пухлый кремовый корпус 70-х. Ось петли: y=0.0175, z=-0.119 относительно основания.
b = Obj('laptop_base', ['plastic_cream', 'plastic_black', 'plastic_red', 'chrome'])
b.box(.36, .0165, .25, 'plastic_cream', (0, .00825, 0), r=.0065, seg=3)
b.box(.318, .003, .114, 'plastic_black', (0, .0158, -.0415), r=.0014, seg=1)      # ниша клавиш
rows = [([1] * 14, -.0855), ([1.5] + [1] * 11 + [1.5], -.0655), ([1.8] + [1] * 10 + [2.2], -.0455), ([2.3] + [1] * 9 + [2.7], -.0255), ([1.3, 1.3, 1.3, 6.2, 1.3, 1.3, 1.3], -.0045)]
for ri, (ws, z) in enumerate(rows):
    W, gap = .308, .0028; u = (W - gap * (len(ws) - 1)) / sum(ws); x = -W / 2
    for i, w in enumerate(ws):
        k = w * u; red = (ri == 0 and i == 0) or (ri == 2 and i == len(ws) - 1)
        b.box(k, .0032, .0168 if ri else .0150, 'plastic_red' if red else 'plastic_cream', (x + k / 2, .0184, z), r=.0011, seg=1, open_bottom=True, taper=.93); x += k + gap
b.box(.092, .0016, .056, 'chrome', (0, .0162, .066), r=.0007, seg=1)
b.box(.088, .0016, .052, 'plastic_black', (0, .0166, .066), r=.0007, seg=1)
for s in (-1, 1):
    b.lathe([(0, -.022), (.0055, -.022), (.0062, -.0205), (.0062, .0205), (.0055, .022), (0, .022)], 'chrome', (s * .115, .0145, -.1185), (0, 0, pi / 2), 12)
    for i in range(6): b.box(.0022, .0012, .03, 'plastic_black', (s * (.10 + i * .008), .0165, .072), r=0)   # щели динамиков
b.lathe([(.0028, 0), (.0028, .001), (.002, .0016), (0, .0017)], 'plastic_red', (.158, .0163, -.108), seg=10)
make('laptop_base', b)

l = Obj('laptop_lid', ['plastic_cream', 'plastic_black', 'foil_gold', 'choco'])
def ring(w, h, z, r, cy=.1175, n=8):
    out = []
    for cx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1): a = radians(a0 + 90 * i / n); out.append((cx * (w / 2 - r) + r * cos(a), cy + sy * (h / 2 - r) + r * sin(a), z))
    return out
# Рамка: наружный обвод, фаска, плоскость, скос к утопленному экрану 0.33×0.196 (центр y=.124)
l.loft([ring(.33, .205, -.006, .012), ring(.352, .227, -.0052, .015), ring(.36, .235, -.002, .016), ring(.36, .235, .003, .016), ring(.357, .232, .0052, .0145), ring(.352, .227, .006, .012), ring(.337, .203, .006, .009, .124), ring(.331, .197, .0042, .007, .124)], 'plastic_cream', (True, False))
q = ring(.331, .197, .0042, .007, .124); l.raw(q, [tuple(range(len(q)))], 'plastic_black')
l.lathe([(.0022, 0), (.0022, .0006), (0, .0009)], 'plastic_black', (0, .2297, .0058), (pi / 2, 0, 0), 10)
# Эмблема на тыльной стороне: круг и правая палочка
l.lathe([(.036, 0), (.036, .0012), (.034, .002), (.031, .002), (.030, .0012), (0, .0012)], 'foil_gold', (0, .122, -.0055), (-pi / 2, 0, 0), 32)
l.box(.047, .012, .005, 'choco', (0, .122, -.0072), (0, 0, -radians(35)), r=.0022, seg=2)
make('laptop_lid', l)
