// Плакаты завода: один атлас 1024², плоская печать в 2–3 краски.
export const INK = { red: '#c5281f', dark: '#35190e', cream: '#f0dfbd', caramel: '#d9902f', mint: '#7fae9b', deep: '#8f1d17', wafer: '#e0b169', pine: '#2f5a50' };
const { red, dark, cream, caramel, mint, deep, wafer, pine } = INK;
/** Прямоугольники плакатов в атласе [x, y, w, h], пиксели. */
export const POSTER = { right: [0, 0, 440, 620], nolefty: [448, 0, 284, 406], gear: [740, 0, 284, 406], bite: [448, 412, 284, 406], pour: [740, 412, 284, 406], safety: [0, 628, 440, 396], banner: [448, 826, 576, 60] };
export const F = { sign: '"Dela Gothic One", sans-serif', doc: '"Golos Text", sans-serif', hand: 'Caveat, cursive' };

/** Строка, вписанная в ширину maxW: кегль уменьшается сам. */
export function fit(g, text, x, y, maxW, size, color, { font = F.sign, weight = '', align = 'center' } = {}) {
  g.font = `${weight} ${size}px ${font}`; const w = g.measureText(text).width;
  if (w > maxW) g.font = `${weight} ${size * maxW / w}px ${font}`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(text, x, y);
}
export function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export const fillRR = (g, x, y, w, h, r, c) => { rr(g, x, y, w, h, r); g.fillStyle = c; g.fill(); };
export const disc = (g, x, y, r, c, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fillStyle = c; g.fill(); };
export function poly(g, pts, c) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); }
export function line(g, pts, w, c) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); }
/** Рисовать внутри прямоугольника атласа: сдвиг начала координат и обрезка. */
export function inRect(g, [x, y, w, h], fn) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(g, w, h); g.restore(); }

/** Шоколадная палочка: центр, ширина, длина, наклон; ridges — волны глазури. */
export function stick(g, cx, cy, w, h, ang, { body = dark, shine = '#7a4527', edge } = {}) {
  g.save(); g.translate(cx, cy); g.rotate(ang);
  if (edge) fillRR(g, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, w * 0.4, edge);
  fillRR(g, -w / 2, -h / 2, w, h, w * 0.34, body); rr(g, -w / 2, -h / 2, w, h, w * 0.34); g.clip();
  for (let y = -h / 2 + w * 0.35; y < h / 2; y += w * 0.55) { g.beginPath(); g.moveTo(-w * 0.32, y); g.quadraticCurveTo(0, y + w * 0.32, w * 0.34, y - w * 0.04); g.lineWidth = w * 0.11; g.strokeStyle = shine; g.lineCap = 'round'; g.stroke(); }
  g.restore();
}
function rays(g, cx, cy, n, a, b) { g.fillStyle = a; g.fillRect(0, 0, 600, 800); g.fillStyle = b; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, d = Math.PI / n / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 900 * Math.cos(t - d), cy + 900 * Math.sin(t - d)); g.lineTo(cx + 900 * Math.cos(t + d), cy + 900 * Math.sin(t + d)); g.fill(); } }
/** Старение печати: крапинки, сгибы, потёртый край. */
function aged(g, w, h, seed) {
  let s = seed * 7919 + 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < w * h / 160; i++) { g.fillStyle = rnd() < 0.6 ? 'rgba(240,223,189,.16)' : 'rgba(40,20,10,.13)'; const r = 0.6 + rnd() * 1.6; g.fillRect(rnd() * w, rnd() * h, r, r); }
  const fold = (x, y, ww, hh, vert) => { const q = vert ? g.createLinearGradient(x, 0, x + ww, 0) : g.createLinearGradient(0, y, 0, y + hh); q.addColorStop(0, 'rgba(60,30,15,0)'); q.addColorStop(0.48, 'rgba(60,30,15,.16)'); q.addColorStop(0.52, 'rgba(255,240,210,.24)'); q.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = q; g.fillRect(x, y, ww, hh); };
  fold(0, h / 2 - 7, w, 14, false); fold(w / 2 - 7, 0, 14, h, true);
  g.strokeStyle = cream; g.lineWidth = 12; g.strokeRect(0, 0, w, h);
}

function fist(g) {
  const skin = '#f3dcae', o = dark;
  poly(g, [[-34, 40], [34, 40], [52, 190], [-52, 190]], o); poly(g, [[-27, 40], [27, 40], [43, 190], [-43, 190]], skin);
  poly(g, [[-50, 118], [50, 118], [64, 210], [-64, 210]], o);
  fillRR(g, -60, -62, 122, 132, 30, o); fillRR(g, -53, -55, 108, 118, 25, '#d9a865');
  stick(g, -4, -112, 50, 250, 0, { edge: cream });
  for (let i = 0; i < 4; i++) { const y = -58 + i * 31, w = [90, 96, 92, 80][i]; fillRR(g, -66, y - 3, w + 8, 36, 17, o); fillRR(g, -61, y + 1, w - 2, 27, 13, skin); }
  line(g, [[52, 34], [40, -2], [4, -20]], 45, o); line(g, [[52, 34], [40, -2], [4, -20]], 33, skin); fillRR(g, -10, -32, 19, 16, 7, '#fff0cf');
}
function posterRight(g, w, h) {
  rays(g, 220, 300, 18, red, deep); disc(g, 220, 292, 158, caramel); disc(g, 220, 292, 144, wafer);
  g.save(); g.translate(224, 338); g.scale(1.12, 1.12); fist(g); g.restore();
  g.fillStyle = cream; g.fillRect(0, 0, w, 84); fit(g, 'ПРАВОЕ ДЕЛО —', 220, 66, 404, 60, dark);
  poly(g, [[0, 462], [440, 440], [440, 620], [0, 620]], cream);
  fit(g, 'ПРАВАЯ', 220, 530, 400, 78, red); fit(g, 'ПАЛОЧКА!', 220, 602, 404, 78, dark);
}
function posterNoLefty(g, w) {
  g.fillStyle = caramel; g.fillRect(0, 0, 300, 420); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(197,40,31,.22)'; g.fillRect(0, i * 34, w, 14); }
  poly(g, [[20, 290], [84, 226], [200, 226], [264, 290], [264, 310], [20, 310]], pine); poly(g, [[112, 226], [142, 262], [172, 226]], cream);
  fillRR(g, 78, 82, 128, 158, 52, '#f3dcae'); g.save(); rr(g, 78, 82, 128, 158, 52); g.clip(); g.fillStyle = caramel; poly(g, [[158, 60], [230, 60], [230, 260], [142, 260], [152, 200], [146, 170]], '#c98a45'); g.restore();
  disc(g, 76, 160, 12, '#f3dcae', 18); disc(g, 208, 160, 12, '#c98a45', 18);
  fillRR(g, 66, 38, 152, 62, 28, dark); poly(g, [[56, 92], [228, 92], [214, 116], [70, 116]], red); disc(g, 142, 70, 15, red); stick(g, 142, 70, 7, 20, 0, { body: cream, shine: caramel });
  poly(g, [[86, 128], [134, 142], [134, 152], [86, 138]], dark); poly(g, [[198, 128], [150, 142], [150, 152], [198, 138]], dark);
  disc(g, 112, 158, 16, '#fff8e6', 11); disc(g, 172, 158, 16, '#fff8e6', 11); disc(g, 103, 162, 7, dark); disc(g, 163, 162, 7, dark);
  poly(g, [[142, 152], [156, 190], [130, 190]], '#b5712f');
  g.beginPath(); g.moveTo(142, 194); g.bezierCurveTo(112, 184, 92, 200, 76, 222); g.bezierCurveTo(104, 224, 126, 218, 142, 208); g.bezierCurveTo(158, 218, 180, 224, 208, 222); g.bezierCurveTo(192, 200, 172, 184, 142, 194); g.fillStyle = dark; g.fill();
  stick(g, 44, 238, 24, 96, -0.55, { edge: cream }); line(g, [[14, 206], [76, 272]], 9, red); line(g, [[76, 206], [14, 272]], 9, red);
  g.fillStyle = red; g.fillRect(0, 288, w, 130); fit(g, 'НЕ', 142, 334, 200, 46, cream); fit(g, 'ЛЕВАЧЬ!', 142, 390, 256, 66, cream);
}
export function gearShape(g, x, y, r, n, c, hole) { g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = (i - 0.5) / (n * 4) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.78; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); disc(g, x, y, r * 0.3, hole); }
function posterGear(g, w) {
  g.fillStyle = mint; g.fillRect(0, 0, 300, 420); disc(g, 70, 150, 150, '#a9cdbb');
  gearShape(g, 232, 176, 84, 10, dark, mint); gearShape(g, 252, 40, 44, 8, pine, mint);
  g.beginPath(); g.moveTo(0, 290); g.lineTo(0, 250); g.quadraticCurveTo(34, 238, 30, 206); g.quadraticCurveTo(0, 170, 6, 118); g.quadraticCurveTo(16, 56, 76, 58); g.quadraticCurveTo(122, 62, 124, 112);
  g.lineTo(148, 146); g.quadraticCurveTo(150, 156, 132, 156); g.lineTo(134, 166); g.lineTo(104, 176); g.lineTo(130, 196); g.quadraticCurveTo(132, 222, 108, 226); g.lineTo(84, 224); g.quadraticCurveTo(84, 250, 120, 262); g.lineTo(130, 290); g.closePath(); g.fillStyle = '#f3dcae'; g.fill();
  g.beginPath(); g.moveTo(104, 176); g.bezierCurveTo(130, 168, 146, 190, 172, 176); g.bezierCurveTo(186, 170, 190, 190, 176, 198); g.bezierCurveTo(150, 212, 130, 200, 112, 186); g.closePath(); g.fillStyle = red; g.fill();
  disc(g, 96, 118, 13, '#fff8e6', 15); disc(g, 102, 119, 6, dark); line(g, [[80, 96], [112, 88]], 8, dark); disc(g, 40, 146, 14, '#dcae72', 18);
  g.beginPath(); g.moveTo(0, 110); g.quadraticCurveTo(-4, 34, 74, 36); g.quadraticCurveTo(124, 40, 128, 88); g.lineTo(0, 104); g.fillStyle = red; g.fill(); line(g, [[-4, 106], [146, 86]], 12, deep);
  for (const [x, y, a] of [[176, 128, -0.9], [196, 240, 0.8], [158, 226, 1.5]]) { g.save(); g.translate(x, y); g.rotate(a); poly(g, [[-4, -16], [8, -16], [2, -3], [11, -3], [-7, 20], [-1, 3], [-10, 3]], '#ffe08a'); g.restore(); }
  g.fillStyle = dark; g.fillRect(0, 286, w, 130); fit(g, 'НЕ ЛИЖИ', 142, 336, 250, 56, cream); fit(g, 'МЕХАНИЗМ!', 142, 390, 256, 60, '#f2b04a');
}
function posterBite(g, w) {
  g.fillStyle = dark; g.fillRect(0, 0, 300, 420); disc(g, 142, 170, 128, '#4c2717');
  for (const x of [112, 176]) { disc(g, x, 96, 29, '#fff8e6', 33); disc(g, x + 11, 100, 12, dark); disc(g, x + 15, 95, 4, '#fff'); } line(g, [[78, 58], [122, 46]], 10, red); line(g, [[210, 58], [166, 46]], 10, red);
  g.save(); g.translate(142, 206); g.rotate(-0.16); fillRR(g, -150, -58, 316, 128, 26, caramel); fillRR(g, -150, -58, 316, 104, 26, wafer);
  for (let i = 0; i < 3; i++) line(g, [[-146, -26 + i * 26], [150, -26 + i * 26]], 5, '#b97a35');
  rr(g, -170, -66, 250, 140, 30); g.fillStyle = red; g.fill(); fit(g, 'ТВИПС', -42, 26, 180, 62, cream); poly(g, [[78, -66], [92, -50], [78, -34], [92, -18], [78, -2], [92, 14], [78, 30], [92, 46], [78, 62], [70, 74], [60, 74], [60, -66]], red);
  for (const [x, y] of [[166, -40], [146, -10], [152, 22], [170, 52]]) disc(g, x, y, 25, '#4c2717'); g.restore();
  for (const [x, y, r] of [[240, 262, 5], [258, 246, 4], [226, 278, 4], [262, 276, 6]]) disc(g, x, y, r, wafer);
  g.fillStyle = caramel; g.fillRect(0, 290, w, 130); fit(g, 'НАДКУСИЛ?', 142, 340, 254, 60, dark); fit(g, 'СОЗНАЙСЯ!', 142, 391, 254, 60, red);
}
function posterPour(g, w) {
  g.fillStyle = cream; g.fillRect(0, 0, 300, 420); poly(g, [[0, 0], [300, 0], [300, 120], [0, 230]], red);
  g.save(); g.translate(196, 78); g.rotate(-0.5); fillRR(g, -78, -46, 156, 112, 34, pine); g.fillStyle = mint; g.fillRect(-78, -28, 156, 14); fillRR(g, -88, -56, 176, 24, 12, pine); line(g, [[84, -20], [126, -24], [126, 26], [84, 26]], 14, pine); g.restore();
  g.beginPath(); g.moveTo(92, 96); g.bezierCurveTo(74, 118, 82, 160, 74, 204); g.lineTo(136, 204); g.bezierCurveTo(128, 160, 128, 128, 158, 72); g.closePath(); g.fillStyle = dark; g.fill(); line(g, [[100, 118], [96, 188]], 7, '#7a4527');
  g.save(); g.translate(142, 232); g.rotate(-0.05); fillRR(g, -124, -26, 248, 52, 14, wafer); for (let i = -4; i < 5; i++) line(g, [[i * 26, -22], [i * 26, 22]], 4, '#b97a35');
  g.beginPath(); g.moveTo(-90, -28); g.quadraticCurveTo(-30, -44, 34, -28); for (let i = 0; i < 6; i++) { const x = 34 - i * 22; g.quadraticCurveTo(x - 2, [8, 34, 16, 44, 22, 6][i], x - 20, [-2, 6, 0, 8, 2, -4][i]); } g.closePath(); g.fillStyle = dark; g.fill(); g.restore();
  g.fillStyle = dark; g.fillRect(0, 286, w, 130); fit(g, 'ЛЕЙ РОВНО', 142, 337, 254, 60, cream); fit(g, 'НЕ ПРОБУЙ!', 142, 390, 254, 60, '#f2b04a');
}
/** Человечек-пиктограмма: суставы заданы ломаными. */
function pict(g, head, limbs, c = dark) { disc(g, head[0], head[1], 15, c); limbs.forEach(l => line(g, l, 15, c)); }
function safety(g, w, h) {
  g.fillStyle = cream; g.fillRect(0, 0, w, h); g.fillStyle = pine; g.fillRect(0, 0, w, 66); fit(g, 'ОХРАНА ТРУДА', 220, 50, 380, 46, cream);
  const cell = (x, y, t, fn) => { g.save(); g.translate(x, y); fillRR(g, 0, 0, 200, 150, 14, '#fff3d6'); g.save(); rr(g, 0, 0, 200, 150, 14); g.clip(); fn(); g.restore(); rr(g, 0, 0, 200, 150, 14); g.lineWidth = 6; g.strokeStyle = red; g.stroke(); fillRR(g, 6, 116, 188, 32, 6, red); fit(g, t, 100, 140, 178, 24, '#fff3d6'); g.restore(); };
  cell(14, 78, 'НЕ СПИ В ВАННЕ', () => { fillRR(g, 24, 62, 152, 50, 18, pine); fillRR(g, 32, 56, 136, 22, 10, dark); pict(g, [56, 46], []); line(g, [[128, 58], [140, 34], [152, 58]], 13, dark); fit(g, 'Z', 92, 40, 40, 28, red); fit(g, 'Z', 114, 24, 40, 20, red); });
  cell(226, 78, 'НЕ ГРЫЗИ КОЛЛЕГУ', () => { pict(g, [62, 34], [[[56, 58], [52, 88], [40, 114]], [[52, 88], [68, 114]], [[56, 62], [92, 58]]]); pict(g, [140, 34], [[[140, 58], [140, 88], [128, 114]], [[140, 88], [154, 114]], [[140, 62], [100, 56]], [[140, 62], [168, 40]]], red); poly(g, [[76, 26], [92, 34], [76, 42]], '#fff3d6'); });
  cell(14, 236, 'УПАЛО — НЕ ЕШЬ', () => { pict(g, [70, 32], [[[60, 54], [44, 82], [48, 112]], [[44, 82], [70, 112]], [[60, 58], [92, 84]]]); stick(g, 134, 100, 18, 62, 1.45); line(g, [[106, 40], [158, 78]], 9, red); line(g, [[158, 40], [106, 78]], 9, red); });
  cell(226, 236, 'КАСКУ — НА ГОЛОВУ', () => { pict(g, [100, 46], [[[100, 70], [100, 100], [88, 122]], [[100, 100], [112, 122]], [[70, 40], [76, 78], [100, 74]], [[130, 40], [124, 78], [100, 74]]]); g.beginPath(); g.arc(100, 38, 24, Math.PI, 0); g.fillStyle = caramel; g.fill(); line(g, [[70, 38], [130, 38]], 8, caramel); });
}
function banner(g, w, h) {
  g.fillStyle = red; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 12; i++) q.addColorStop(i / 12, i % 2 ? 'rgba(60,5,0,.22)' : 'rgba(255,150,110,.10)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e9b34f'; g.fillRect(0, 4, w, 4); g.fillRect(0, h - 8, w, 4); fit(g, 'КАЖДОЙ ОБЁРТКЕ — ПРАВУЮ ПАЛОЧКУ!', w / 2, 43, w - 30, 40, '#ffeec4');
}
export function drawPosters(g) {
  g.fillStyle = cream; g.fillRect(0, 0, 1024, 1024);
  [['right', posterRight], ['nolefty', posterNoLefty], ['gear', posterGear], ['bite', posterBite], ['pour', posterPour], ['safety', safety]].forEach(([n, fn], i) => inRect(g, POSTER[n], (c, w, h) => { fn(c, w, h); aged(c, w, h, i + 3); }));
  inRect(g, POSTER.banner, banner);
}
