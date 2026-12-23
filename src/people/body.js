// Тело: поверхность торса с прямым и обратным отображением (для росписи и накладных деталей), руки, кисти, ноги, обувь.
import * as THREE from 'three';
import { V, at4, clamp, col, curve, gauss, lerp, mixCol, shade, sstep } from './mesher.js';
import { BI, bi } from './rig.js';

const PI = Math.PI, spow = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
/** Поверхность вращения с разной глубиной спереди и сзади. keys: [[y, полуширина, глубина спереди, глубина сзади], ...] снизу вверх */
const ARC = new Map(); // угол по доле периметра: развёртка без сжатия на «коробчатых» сечениях
function arcTable(p) { if (ARC.has(p)) return ARC.get(p); const n = 720, len = [0]; let px = 0, pz = -1; for (let i = 1; i <= n; i++) { const a = -PI + 2 * PI * i / n, x = 1.5 * spow(Math.sin(a), p), z = spow(Math.cos(a), p); len.push(len[i - 1] + Math.hypot(x - px, z - pz)); px = x; pz = z; } const T = len[n], t = { a: u => { const L = clamp(u) * T; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= L) lo = m; else hi = m; } return -PI + 2 * PI * (lo + (L - len[lo]) / (len[hi] - len[lo] || 1)) / n; }, u: a => { const q = clamp((a + PI) / (2 * PI)) * n, i = Math.min(n - 1, q | 0); return lerp(len[i], len[i + 1], q - i) / T; } }; ARC.set(p, t); return t; }
export class Surface {
  constructor(keys, { n = 2.35, bump = null, rows = 72 } = {}) {
    this.p = 2 / n; this.arc = arcTable(this.p); this.bump = bump; const c = [0, 1, 2, 3].map(i => new THREE.SplineCurve(keys.map((k, j) => new THREE.Vector2(j, k[i])))), dense = [];
    for (let i = 0; i <= 240; i++) dense.push(c.map(q => q.getPoint(i / 240).y));
    const len = [0]; for (let i = 1; i <= 240; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], (dense[i][1] - dense[i - 1][1]) * 0.55)); this.len = len[240]; this.rows = [];
    for (let j = 0, i = 0; j <= rows; j++) { const L = this.len * j / rows; while (i < 239 && len[i + 1] < L) i++; const k = clamp((L - len[i]) / (len[i + 1] - len[i] || 1)); this.rows.push(dense[i].map((q, m) => lerp(q, dense[i + 1][m], k))); }
  }
  row(s) { const t = clamp(s) * (this.rows.length - 1), i = Math.min(this.rows.length - 2, t | 0), k = t - i, a = this.rows[i], b = this.rows[i + 1]; return this._r = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; }
  /** u: 0.5 — перёд, 0/1 — шов на спине; возрастает к +X */
  at(u, s, out = V(), extra = 0) {
    const [y, w, df, db] = this.row(s), a = this.arc.a(u - Math.floor(u) || (u >= 1 ? 1 : 0)), sa = Math.sin(a), ca = Math.cos(a), x = spow(sa, this.p) * (w + extra), z = spow(ca, this.p) * ((ca > 0 ? df : db) + extra);
    out.set(x, y, z); if (this.bump) out.z += this.bump(x, y, ca); return out;
  }
  sAt(y) { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (this.row(m)[0] < y) a = m; else b = m; } return (a + b) / 2; }
  /** Точка груди (x, y) → [u, s] */
  find(x, y, back) { const s = this.sAt(y), w = this.row(s)[1], q = clamp(x / w, -0.999, 0.999), a = Math.asin(spow(q, 1 / this.p)); return [this.arc.u(back ? (a >= 0 ? PI - a : -PI - a) : a), s]; }
  normal(u, s, out = V()) { const e = 0.004, a = this.at(u + e, s), b = this.at(u - e, s), c = this.at(u, Math.min(1, s + e)), d = this.at(u, Math.max(0, s - e)); return out.crossVectors(a.sub(b), c.sub(d)).normalize(); }
  front(x, y, off = 0, out = V(), back) { const [u, s] = this.find(x, y, back); this.at(u, s, out); if (off) out.addScaledVector(this.normal(u, s, V()), off); return out; }
}

/** Доли костей торса по высоте; ниже пояса полы одежды тянутся за бёдрами. drape: 0 — жёстко, 1 — юбка, 2 — только перёд */
export function torsoBones(M, drape = 0, knee = 0) {
  const T = M.T; return p => {
    const y = p.y;
    if (y < 0.05 && drape) {
      let k = sstep(0.05, -0.085, y); if (drape === 2) k *= 0.5 * sstep(-0.05, 0.06, p.z); const L = sstep(-0.075, 0.075, p.x), sh = knee ? sstep(-M.thigh + 0.07, -M.thigh - 0.07, y) : 0;
      if (sh > 0) return L > 0.5 ? [bi('thigh', 1), k * L * (1 - sh), bi('shin', 1), k * L * sh, bi('thigh', -1), k * (1 - L) * (1 - sh), bi('shin', -1), k * (1 - L) * sh] : [bi('thigh', -1), k * (1 - L) * (1 - sh), bi('shin', -1), k * (1 - L) * sh, bi('thigh', 1), k * L * (1 - sh), bi('shin', 1), k * L * sh];
      return [BI.hips, 1 - k, bi('thigh', 1), k * L, bi('thigh', -1), k * (1 - L)];
    }
    const a = sstep(0.08 * T, 0.33 * T, y), b = sstep(0.36 * T, 0.64 * T, y), sd = p.x > 0 ? 1 : -1, c = b * 0.45 * sstep(0.35, 0.95, Math.abs(p.x) / M.jx) * sstep(0.6 * T, 0.8 * T, y);
    if (b <= 0) return [BI.hips, 1 - a, BI.spine, a]; return [BI.spine, 1 - b, BI.chest, b - c, bi('clav', sd), c];
  };
}

/** Торс. puff — припуск одежды; hem — насколько полы ниже тазобедренной точки. */
export function torsoSurface(M, { puff = 0, hem = 0, flare = 0.01, boxy = 0, waistK = 1 } = {}) {
  const T = M.T, b = Math.max(0, M.belly), p = puff, hip = M.hip + p, wa = M.waist * waistK + p, ch = M.chest + p, sh = M.shoulder + p * 0.5, nr = M.neckR;
  const wd = 0.098 + b * 0.055 + p + Math.min(0, M.belly) * 0.02, cd = 0.105 + b * 0.02 + p, db = 0.092 + p + b * 0.012, keys = [];
  if (hem) keys.push([-hem + 0.03, (hip + flare) * 0.86, 0.09 + b * 0.03, 0.085], [-hem, (hip + flare) * 0.96, 0.118 + b * 0.05 + p, 0.112 + p], [-hem + 0.004, hip + flare, 0.126 + b * 0.05 + p, 0.12 + p], [-hem * 0.45, hip + flare * 0.6, 0.12 + b * 0.055 + p, 0.114 + p]);
  else keys.push([-0.115, hip * 0.3, 0.03, 0.03], [-0.098, hip * 0.72, 0.075, 0.08], [-0.045, hip * 0.96, 0.105 + b * 0.03, 0.108]);
  keys.push([0.03, hip, 0.112 + b * 0.05 + p, 0.112 + p], [0.2 * T, lerp(hip, wa, 0.65), 0.106 + b * 0.075 + p, 0.098 + p], [0.4 * T, wa, wd, db], [0.62 * T, ch, cd, 0.1 + p], [0.76 * T, lerp(ch, sh, 0.75), 0.1 + p, 0.102 + p], [0.862 * T, sh * 0.9, 0.082 + p, 0.088 + p], [0.915 * T, sh * 0.68, 0.069 + p, 0.075 + p * 0.8], [0.965 * T, nr * 1.65, nr * 1.22 + p * 0.5, nr * 1.4 + p * 0.5], [1.0 * T, nr * 1.16, nr * 1.05, nr * 1.2], [1.012 * T, nr * 0.9, nr * 0.8, nr * 0.9]);
  if (boxy) for (const k of keys) k[1] *= 1;
  const bust = M.bust; return new Surface(keys, { n: 2.35, bump: bust ? (x, y, c) => (c > 0 ? bust * 0.034 * gauss(Math.abs(x) - 0.062, 0.062) * gauss(y - 0.62 * T, y > 0.62 * T ? 0.085 : 0.055) : 0) : null });
}

export const TORSO_PX = [0, 0, 1024, 512];
/** UV торса: верхняя половина атласа */
export const uvTorso = (u, v) => [u, 1 - (4 + (1 - v) * 504) / 1024];
export const torsoPx = (S, x, y, back) => { const [u, s] = S.find(x, y, back); return [u * 1024, 4 + (1 - s) * 504]; };
export const uvSleeve = (u, v) => [(4 + u * 504) / 1024, 1 - (516 + v * 248) / 1024];
export const uvLeg = (u, v) => [(516 + u * 504) / 1024, 1 - (516 + v * 248) / 1024];
export const uvSkirt = (u, v) => [(4 + u * 504) / 1024, 1 - (772 + (1 - v) * 248) / 1024];

/** Накладная деталь: fn(u, v) → [x, y] на груди; края утоплены, середина приподнята на off. */
export function patch(m, S, fn, off, o = {}) {
  const nu = o.nu ?? 6, nv = o.nv ?? 9, bev = (k, n) => (k <= 0 ? 0 : k >= n ? 1 : 0.035 + 0.93 * (k - 1) / (n - 2));
  return m.grid(nu, nv, (u, v, p) => { const i = Math.round(u * nu), j = Math.round(v * nv), a = bev(i, nu), b = bev(j, nv), [x, y, k = 1] = fn(a, b), edge = i === 0 || i === nu || j === 0 || j === nv; S.front(x, y, edge ? -0.002 : off * k, p, o.back); }, { rough: 0.85, ...o, wrap: false, out: V(0, 0, o.back ? -1 : 1) });
}

const armW = (M, s, r) => p => { const d = (M.jy - M.up - p.y) / (r * 1.35); return d <= -1 ? bi('arm', s) : d < 0 ? [bi('arm', s), 1 - sstep(-1, 0, d), bi('elb', s), sstep(-1, 0, d)] : d < 1 ? [bi('elb', s), 1 - sstep(0, 1, d), bi('fore', s), sstep(0, 1, d)] : bi('fore', s); };
/** Рукав или голая рука. len 0..1 — доля длины до запястья. */
export function limbArm(m, M, s, { r0, r1, r2, len = 1, close = true, folds = 1, ...o }) {
  const L = (M.up + M.fore) * len + (len === 1 ? 0.006 : 0), nv = 28, prof = curve([[0, r0], [M.up * 0.55, lerp(r0, r1, 0.7)], [M.up, r1], [L * 0.97, r2], [L, r2]]);
  return m.grid(16, nv, (u, v, p) => {
    const j = v * nv, a = u * 2 * PI; let y, r; if (j <= 6) { const b = (j / 6) * PI / 2; r = Math.sin(b) * r0; y = Math.cos(b) * r0; } else if (j <= nv - 2) { const d = (j - 6) / (nv - 8) * L; y = -d; r = prof(d); r *= 1 + folds * (0.03 * Math.sin(d * 230 + Math.sin(a) * 2) * gauss(d - M.up, 0.05) + 0.022 * Math.sin(d * 260 + Math.cos(a) * 2) * gauss(d - L + 0.03, 0.03)); } else { const k = j - nv + 2; y = -L + (k > 1 ? 0.025 : 0); r = close ? r2 * (k > 1 ? 0.55 : 0.86) : r2; }
    p.set(s * M.jx + Math.sin(a) * r - s * Math.max(0, y) * 0.45, M.jy + y * (y > 0 ? 0.85 : 1), Math.cos(a) * r);
  }, { bone: armW(M, s, r1), rough: 0.88, ...o });
}
export function limbLeg(m, M, s, { r0 = M.thighR, r1, r2, len = 1, folds = 1, ...o }) {
  const L = (M.thigh + M.shin) * len, nv = 28, x0 = s * M.legX, prof = curve([[0, r0], [M.thigh * 0.4, lerp(r0, r1, 0.35)], [M.thigh, r1], [M.thigh * 1.35, lerp(r1, r2, 0.35) * (folds ? 1 : 1.06)], [L, r2]]);
  const w = p => { const d = (-M.thigh - p.y) / (r1 * 1.4); return d <= -1 ? bi('thigh', s) : d < 0 ? [bi('thigh', s), 1 - sstep(-1, 0, d), bi('knee', s), sstep(-1, 0, d)] : d < 1 ? [bi('knee', s), 1 - sstep(0, 1, d), bi('shin', s), sstep(0, 1, d)] : bi('shin', s); };
  return m.grid(16, nv, (u, v, p) => {
    const j = v * nv, a = u * 2 * PI; let y, r; if (j <= 6) { const b = (j / 6) * PI / 2; r = Math.sin(b) * r0; y = Math.cos(b) * r0; } else if (j <= nv - 2) { const d = (j - 6) / (nv - 8) * L; y = -d; r = prof(d) * (1 + folds * (0.022 * Math.sin(d * 150 + Math.sin(a) * 2) * gauss(d - M.thigh, 0.06) + 0.03 * Math.sin(d * 190 + Math.cos(a)) * gauss(d - L + 0.03, 0.045))); } else { const k = j - nv + 2; y = -L + (k > 1 ? 0.03 : 0); r = r2 * (k > 1 ? 0.5 : 0.85); }
    p.set(x0 + Math.sin(a) * r, y, Math.cos(a) * r * (y > -M.thigh ? 1.06 : 1));
  }, { bone: w, rough: 0.88, ...o });
}

/** Кисть: ладонь, четыре пальца по две фаланги, большой палец. */
export function hand(m, M, s, { color, glove = false }) {
  const q = M.hand, X = s * M.jx, wy = M.jy - M.up - M.fore, H = bi('hand', s), base = col(color), tip = glove ? shade(color, 0.94) : mixCol(color, '#d9604c', 0.22), o = { skin: glove ? 0 : 1, rough: glove ? 0.8 : 0.58 }, k = glove ? 1.13 : 1;
  const rx = curve([[-0.02, 0.0135], [0, 0.0155], [0.03, 0.0155], [0.07, 0.0135], [0.092, 0.0105]]), rz = curve([[-0.02, 0.016], [0, 0.0205], [0.032, 0.036], [0.07, 0.039], [0.092, 0.035]]);
  m.grid(16, 14, (u, v, p) => { const a = u * 2 * PI, t = v * 14; let d = lerp(-0.018, 0.092, clamp((t - 1) / 11)), f = t < 1 ? 0 : t > 12 ? (t > 13 ? 0 : 0.7) : 1; if (t > 12) d += 0.004; p.set(X + spow(Math.sin(a), 0.8) * rx(d) * f * q * k, wy - d * q, (spow(Math.cos(a), 0.8) * rz(d) * f + 0.002) * q * (k * 0.5 + 0.5)); }, { ...o, bone: H, color: (p, u, v, c) => { c.copy(base).lerp(tip, sstep(0.65, 1, v) * 0.5); } });
  const finger = (x, y, z, dir, L, r, A, B, web) => { const L1 = L * 0.52, D = V(...dir).normalize(), n = 12, side = V().crossVectors(D, Math.abs(D.x) < 0.8 ? V(1, 0, 0) : V(0, 0, 1)).normalize(), up = V().crossVectors(side, D); m.grid(8, n, (u, v, p) => { const j = v * n, a = u * 2 * PI; let d, f = 1; if (j < 1) { d = -0.012 * q; f = 0.5; } else if (j <= 8) d = lerp(-0.006 * q, L - r, (j - 1) / 7); else { const b = (j - 8) / 4 * PI / 2; d = L - r + Math.sin(b) * r; f = Math.cos(b); } const rr = r * f * (1.03 - 0.12 * clamp(d / L) + 0.05 * gauss(d - L1, 0.008)); p.set(x, y, z).addScaledVector(D, d).addScaledVector(side, Math.cos(a) * rr).addScaledVector(up, Math.sin(a) * rr); },
    { ...o, bone: p => { const d = V(p.x - x, p.y - y, p.z - z).dot(D), t = sstep(L1 - r * 0.9, L1 + r * 0.9, d), h = sstep(r * 0.7, -r * 0.7, d) * web; return [A, (1 - t) * (1 - h), B, t, H, h]; }, color: (p, u, v, c) => { c.copy(base).lerp(tip, sstep(0.55, 1, v) * 0.8); } });
    if (!glove) { const N = V(...dir).normalize(), nail = V(x, y, z).addScaledVector(N, L - r * 0.75); nail.x += s * r * 0.8 * (A === bi('thA', s) ? 0.55 : 1); if (A === bi('thA', s)) nail.z += r * 0.0; m.ball(r * 0.72, nail, { ...o, bone: B, color: mixCol(color, '#ffd9cc', 0.55), rough: 0.3, seg: 6, rings: 4 }, 0.32, 1.05, 0.8); } };
  const I = [bi('idxA', s), bi('idxB', s)], G = [bi('finA', s), bi('finB', s)];
  [[0.027, 0.062, 0.0098, I, 0.078], [0.0085, 0.069, 0.0102, G, 0.081], [-0.0105, 0.064, 0.0098, G, 0.08], [-0.0275, 0.05, 0.0088, G, 0.075]].forEach(([z, L, r, B, y]) => finger(X, wy - y * q, z * q, [0, -1, z * 1.6], L * q, r * q * k, B[0], B[1], 1));
  finger(X - s * 0.004 * q, wy - 0.024 * q, 0.02 * q, [-s * 0.3, -0.7, 0.72], 0.063 * q, 0.0118 * q * k, bi('thA', s), bi('thB', s), 0.8);
}

/** Обувь: 'shoe' | 'boot' | 'sneaker' | 'pump' | 'slipper' */
export function shoe(m, M, s, kind, color, accent = '#e9dfca') {
  const x0 = s * M.legX, B = bi('foot', s), y0 = -M.thigh - M.shin - M.ankle, L = (M.f ? 0.232 : 0.268) * (0.6 + 0.4 * M.H / 1.72), z0 = -L * 0.29, sole = kind === 'pump' ? 0.012 : kind === 'sneaker' ? 0.026 : 0.02, W = curve([[0, 0.02], [0.05, 0.033], [0.3, 0.034], [0.68, 0.047], [0.9, 0.037], [1, 0.014]]), hgt = curve([[0, 0.05], [0.1, 0.075], [0.32, 0.082], [0.55, 0.058], [0.8, 0.042], [0.94, 0.032], [1, 0.015]]), k = kind === 'slipper' ? 1.18 : kind === 'boot' ? 1.12 : 1.04;
  const ring = (u, v, p, w, yb, h, e) => { const a = u * 2 * PI, sn = Math.sin(a), t = v; p.set(x0 + spow(Math.cos(a), 0.75) * w * k + s * 0.004 * Math.sin(t * PI), y0 + yb + (sn > 0 ? spow(sn, 0.8) * h : sn * e), z0 + t * L); };
  const lift = t => (kind === 'pump' ? 0.03 * sstep(0.6, 0.1, t) : 0.004);
  m.grid(16, 15, (u, v, p) => { const t = clamp((v * 15 - 1) / 13), f = v === 0 || v === 1 ? 0 : 1; ring(u, t, p, W(t) * f, sole + lift(t), hgt(t) * f * (kind === 'pump' ? (t > 0.72 ? 0.95 : 0.55) : 1), 0.004); }, { bone: B, color: (p, u, v, c) => { c.copy(col(color)); if (kind === 'sneaker' && v > 0.78) c.copy(col(accent)); }, rough: kind === 'sneaker' || kind === 'slipper' ? 0.85 : 0.32 });
  m.grid(18, 12, (u, v, p) => { const t = clamp((v * 12 - 1) / 10), f = v === 0 || v === 1 ? 0 : 1; ring(u, t, p, (W(t) + 0.0035) * f, sole * 0.5 + lift(t), sole * 0.55, sole * 0.5); }, { bone: B, color: kind === 'sneaker' ? accent : kind === 'slipper' ? accent : shade(color, 0.45), rough: 0.7 });
  if (kind === 'pump') m.add(new THREE.CylinderGeometry(0.02, 0.014, 0.034, 12), at4([x0, y0 + 0.017, z0 + 0.03]), { bone: B, color: shade(color, 0.6), rough: 0.4 });
  if (kind === 'boot') m.add(new THREE.CylinderGeometry(0.044, 0.046, 0.07, 18), at4([x0, y0 + 0.105, 0]), { bone: B, color, rough: 0.5 });
  if (kind === 'shoe' || kind === 'sneaker') for (let i = 0; i < 3; i++) { const t = 0.42 + i * 0.09; m.tube([[x0 - 0.018, y0 + sole + hgt(t) * 0.93, z0 + t * L], [x0, y0 + sole + hgt(t) + 0.004, z0 + t * L + 0.003], [x0 + 0.018, y0 + sole + hgt(t) * 0.93, z0 + t * L]], 0.0022, { bone: B, color: kind === 'sneaker' ? '#fff' : shade(color, 0.6), seg: 5, steps: 6 }); }
  if (kind === 'slipper') m.ball(0.024, [x0, y0 + 0.068, z0 + L * 0.72], { bone: B, color: accent, rough: 1 });
}
export function neck(m, M, look) {
  const T = M.T, r = M.neckR, y0 = 0.9 * T, y1 = T + M.N + 0.055, dk = shade(look.skin, 0.8); return m.grid(20, 10, (u, v, p) => { const a = u * 2 * PI, y = lerp(y0, y1, v); p.set(Math.sin(a) * r * (1 + 0.25 * sstep(0.35, 0, v)), y, Math.cos(a) * r * (1 + 0.1 * sstep(0.3, 0, v)) - 0.008 + (Math.cos(a) > 0.8 && !M.f ? 0.006 * gauss(v - 0.55, 0.14) : 0)); }, { skin: 1, rough: 0.6, bone: p => { const a = sstep(0.93 * T, T + 0.01, p.y), b = sstep(T + 0.01, T + M.N + 0.03, p.y); return [BI.chest, 1 - a, BI.neck, a * (1 - b), BI.head, a * b]; }, color: (p, u, v, c) => { c.copy(col(look.skin)).lerp(dk, sstep(0.3, 0.85, v)); } });
}
