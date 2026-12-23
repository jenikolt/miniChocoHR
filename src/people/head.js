// Голова: гладкое слияние эллипсоидов (череп, щёки, подбородок, нос) + глаза, веки, брови, уши.
// Система координат — кость head (основание черепа), лицо в +Z.
import * as THREE from 'three';
import { V, at4, clamp, col, gauss, lerp, mixCol, shade, sstep } from './mesher.js';
import { BI, bi } from './rig.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// Нос: [вынос кончика, опускание, r кончика, r крыльев, разнос крыльев, r переносицы, горбинка]
const NOSE = { button: [0.019, -0.03, 0.0135, 0.0065, 0.009, 0.007, 0], long: [0.034, -0.038, 0.0115, 0.0075, 0.0095, 0.0092, 0.002], potato: [0.024, -0.034, 0.0185, 0.0095, 0.014, 0.0095, 0], hook: [0.029, -0.042, 0.0108, 0.0078, 0.0095, 0.0095, 0.008], snub: [0.023, -0.022, 0.0118, 0.007, 0.0095, 0.0075, -0.003], wide: [0.019, -0.033, 0.0145, 0.0115, 0.0155, 0.0095, 0], small: [0.015, -0.028, 0.0102, 0.0058, 0.008, 0.0062, 0] };
const NU = 82, NV = 54, PI = Math.PI;
// Сгущение сетки к лицу
const thU = u => { const t = 2 * u - 1; return PI * (0.4 * t + 0.6 * t * t * t); }, phV = v => PI * (v + 0.5 * Math.sin(2 * PI * v) / (2 * PI));
const lut = (f, lo, hi) => { const n = 512, a = new Float32Array(n + 1); let j = 0; for (let i = 0; i <= n; i++) { const y = lo + (hi - lo) * i / n; while (j < 4095 && f((j + 1) / 4096) < y) j++; a[i] = j / 4096; } a[n] = 1; return y => { const t = clamp((y - lo) / (hi - lo)) * n, i = Math.min(n - 1, t | 0); return lerp(a[i], a[i + 1], t - i); }; };
const uTh = lut(thU, -PI, PI), vPh = lut(phV, 0, PI);

export function makeFace(look) {
  const f = look.face, C = V(0, 0.118 * f.h, 0.012), w = f.w, h = f.h, fem = look.sex === 'f', jw = f.jaw, prims = [], add = (x, y, z, rx, ry, rz, k = 0.035) => prims.push([x, C.y + y * h, C.z + z, rx, ry * h, rz, k]);
  add(0, 0.034, -0.014, 0.108 * w, 0.112, 0.12); add(0, -0.045, 0.016, 0.083 * w * lerp(1, jw, 0.5), 0.092, 0.086, 0.05);
  for (const s of [1, -1]) { add(s * 0.05 * w, -0.032, 0.056, 0.037 * lerp(1, f.cheek, 0.35), 0.034, 0.036 * lerp(1, f.cheek, 0.35), 0.04); if (jw > 0.92) add(s * 0.05 * w * jw, -0.08, 0.014, 0.026, 0.026, 0.034, 0.05); }
  add(0, -0.112, 0.058, 0.026 + 0.012 * f.chin * (fem ? 0.6 : 1), 0.02 + 0.005 * f.chin, 0.022 + 0.008 * f.chin, 0.045); add(0, -0.07, 0.072, 0.034, 0.024, 0.026, 0.035);
  if (look.build.belly > 0.6) add(0, -0.115, 0.02, 0.06, 0.03, 0.05, 0.05); // второй подбородок
  if (!fem) for (const s of [1, -1]) add(s * 0.032, 0.036, 0.083, 0.026, 0.009, 0.014, 0.02);
  const nBase = prims.length, r = 0.0285 * f.eye, eye = { x: 0.0435 * w * f.gap, y: C.y + 0.002 * h, z: 0, r };
  const sdBase = (x, y, z, n) => { let d = 1; for (let i = 0; i < n; i++) { const p = prims[i], a = (x - p[0]) / p[3], b = (y - p[1]) / p[4], c = (z - p[2]) / p[5], k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt((a / p[3]) ** 2 + (b / p[4]) ** 2 + (c / p[5]) ** 2) || 1; d = i ? smin(d, k0 * (k0 - 1) / k1, p[6]) : k0 * (k0 - 1) / k1; } return d; };
  const march = (fn, x, y) => { let z = 0.24; for (let i = 0; i < 40; i++) { const d = fn(x, y, z); z -= d * 0.9; if (d < 1e-4 || z < -0.1) break; } return z; };
  eye.z = march((x, y, z) => sdBase(x, y, z, nBase), eye.x, eye.y) - r * 0.6;
  const [nl, nd, nt, nw, nx, nb, hump] = NOSE[f.nose] ?? NOSE.button, ns = f.noseSize, fz = march((x, y, z) => sdBase(x, y, z, nBase), 0, C.y - 0.02 * h), ny = C.y + 0.006 * h, nose = { y: ny + nd * ns, z: fz + nl * ns - nt * 0.6 };
  const nadd = (x, y, z, q, k) => prims.push([x, y, z, q, q, q, k]);
  for (let i = 0; i < 4; i++) { const t = i / 4; nadd(0, lerp(ny + 0.01, nose.y, t), lerp(fz - nb * 0.75, nose.z, t * t * 0.5 + t * 0.5) + hump * Math.sin(t * PI), nb * ns * (0.9 + t * 0.15), 0.012); }
  nadd(0, nose.y, nose.z, nt * ns, 0.01); for (const s of [1, -1]) nadd(s * nx * ns, nose.y - 0.001, lerp(fz, nose.z, 0.42), nw * ns, 0.008);
  const nAll = prims.length;
  const sdf = (x, y, z) => { let d = sdBase(x, y, z, nAll); const e = Math.sqrt((Math.abs(x) - eye.x) ** 2 + ((y - eye.y) * 1.2) ** 2 + (z - eye.z) ** 2) - r * 0.95; return -smin(-d, e, 0.012); };
  const frontZ = (x, y) => march(sdf, x, y);
  // Таблица радиусов по направлениям: по ней строятся кожа, волосы, борода и шапки
  const O = V(0, C.y - 0.03, 0.0), R = new Float32Array((NU + 1) * (NV + 1));
  for (let j = 0, k = 0; j <= NV; j++) { const ph = phV(j / NV), sp = Math.sin(ph), cp = Math.cos(ph); let q = 0.17; for (let i = 0; i <= NU; i++, k++) { const t = thU(i / NU), dx = sp * Math.sin(t), dz = sp * Math.cos(t); let rr = Math.min(0.24, q + 0.05); for (let n = 0; n < 26; n++) { const d = sdf(dx * rr, O.y + cp * rr, dz * rr); rr -= d * 0.92; if (Math.abs(d) < 2e-4) break; } R[k] = q = rr; } }
  // Лёгкое сглаживание таблицы: убирает заломы под кончиком носа
  { const w = NU + 1, S = R.slice(); for (let j = 1; j < NV; j++) for (let i = 0; i <= NU; i++) { const l = j * w + (i ? i - 1 : NU - 1), r = j * w + (i < NU ? i + 1 : 1), k = j * w + i; R[k] = S[k] * 0.5 + (S[l] + S[r]) * 0.125 + (S[k - w] + S[k + w]) * 0.125; } }
  const rAt = (t, ph) => { t = t > PI ? t - 2 * PI : t < -PI ? t + 2 * PI : t; const u = uTh(t) * NU, v = vPh(ph) * NV, i = Math.min(NU - 1, u | 0), j = Math.min(NV - 1, v | 0), a = u - i, b = v - j, k = j * (NU + 1) + i; return lerp(lerp(R[k], R[k + 1], a), lerp(R[k + NU + 1], R[k + NU + 2], a), b); };
  const at = (t, ph, extra = 0, out = V()) => { const q = rAt(t, ph) + extra, s = Math.sin(ph); return out.set(s * Math.sin(t) * q, O.y + Math.cos(ph) * q, s * Math.cos(t) * q); };
  const mouth = { y: Math.min(C.y - 0.066 * h, nose.y - nt * ns - 0.021), w: 0.0295 * lerp(1, w, 0.5) }; mouth.z = frontZ(0, mouth.y);
  const by = eye.y + r * 1.62, bx = eye.x * 1.02;
  const F = { C, O, R, rAt, at, sdf, frontZ, eye, nose, mouth, top: 0, brow: { x: bx, y: by, z: frontZ(bx, by) }, dangle: [0, C.y + 0.06, -0.125], chinY: C.y - 0.135 * h };
  F.top = O.y + rAt(0, 0.001);
  F.earP = at(PI / 2, Math.acos(clamp((eye.y - 0.012 - O.y) / 0.1, -1, 1))); F.JAW = 0.026;
  F.jaw = (p, o) => { const k = sstep(0.006, -0.018, p.y - mouth.y) * sstep(-0.05, 0.05, p.z) * (1 - sstep(0.02, 0.07, -0.1 + mouth.y - p.y)); o.y -= F.JAW * k; o.z -= F.JAW * 0.22 * k; };
  F.smile = (p, o) => { const s = p.x > 0 ? 1 : -1, g = gauss(Math.hypot(p.x - s * 0.053 * w, p.y - (C.y - 0.036), (p.z - 0.085) * 0.6), 0.026) * sstep(0.0, 0.05, p.z); o.x += s * 0.003 * g; o.y += 0.009 * g; o.z += 0.006 * g; };
  return F;
}

/** UV лица: цилиндрическая развёртка в правом нижнем углу атласа. */
const uvFace = F => (u, v, p) => { const t = Math.atan2(p.x, p.z), x = clamp(t / 3.6 + 0.5, 0, 1), y = clamp((p.y - (F.C.y - 0.17)) / 0.31, 0.03, 0.97); return [(512 + 10 + x * 492) / 1024, y * 0.25]; };
export function facePx(F, x, y) { const z = F.frontZ(x, y), t = Math.atan2(x, z); return [512 + 10 + clamp(t / 3.6 + 0.5) * 492, 1024 - clamp((y - (F.C.y - 0.17)) / 0.31) * 256]; }

export function buildHead(M, F, look) {
  const f = look.face, skin = col(look.skin), pink = mixCol(look.skin, '#d8503c', 0.22), H = BI.head, C = F.C, uv = uvFace(F), base = M.count;
  const near = (p, k) => { const d = Math.hypot(Math.abs(p.x) - F.eye.x, p.y - F.eye.y) / F.eye.r; return p.z > 0 ? sstep(1.55, 1.3, d) * k : 0; }, skinO = { bone: H, skin: 1, rough: 0.56, uv, color: (p, u, v, c, n) => { c.copy(skin); const k = sstep(-0.3, -0.95, n.y) * 0.28 + gauss(Math.hypot(Math.abs(p.x) - F.eye.x, p.y - F.eye.y), F.eye.r * 1.05) * 0.05; c.lerp(pink, 0.12).multiplyScalar(1 - k); } };
  M.grid(NU, NV, (u, v, p) => { F.at(thU(u), phV(v), 0, p); p.z -= near(p, 0.0035); }, skinO);
  // Кольца вокруг глаз: сетка соосна веку, поэтому линия прилегания гладкая
  for (const s of [1, -1]) M.grid(30, 9, (u, v, p) => { const a = u * 2 * PI, q = F.eye.r * lerp(0.86, 1.72, v), x = F.eye.x + Math.cos(a) * q, y = F.eye.y + Math.sin(a) * q; p.set(s * x, y, F.frontZ(x, y) + lerp(0.0006, -0.0012, sstep(0.75, 1, v))); }, { ...skinO, out: V(0, 0, 1) });
  // Нормали кончика носа из SDF: на редкой сетке иначе видны грани
  const e = 0.0025; for (let i = base; i < M.count; i++) { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; if (z < 0.07) continue; const nx = F.sdf(x + e, y, z) - F.sdf(x - e, y, z), ny = F.sdf(x, y + e, z) - F.sdf(x, y - e, z), nz = F.sdf(x, y, z + e) - F.sdf(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1; M.nor[i * 3] = nx / l; M.nor[i * 3 + 1] = ny / l; M.nor[i * 3 + 2] = nz / l; }
  // Ноздри
  for (const s of [1, -1]) { const x = s * 0.0062 * f.noseSize, y = F.nose.y - 0.0085 * f.noseSize; M.ball(0.003 * f.noseSize, [x, y + 0.0016, lerp(F.nose.z, F.frontZ(0, F.mouth.y), 0.25) + 0.001], { bone: H, color: shade(look.skin, 0.3), rough: 1, seg: 8, rings: 6, rot: [0.3, 0, 0] }, 1, 0.55, 1.5); }
  // Уши: эллипсоид с чашей и мочкой
  for (const s of [1, -1]) {
    const E = F.earP, k = f.ears; M.grid(16, 12, (u, v, p) => { const a = u * 2 * PI, b = v * PI, sx = Math.sin(b), cz = sx * Math.cos(a), cy = Math.cos(b), out = sx * Math.sin(a); const lobe = cy < 0 ? 0.72 : 1; let x = out * 0.0105; if (out > 0) { const q = Math.hypot(cz * 1.15 - 0.12, cy * 0.95); x -= gauss(q, 0.52) * 0.0125; } p.set(s * (E.x + 0.007 + x * k + (cz < 0 ? -cz * 0.009 * k : 0)), E.y + cy * 0.034 * k, E.z - 0.012 + cz * 0.0215 * k * lobe); },
      { bone: H, skin: 1, rough: 0.6, morph: false, color: (p, u, v, c) => { c.copy(skin).lerp(pink, 0.45); const q = Math.hypot((p.z - E.z + 0.012) / 0.02, (p.y - E.y) / 0.032); c.multiplyScalar(lerp(0.62, 1, sstep(0.1, 0.8, q))); } });
  }
  eyes(M, F, look); if (f.old > 0.25) { /* морщинки рисует paintFace */ }
}

function eyes(M, F, look) {
  const f = look.face, r = F.eye.r, irisA = 0.6, pupA = 0.29, ang = [0, 0.15, pupA, pupA + 0.02, 0.4, 0.5, irisA - 0.05, irisA, irisA + 0.03, 0.8, 1.05, 1.4, 1.9], iris = col(f.eyeColor), dark = shade(f.eyeColor, 0.32), light = mixCol(f.eyeColor, '#ffe9b8', 0.35);
  const skin = col(look.skin), lid = mixCol(f.shadow ? mixCol(look.skin, f.shadow, 0.55) : look.skin, '#b5503c', f.shadow ? 0 : 0.13), lash = look.sex === 'f' ? '#1d1210' : mixCol(look.skin, '#2a1712', 0.62);
  for (const s of [1, -1]) {
    const E = F.eye, c0 = V(s * E.x, E.y, E.z), eyeB = bi('eye', s), U = bi('lidU', s), D = bi('lidD', s), sk = bi('sock', s), opt = { morph: false };
    M.grid(24, ang.length - 1, (u, v, p) => { const a = ang[Math.round(v * (ang.length - 1))], t = u * 2 * PI, q = r * (1 + 0.035 * gauss(a, 0.5)); p.set(Math.sin(a) * Math.sin(t) * q, Math.sin(a) * Math.cos(t) * q, Math.cos(a) * q).add(c0); }, { ...opt, bone: eyeB, rough: 0.09, color: (p, u, v, c) => {
      const j = Math.round(v * (ang.length - 1)); if (j < 3) c.set('#0b0605'); else if (j < 8) { c.copy(light).lerp(iris, sstep(3, 5, j)).lerp(dark, j >= 7 ? 0.9 : j === 6 ? 0.35 : 0); c.multiplyScalar(1 + 0.28 * Math.sin(u * 2 * PI * 7 + s) * Math.cos(u * 2 * PI * 5)); } else c.set('#f6efe4').lerp(col('#e2b9a8'), sstep(9, 12, j) * 0.5); } });
    // Блики не вращаются вместе с глазом
    const spark = (dx, dy, q) => { const d = V(dx, dy, 1).normalize(); M.add(new THREE.SphereGeometry(q, 10, 6), at4(c0.clone().addScaledVector(d, r * 1.03), [-Math.asin(d.y), Math.atan2(d.x, d.z), 0], [1, 1, 0.25]), { ...opt, bone: sk, color: new THREE.Color(3.2, 3.1, 2.9), rough: 0.6 }); };
    spark(-0.24, 0.27, r * 0.135); spark(0.2, -0.2, r * 0.06);
    const shell = (up, bone) => M.grid(18, 13, (u, v, p) => { const t = u * 2 * PI, j = v * 13, b = j < 9 ? (j / 9) * PI / 2 : PI / 2, thick = [0, 0.012, 0.02, 0.0, -0.05][Math.max(0, j - 9) | 0], q = r * (1.075 + (j < 9 ? 0.012 * sstep(6, 9, j) - 0.05 * sstep(6, 2, j) : j === 13 ? -0.06 : thick - 0.02 * (j - 9) / 3)), dy = j <= 9 ? 0 : -0.03 * r * Math.min(1, (j - 9) / 2) * 1.2; p.set(Math.sin(b) * Math.sin(t) * q, up * (Math.cos(b) * q + dy), Math.sin(b) * Math.cos(t) * q).add(c0); },
      { ...opt, bone, skin: 1, rough: 0.55, color: (p, u, v, c) => { c.copy(skin).lerp(lid, sstep(0.25, 0.6, v) * (up > 0 ? 1 : 0.3)); if (v > 0.8) c.multiplyScalar(0.72); } });
    shell(1, U); shell(-1, D);
    const rim = (bone, up, q, a0, a1) => { const pts = []; for (let i = 0; i <= 12; i++) { const a = lerp(a0, a1, i / 12); pts.push(V(Math.sin(a) * r * 1.09, up * -0.022 * r, Math.cos(a) * r * 1.09).add(c0)); } M.tube(pts, t => q * (0.35 + 0.65 * Math.sin(PI * clamp(t * 0.9 + 0.05))), { ...opt, bone, color: lash, rough: 0.7, seg: 5, steps: 14 }); };
    rim(U, 1, look.sex === 'f' ? 0.0021 : 0.0013, -1.35, 1.35); if (look.sex === 'f') rim(D, -1, 0.0007, -1.1, 1.1);
    if (look.sex === 'f') for (let i = 0; i < 5; i++) { const a = s * (0.55 + i * 0.19), b = V(Math.sin(a), 0, Math.cos(a)), p0 = b.clone().multiplyScalar(r * 1.08).add(c0), L = r * (0.2 + 0.07 * i); M.tube([p0, p0.clone().addScaledVector(b, L * 0.6).add(V(0, L * 0.12, 0)), p0.clone().addScaledVector(b, L * 0.95).add(V(s * L * 0.15, L * 0.6, 0))], t => 0.00115 * (1 - t * 0.8), { ...opt, bone: U, color: lash, rough: 0.7, seg: 4, steps: 5 }); }
    // Брови лежат на поверхности лба
    const bc = look.archetype === 'mascot' ? '#3a2417' : mixCol(look.hair.color, '#2a1a12', look.face.old > 0.6 ? 0.12 : 0.35), th = 0.0036 * f.brow, pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6, x = F.brow.x + (t - 0.45) * 0.047, y = F.brow.y + (Math.sin(t * PI * 0.85) * 0.006 - 0.003) * (0.6 + f.browArch * 0.5) - t * 0.0015; pts.push(V(s * x, y, F.frontZ(x, y) + 0.0012)); }
    M.tube(pts, t => th * (0.75 + 0.45 * Math.sin(PI * Math.min(1, t * 1.15 + 0.12))) * (1 - 0.65 * sstep(0.6, 1, t)), { ...opt, bone: bi('brow', s), color: bc, rough: 0.95, seg: 7, steps: 18, flat: 0.75, up: V(0, 0, 1) });
  }
  // Капля пота: по умолчанию кость сжата
  const w = V(F.eye.x * 1.45, F.eye.y + 0.07, F.eye.z); M.grid(10, 8, (u, v, p) => { const b = v * PI, q = Math.sin(b) * 0.0062 * (v < 0.5 ? Math.sin(b) ** 0.8 : 1); p.set(Math.sin(u * 2 * PI) * q, Math.cos(b) * (v < 0.5 ? 0.013 : 0.0062), Math.cos(u * 2 * PI) * q + 0.026).add(w); }, { morph: false, bone: BI.sweat, color: '#bfe6f2', rough: 0.05 });
}

/** Роспись лица: румянец, тени, веснушки, морщинки, щетина. Цвет умножается на тон кожи. */
export function paintFace(g, F, look, rnd) {
  const f = look.face, E = F.eye, px = (x, y) => facePx(F, x, y), blob = (x, y, rx, ry, c, a) => { const [X, Y] = px(x, y); g.save(); g.translate(X, Y); g.scale(rx * 1150, ry * 826); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c + a + ')'); q.addColorStop(0.5, c + a * 0.55 + ')'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  g.save(); g.beginPath(); g.rect(512, 768, 512, 256); g.clip(); g.fillStyle = '#fff'; g.fillRect(512, 768, 512, 256);
  if (f.stubble > 0.05) { const q = `rgba(${look.dark ? '60,45,45' : '78,78,92'},`; for (let i = -4; i <= 4; i++) blob(i * 0.017, F.C.y - 0.1 + Math.abs(i) * 0.006, 0.04, 0.045, q, f.stubble * 0.19); blob(0, F.mouth.y + 0.017, 0.04, 0.017, q, f.stubble * 0.3); }
  for (const s of [1, -1]) { blob(s * E.x * 1.32, F.C.y - 0.04, 0.03, 0.025, 'rgba(226,72,56,', 0.3 * f.blush + (f.sleepy ? 0 : 0.03)); blob(s * E.x * 0.92, E.y - E.r * 1.25, 0.028, 0.012, 'rgba(120,70,95,', 0.14 + f.old * 0.16 + f.sleepy * 0.42); blob(s * E.x, E.y + E.r * 1.0, 0.03, 0.012, 'rgba(130,60,40,', 0.07); }
  blob(0, F.nose.y, 0.02, 0.018, 'rgba(224,70,50,', 0.17 + (look.beard === 'walrus' ? 0.12 : 0)); blob(0, F.mouth.y - 0.017, 0.018, 0.007, 'rgba(120,50,35,', 0.3); blob(0, F.nose.y - 0.019, 0.018, 0.008, 'rgba(120,50,35,', 0.28);
  const line = (pts, w, a) => { g.strokeStyle = `rgba(110,50,34,${a})`; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((q, i) => { const [X, Y] = px(...q); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); };
  const soft = (pts, a) => { line(pts, 7, a * 0.09); line(pts, 4.4, a * 0.13); line(pts, 2.2, a * 0.2); };
  if (f.old > 0.15) {
    const a = Math.min(0.75, f.old * 0.85); for (let i = 0; i < (f.old > 0.5 ? 3 : 2); i++) { const y = F.brow.y + 0.022 + i * 0.012, w = 0.04 - i * 0.006; soft(Array.from({ length: 9 }, (_, k) => [lerp(-w, w, k / 8), y + Math.sin(k * 1.3 + i) * 0.0012 + 0.002 * Math.cos((k / 8 - 0.5) * 3)]), a * 0.75); }
    for (const s of [1, -1]) { soft(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [s * lerp(0.021, 0.041, Math.sin(t * PI * 0.55)), lerp(F.nose.y + 0.002, F.mouth.y - 0.006, t)]; }), a * 1.25); for (let i = -1; i <= 1; i++) soft([[s * (E.x + E.r * 1.15), E.y + i * 0.005], [s * (E.x + E.r * 1.5), E.y + i * 0.012]], a * 0.8); }
  }
  if (f.freckles) for (let i = 0; i < 34; i++) { const x = (rnd() < 0.5 ? -1 : 1) * (0.008 + rnd() * 0.055), y = F.C.y - 0.036 + (rnd() - 0.5) * 0.032, [X, Y] = px(x, y); g.fillStyle = `rgba(150,78,38,${0.2 + rnd() * 0.25})`; g.beginPath(); g.ellipse(X, Y, 1 + rnd() * 0.9, 0.8 + rnd() * 0.5, 0, 0, 7); g.fill(); }
  if (f.mole) { const [X, Y] = px(0.036, F.mouth.y + 0.012); g.fillStyle = 'rgba(60,28,20,.85)'; g.beginPath(); g.arc(X, Y, 1.9, 0, 7); g.fill(); }
  g.restore();
}
