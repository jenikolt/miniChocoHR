// Роспись тканей в общем атласе 1024×1024. Все размеры узоров в метрах.
import { torsoPx } from './body.js';
import { shade, col } from './mesher.js';

export const RECT = { torso: [0, 0, 1024, 512, 1060, 790], sleeve: [0, 512, 512, 256, 1500, 480], leg: [512, 512, 512, 256, 1300, 330], skirt: [0, 768, 512, 256, 480, 430] };
export const css = (c, k = 1, a = 1) => { const q = shade(c, k), h = q.getHexString(); return a === 1 ? '#' + h : `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4), 16)},${a})`; };
const lum = c => { const q = col(c); return q.r * 0.3 + q.g * 0.6 + q.b * 0.1; };

/** Рисунок по клеткам: строки из . и #, крупная «вязка» */
const MOTIF = {
  isle: ['..#..#..', '.###.##.', '#.#..#.#', '.###.##.', '..#..#..', '........', '#...#...', '.#.#.#.#', '..#...#.', '........'],
  diamonds: ['...##...', '..####..', '.##..##.', '##....##', '.##..##.', '..####..', '...##...', '........'],
  sticks: ['.######.', '########', '########', '.######.', '........', '........', '........', '........'],
};
/** Заливка области тканью. kind: plain|knit|isle|diamonds|sticks|stripes|plaid|dots|herring|pinstripe|denim */
export function cloth(g, rect, kind, c1, c2 = '#f0dfbd', rnd = Math.random, k = 1) {
  const [X, Y, W, H, sx, sy] = RECT[rect]; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.fillStyle = css(c1); g.fillRect(X, Y, W, H); g.translate(X, Y); g.scale(sx, sy); const w = W / sx, h = H / sy;
  if (kind === 'plaid') { const s = 0.075 * k; for (let x = 0; x < w; x += s) { g.fillStyle = css(c1, 0.42, 0.5); g.fillRect(x, 0, s * 0.45, h); g.fillStyle = css(c2, 1, 0.55); g.fillRect(x + s * 0.7, 0, s * 0.05, h); } for (let y = 0; y < h; y += s) { g.fillStyle = css(c1, 0.42, 0.5); g.fillRect(0, y, w, s * 0.45); g.fillStyle = css(c2, 1, 0.55); g.fillRect(0, y + s * 0.7, w, s * 0.05); } }
  if (kind === 'stripes') { g.fillStyle = css(c2); for (let y = 0.012; y < h; y += 0.056 * k) g.fillRect(0, y, w, 0.024 * k); }
  if (kind === 'vstripes') { g.fillStyle = css(c2, 1, 0.8); for (let x = 0; x < w; x += 0.03 * k) g.fillRect(x, 0, 0.011 * k, h); }
  if (kind === 'pinstripe') { g.fillStyle = css(lum(c1) > 0.3 ? '#3a2a22' : '#e9dcc4', 1, 0.2); for (let x = 0; x < w; x += 0.021) g.fillRect(x, 0, 0.0016, h); }
  if (kind === 'herring') { g.strokeStyle = css(lum(c1) > 0.3 ? '#2d211b' : '#eadfca', 1, 0.17); g.lineWidth = 0.0016; g.beginPath(); for (let x = 0, i = 0; x < w; x += 0.014, i++) for (let y = -0.02; y < h; y += 0.0055) { g.moveTo(x, y + (i % 2 ? 0.01 : 0)); g.lineTo(x + 0.014, y + (i % 2 ? 0 : 0.01)); } g.stroke(); }
  if (kind === 'dots') { g.fillStyle = css(c2); for (let y = 0.01, j = 0; y < h; y += 0.034 * k, j++) for (let x = (j % 2) * 0.02 * k; x < w; x += 0.04 * k) { g.beginPath(); g.arc(x, y, 0.0068 * k, 0, 7); g.fill(); } }
  if (kind === 'flowers') for (let y = 0.02, j = 0; y < h; y += 0.052, j++) for (let x = (j % 2) * 0.032; x < w; x += 0.064) { g.fillStyle = css(c2); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.257) * 0.0085, y + Math.sin(i * 1.257) * 0.0085, 0.0062, 0, 7); g.fill(); } g.fillStyle = '#e8b13a'; g.beginPath(); g.arc(x, y, 0.005, 0, 7); g.fill(); }
  if (MOTIF[kind]) { const M = MOTIF[kind], s = 0.0072; const bands = kind === 'isle' ? [[0.1, c2], [0.24, '#d8a640'], [0.38, c2]] : kind === 'sticks' ? Array.from({ length: 9 }, (_, i) => [0.04 + i * 0.075, i % 2 ? c2 : '#d8a640']) : [[0.16, c2], [0.3, c2]]; bands.forEach(([y0, c], b) => { g.fillStyle = css(c); if (kind === 'isle') { g.fillRect(0, y0 - s * 2, w, s); g.fillRect(0, y0 + s * 11, w, s); } for (let j = 0; j < M.length; j++) for (let x = kind === 'sticks' && b % 2 ? -s * 6 : 0, i = 0; x < w; x += s, i++) if (M[j][i % (kind === 'sticks' ? 12 : 8)] === '#') g.fillRect(x, y0 + j * s, s * 1.04, s * 1.04); }); }
  if (kind === 'denim') { g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 0.0012; g.beginPath(); for (let x = -h; x < w; x += 0.0045) { g.moveTo(x, h); g.lineTo(x + h, 0); } g.stroke(); }
  if (kind === 'knit' || MOTIF[kind]) { g.strokeStyle = 'rgba(20,8,4,.15)'; g.lineWidth = 0.0013; g.beginPath(); for (let y = 0; y < h; y += 0.0072) for (let x = 0; x < w; x += 0.0072) { g.moveTo(x, y); g.lineTo(x + 0.0036, y + 0.0052); g.lineTo(x + 0.0072, y); } g.stroke(); }
  g.restore(); folds(g, rect, rnd);
}
/** Мягкие складки и затемнение подмышек */
export function folds(g, rect, rnd) {
  const [X, Y, W, H] = RECT[rect]; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  const soft = (x, y, rx, ry, rot, c) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  if (rect === 'torso') { for (const u of [0.25, 0.75]) soft(u * 1024, 285, 95, 230, 0, 'rgba(25,8,10,.42)'); for (let i = 0; i < 16; i++) { const x = rnd() * 1024, y = 250 + rnd() * 250; soft(x, y, 60 + rnd() * 80, 6 + rnd() * 9, (rnd() - 0.5) * 0.9, 'rgba(25,8,10,.13)'); soft(x + 4, y - 11, 60, 7, 0, 'rgba(255,240,215,.09)'); } }
  else if (rect === 'skirt') for (let i = 0; i < 22; i++) { const x = (i + rnd() * 0.5) * W / 22; soft(X + x, Y + H * 0.35, 7, H * 0.7, 0, 'rgba(20,6,8,.2)'); } else for (let i = 0; i < 12; i++) soft(X + rnd() * W, Y + H * (rect === 'sleeve' ? 0.35 + rnd() * 0.6 : 0.3 + rnd() * 0.7), 60 + rnd() * 70, 4 + rnd() * 5, (rnd() - 0.5) * 0.3, 'rgba(25,8,10,.15)');
  g.restore();
}
/** Многоугольник на груди: точки в метрах, стороны дробятся, чтобы лечь по развёртке. */
export function area(g, S, pts, fill, { back = false, stroke, width = 2, open = false, dash } = {}) {
  g.beginPath(); const n = pts.length; for (let i = 0; i < (open ? n - 1 : n); i++) { const a = pts[i], b = pts[(i + 1) % n]; for (let k = 0; k <= 8; k++) { const [x, y] = torsoPx(S, a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8, back); i || k ? g.lineTo(x, y) : g.moveTo(x, y); } }
  if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.setLineDash(dash ?? []); g.strokeStyle = stroke; g.lineWidth = width; g.lineJoin = g.lineCap = 'round'; g.stroke(); g.setLineDash([]); }
}
/** Надпись на груди: центр (x, y), высота букв в метрах */
export function label(g, S, text, x, y, h, color, { font = '"Dela Gothic One"', rot = 0, back = false } = {}) { const [px, py] = torsoPx(S, x, y, back), [qx] = torsoPx(S, x + 0.01, y, back), [, qy] = torsoPx(S, x, y + 0.01, back); g.save(); g.translate(px, py); g.scale(Math.abs(qx - px) * 100, Math.abs(qy - py) * 100); g.rotate(rot); g.scale(h / 100, h / 100); g.font = `100px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, 0, 0); g.restore(); }
