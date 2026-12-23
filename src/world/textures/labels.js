// Графика упаковки и эмблема завода. Рисует в любой 2D-контекст, размеры — в пикселях холста.
// Шрифт Dela Gothic One должен быть загружен до вызова (ведущий делает это при старте).
const SIDES = {
  right: { base: '#c5281f', hi: '#dd4030', lo: '#8f1712', wave: '#e39a35', wave2: '#f6c667', dark: '#35190e', text: '#fff3d6', word: 'ПРАВАЯ', dir: 1 },
  left: { base: '#3f7d6d', hi: '#5c9d8b', lo: '#25544a', wave: '#c9bd9a', wave2: '#e9e2c6', dark: '#1c332d', text: '#f7f4e2', word: 'ЛЕВАЯ', dir: -1 },
};
const FONT = '"Dela Gothic One", "Arial Black", sans-serif';

/** Подобрать кегль, чтобы строка уместилась в maxW × maxH. */
function fit(g, text, maxW, maxH) { g.font = `100px ${FONT}`; const s = Math.min(maxH / 0.74, 100 * maxW / g.measureText(text).width); g.font = `${s}px ${FONT}`; return s; }

/** Лента карамели через всю этикетку: thick — толщина в долях высоты. */
function ribbon(g, w, h, y0, thick, color) {
  g.beginPath(); g.moveTo(-2, h * y0);
  g.bezierCurveTo(w * 0.28, h * (y0 + 0.24), w * 0.42, h * (y0 + 0.16), w * 0.6, h * (y0 - 0.12)); g.bezierCurveTo(w * 0.74, h * (y0 - 0.34), w * 0.88, h * (y0 - 0.44), w + 2, h * (y0 - 0.4));
  g.lineTo(w + 2, h * (y0 - 0.4 + thick * 1.5));
  g.bezierCurveTo(w * 0.88, h * (y0 - 0.42 + thick * 1.5), w * 0.76, h * (y0 - 0.26 + thick), w * 0.6, h * (y0 - 0.05 + thick)); g.bezierCurveTo(w * 0.42, h * (y0 + 0.24 + thick), w * 0.26, h * (y0 + 0.3 + thick), -2, h * (y0 + thick * 0.7));
  g.closePath(); g.fillStyle = color; g.fill();
}
function roundRect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/** Палочка в разрезе: вафля, карамель, шоколад. (x, y) — центр. */
function stick(g, x, y, len, r, c, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  roundRect(g, -len / 2 - r * 0.16, -r * 1.16, len + r * 0.32, r * 2.32, r); g.fillStyle = c.text; g.fill();
  roundRect(g, -len / 2, -r, len, r * 2, r * 0.9); g.fillStyle = '#5a2c17'; g.fill();
  g.save(); g.clip();
  // Откушенный край показывает начинку
  const e = len * 0.27; g.fillStyle = '#e8bd76'; g.fillRect(len / 2 - e, -r * 0.72, e, r * 1.5); g.fillStyle = '#d9902f'; g.fillRect(len / 2 - e, -r * 0.72, e, r * 0.5);
  g.strokeStyle = '#b9853f'; g.lineWidth = r * 0.1; for (let i = 0; i < 6; i++) { const q = len / 2 - e + (i + 0.5) * e / 6; g.beginPath(); g.moveTo(q, -r * 0.2); g.lineTo(q - r * 0.25, r * 0.78); g.stroke(); }
  g.strokeStyle = '#7d4526'; g.lineWidth = r * 0.24; g.lineCap = 'round';
  for (let q = -len / 2 + r * 0.7; q < len / 2 - e - r * 0.3; q += r * 0.95) { g.beginPath(); g.moveTo(q, r * 0.6); g.quadraticCurveTo(q + r * 0.05, -r * 0.3, q + r * 0.45, -r * 0.62); g.stroke(); }
  g.fillStyle = 'rgba(255,235,205,.4)'; roundRect(g, -len / 2 + r * 0.6, -r * 0.8, len * 0.5, r * 0.2, r * 0.1); g.fill();
  g.restore(); g.restore();
}

/**
 * Лицо обёртки батончика «ТВИПС». Хорошо при любых пропорциях; рассчитано на 2.5:1…4:1.
 * side: 'right' — наша, красная; 'left' — конкурент, мятная, всё наклонено не туда.
 * crimp:false убирает золотые зубчатые края (для плакатов и коробок).
 */
export function drawTwipsLabel(g, w, h, { side = 'right', crimp = true } = {}) {
  const c = SIDES[side] ?? SIDES.right, d = c.dir; g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineJoin = 'round';
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, c.hi); bg.addColorStop(0.38, c.base); bg.addColorStop(1, c.lo); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.save(); if (d < 0) { g.translate(w, 0); g.scale(-1, 1); }
  // Лучи из нижнего угла, едва заметные
  g.globalAlpha = 0.07; g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const a = -0.04 - i * 0.18, R = w + h; g.beginPath(); g.moveTo(0, h * 1.05); g.lineTo(Math.cos(a) * R, h * 1.05 + Math.sin(a) * R); g.lineTo(Math.cos(a - 0.08) * R, h * 1.05 + Math.sin(a - 0.08) * R); g.fill(); } g.globalAlpha = 1;
  ribbon(g, w, h, 0.71, 0.26, c.dark); ribbon(g, w, h, 0.69, 0.23, c.wave); ribbon(g, w, h, 0.7, 0.06, c.wave2); g.restore();

  const wide = w / h > 1.7, m = crimp ? Math.min(w * 0.06, h * 0.2) : w * 0.02, iw = w - 2 * m;
  const lw = iw * (wide ? 0.7 : 0.9), lh = h * (wide ? 0.44 : 0.3), lx = wide ? w / 2 - d * iw * 0.115 : w / 2, ly = h * (wide ? 0.4 : 0.36);
  // Логотип: обводка какао, сливочные буквы, наклон в «правильную» сторону
  g.save(); g.translate(lx, ly); g.transform(1, -0.045 * d, -0.13 * d, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const s = fit(g, 'ТВИПС', lw * 0.93, lh), base = s * 0.36;
  g.strokeStyle = c.dark; g.lineWidth = s * 0.2; g.strokeText('ТВИПС', s * 0.025, base + s * 0.055); g.fillStyle = c.dark; g.fillText('ТВИПС', s * 0.025, base + s * 0.055);
  const tg = g.createLinearGradient(0, base - s * 0.74, 0, base); tg.addColorStop(0, '#fffaf0'); tg.addColorStop(0.55, c.text); tg.addColorStop(1, c.wave2); g.fillStyle = tg; g.fillText('ТВИПС', 0, base); g.restore();
  // Плашка «… ПАЛОЧКА» со стрелкой
  const pw = iw * (wide ? 0.6 : 0.86), ph = h * (wide ? 0.17 : 0.11), px = lx - pw / 2, py = h * (wide ? 0.745 : 0.8);
  roundRect(g, px, py, pw, ph, ph / 2); g.fillStyle = c.dark; g.fill(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const word = c.word + ' ПАЛОЧКА', fs = fit(g, word, pw - ph * 2.1, ph * 0.56); g.fillStyle = c.text;
  g.fillText(word, px + pw / 2 - d * ph * 0.42, py + ph / 2 + fs * 0.36);
  const ax = d > 0 ? px + pw - ph * 0.78 : px + ph * 0.78, ay = py + ph / 2, ar = ph * 0.3; g.fillStyle = c.wave2; g.beginPath(); g.moveTo(ax + d * ar * 1.3, ay); g.lineTo(ax - d * ar * 0.1, ay - ar); g.lineTo(ax - d * ar * 0.1, ay - ar * 0.36); g.lineTo(ax - d * ar * 1.3, ay - ar * 0.36); g.lineTo(ax - d * ar * 1.3, ay + ar * 0.36); g.lineTo(ax - d * ar * 0.1, ay + ar * 0.36); g.lineTo(ax - d * ar * 0.1, ay + ar); g.closePath(); g.fill();
  if (wide) stick(g, w / 2 + d * iw * 0.375, h * 0.53, Math.min(h * 0.82, iw * 0.25), Math.min(h * 0.115, iw * 0.036), c, d > 0 ? -1.12 : -Math.PI + 1.12); else stick(g, w / 2, h * 0.64, w * 0.6, h * 0.05, c, -0.1 * d);

  if (crimp) for (const e of [0, 1]) {
    g.save(); if (e) { g.translate(w, 0); g.scale(-1, 1); } const n = Math.max(6, Math.round(h / m * 2.4)), z = m * 0.16;
    const gg = g.createLinearGradient(0, 0, m, 0); gg.addColorStop(0, '#b27a26'); gg.addColorStop(0.5, '#f0cd7c'); gg.addColorStop(1, '#c08a30'); g.fillStyle = gg;
    g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= n; i++) g.lineTo(m * 0.84 + (i % 2 ? z : 0), h * i / n); g.lineTo(0, h); g.fill();
    g.strokeStyle = 'rgba(90,50,10,.35)'; g.lineWidth = Math.max(1, m * 0.05); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(m * 0.17 * i, 0); g.lineTo(m * 0.17 * i, h); g.stroke(); } g.restore();
  }
  g.restore();
}

/** Эмблема завода: шестерня-медаль, палочка и стрелка вправо. (x, y) — центр, size — диаметр. mono: '#цвет' — одноцветный оттиск для печатей и бланков, фон не трогает. */
export function drawFactoryLogo(g, x, y, size, { mono = null } = {}) {
  const R = size / 2, dark = mono ?? '#35190e', red = '#c5281f', cream = '#fff3d6', gold = '#e39a35'; g.save(); g.translate(x, y); g.lineJoin = 'round';
  const n = 16; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = Math.PI / n; for (const [k, r] of [[-0.62, 0.89], [-0.42, 1], [0.42, 1], [0.62, 0.89]]) g.lineTo(Math.cos(a + k * q) * R * r, Math.sin(a + k * q) * R * r); } g.closePath(); if (mono) { g.moveTo(R * 0.8, 0); g.arc(0, 0, R * 0.8, 0, Math.PI * 2, true); } g.fillStyle = dark; g.fill('evenodd');
  const disc = (r, f) => { g.beginPath(); g.arc(0, 0, R * r, 0, 7); g.fillStyle = f; g.fill(); };
  if (!mono) { disc(0.85, gold); disc(0.8, cream); disc(0.6, red); }
  // Надписи по кругу
  g.fillStyle = dark; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${R * 0.138}px ${FONT}`;
  const arc = (text, r, top) => { const w = [...text].map(ch => g.measureText(ch).width + R * 0.022), sum = w.reduce((p, q) => p + q, 0); let a = -sum / 2; [...text].forEach((ch, i) => { const t = (a + w[i] / 2) / (R * r); a += w[i]; g.save(); g.rotate(top ? t : -t); g.translate(0, top ? -R * r : R * r); g.fillText(ch, 0, 0); g.restore(); }); };
  arc('ЗАВОД ПРАВЫХ ПАЛОЧЕК', 0.7, true); arc('ТВИПС', 0.7, false);
  for (const s of [-1, 1]) { g.save(); g.rotate(s * 2.32); g.translate(0, -R * 0.7); g.beginPath(); g.arc(0, 0, R * 0.035, 0, 7); g.fill(); g.restore(); }
  if (mono) { g.beginPath(); g.arc(0, 0, R * 0.58, 0, 7); g.lineWidth = R * 0.045; g.strokeStyle = mono; g.stroke(); }
  // Палочка с наконечником-стрелкой
  g.rotate(-0.42); const L = R * 0.4, q = R * 0.125;
  const arrow = p => { g.beginPath(); g.moveTo(-L - p, -q - p); g.lineTo(L * 0.42, -q - p); g.lineTo(L * 0.42 - p * 0.4, -q * 2.1 - p); g.lineTo(L * 1.12 + p * 1.5, 0); g.lineTo(L * 0.42 - p * 0.4, q * 2.1 + p); g.lineTo(L * 0.42, q + p); g.lineTo(-L - p, q + p); g.closePath(); };
  if (mono) { arrow(0); g.fillStyle = mono; g.fill(); } else {
    arrow(R * 0.045); g.fillStyle = cream; g.fill(); arrow(0); g.fillStyle = dark; g.fill(); g.save(); g.clip(); g.fillStyle = '#e8bd76'; g.fillRect(-L, -q, L * 0.42, q * 2); g.fillStyle = gold; g.fillRect(-L, -q, L * 0.42, q * 0.75);
    g.strokeStyle = '#7d4526'; g.lineWidth = R * 0.028; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const t = -L * 0.42 + i * L * 0.25; g.beginPath(); g.moveTo(t, q * 0.65); g.lineTo(t + L * 0.14, -q * 0.65); g.stroke(); } g.restore(); }
  g.restore();
}
