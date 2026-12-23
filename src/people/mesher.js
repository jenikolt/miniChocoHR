// Сборщик одной большой геометрии: цвет, шероховатость, кости и морфы лежат в вершинах.
// Благодаря этому весь человек рисуется за 3–5 вызовов.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const gauss = (x, w) => Math.exp(-(x * x) / (w * w));
/** Плавная кривая по ключам [[x, y], ...] */
export function curve(keys) {
  const n = keys.length;
  return x => {
    if (x <= keys[0][0]) return keys[0][1]; if (x >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (x > keys[i + 1][0]) i++;
    return lerp(keys[i][1], keys[i + 1][1], sstep(keys[i][0], keys[i + 1][0], x));
  };
}
const colCache = new Map();
export function col(c) { if (c.isColor) return c; if (!colCache.has(c)) colCache.set(c, new THREE.Color(c)); return colCache.get(c); }
export const mixCol = (a, b, k) => col(a).clone().lerp(col(b), k);
export const shade = (c, k) => col(c).clone().multiplyScalar(k);

/** UV белого пятна атласа (поле лица закрашено белым по краям). */
export const WHITE = [0.5117, 0.0117];
const P = V(), A = V(), B = V(), N = V(), Q = V(), C = new THREE.Color(), nm = new THREE.Matrix3();

export class Mesher {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.aux = []; this.si = []; this.sw = []; this.idx = []; this.morphs = null; }
  get count() { return this.pos.length / 3; }
  vert(p, n, o, u, v) {
    this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z);
    if (o.uv) { const q = o.uv(u, v, p); this.uv.push(q[0], q[1]); } else this.uv.push(WHITE[0], WHITE[1]);
    if (typeof o.color === 'function') o.color(p, u, v, C, n); else C.copy(col(o.color ?? '#fff'));
    this.col.push(C.r, C.g, C.b);
    this.aux.push(typeof o.rough === 'function' ? o.rough(p, u, v) : o.rough ?? 0.8, o.metal ?? 0, o.skin ?? 0);
    const b = typeof o.bone === 'function' ? o.bone(p, u, v) : o.bone ?? 0;
    if (typeof b === 'number') { this.si.push(b, 0, 0, 0); this.sw.push(1, 0, 0, 0); } else {
      let s = 0; for (let i = 1; i < 8; i += 2) s += b[i] || 0;
      for (let i = 0; i < 8; i += 2) { this.si.push(b[i] || 0); this.sw.push((b[i + 1] || 0) / s); }
    }
    if (this.morphs) for (const m of this.morphs) { Q.set(0, 0, 0); if (o.morph !== false) m.fn(p, Q); m.data.push(Q.x, Q.y, Q.z); }
  }
  /** Сетка: fn(u, v, out). wrap — замкнута по u. Ориентация определяется сама: наружу от центра или вдоль o.out. */
  grid(nu, nv, fn, o = {}) {
    const w = nu + 1, h = nv + 1, ps = new Float32Array(w * h * 3), ns = new Float32Array(w * h * 3), wrap = o.wrap ?? true; let cx = 0, cy = 0, cz = 0;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 3) {
      fn(wrap && i === nu ? 0 : i / nu, j / nv, P); if (o.m) P.applyMatrix4(o.m);
      ps[k] = P.x; ps[k + 1] = P.y; ps[k + 2] = P.z; cx += P.x; cy += P.y; cz += P.z;
    }
    const cnt = w * h; cx /= cnt; cy /= cnt; cz /= cnt;
    const tri = (a, b, c) => {
      a *= 3; b *= 3; c *= 3; const ux = ps[b] - ps[a], uy = ps[b + 1] - ps[a + 1], uz = ps[b + 2] - ps[a + 2], vx = ps[c] - ps[a], vy = ps[c + 1] - ps[a + 1], vz = ps[c + 2] - ps[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { ns[q] += x; ns[q + 1] += y; ns[q + 2] += z; }
    };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; tri(a, a + 1, a + w); tri(a + 1, a + w + 1, a + w); }
    const weld = list => { let x = 0, y = 0, z = 0; for (const q of list) { x += ns[q * 3]; y += ns[q * 3 + 1]; z += ns[q * 3 + 2]; } for (const q of list) { ns[q * 3] = x; ns[q * 3 + 1] = y; ns[q * 3 + 2] = z; } };
    if (wrap) for (let j = 0; j < h; j++) weld([j * w, j * w + nu]);
    for (const j of [0, nv]) { const a = j * w * 3, b = a + (nu >> 1) * 3; if (Math.abs(ps[a] - ps[b]) + Math.abs(ps[a + 1] - ps[b + 1]) + Math.abs(ps[a + 2] - ps[b + 2]) < 1e-5) weld(Array.from({ length: w }, (_, i) => j * w + i)); }
    let sum = 0; for (let k = 0; k < cnt * 3; k += 3) sum += o.out ? ns[k] * o.out.x + ns[k + 1] * o.out.y + ns[k + 2] * o.out.z : ns[k] * (ps[k] - cx) + ns[k + 1] * (ps[k + 1] - cy) + ns[k + 2] * (ps[k + 2] - cz);
    const sg = (sum < 0 ? -1 : 1) * (o.flip ? -1 : 1), base = this.count;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 3) { P.fromArray(ps, k); N.fromArray(ns, k).multiplyScalar(sg).normalize(); if (N.lengthSq() < 0.5) N.set(0, sg, 0); this.vert(P.clone(), N, o, i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; if (sg > 0) this.idx.push(a, b, c, b, d, c); else this.idx.push(a, c, b, b, c, d); }
    return this;
  }
  /** Готовая геометрия three.js с матрицей */
  add(geo, m, o = {}) {
    const p = geo.attributes.position, n = geo.attributes.normal, base = this.count; if (m) nm.getNormalMatrix(m); const neg = m && m.determinant() < 0;
    for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(n, i); const u = geo.attributes.uv?.getX(i) ?? 0, v = geo.attributes.uv?.getY(i) ?? 0; if (m) { A.applyMatrix4(m); B.applyMatrix3(nm).normalize(); } this.vert(A.clone(), B, o, u, v); }
    const ix = geo.index ? geo.index.array : Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i += 3) this.idx.push(base + ix[i], base + ix[i + (neg ? 2 : 1)], base + ix[i + (neg ? 1 : 2)]);
    geo.dispose(); return this;
  }
  ball(r, at, o = {}, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 14, o.rings ?? 10), at4(at, o.rot, [sx, sy, sz]), o); }
  /** Труба по точкам с радиусом r(t) и сплющиванием flat; концы скруглены. */
  tube(pts, r, o = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : V(...p))), !!o.closed), steps = o.steps ?? pts.length * 5, seg = o.seg ?? 8, fr = c.computeFrenetFrames(steps, !!o.closed);
    const up = o.up, rf = typeof r === 'function' ? r : () => r, flat = o.flat ?? 1; const X = V(), Y = V(), T = V();
    const cap = o.closed ? 0 : 3, nv = steps + cap * 2;
    return this.grid(seg, nv, (u, v, out) => {
      const j = Math.round(v * nv); let i = clamp(j - cap, 0, steps), k = 1, push = 0;
      if (j < cap) { const a = (j / cap) * Math.PI / 2; k = Math.sin(a); push = -Math.cos(a); } else if (j > steps + cap) { const a = ((nv - j) / cap) * Math.PI / 2; k = Math.sin(a); push = Math.cos(a); }
      const t = i / steps; c.getPointAt(t, out); T.copy(fr.tangents[i]);
      if (up) { X.crossVectors(T, up).normalize(); Y.crossVectors(X, T).normalize(); } else { X.copy(fr.normals[i]); Y.copy(fr.binormals[i]); }
      const R = rf(t), a = u * Math.PI * 2; out.addScaledVector(T, push * R * Math.min(1, flat * 1.2)).addScaledVector(X, Math.cos(a) * R * k).addScaledVector(Y, Math.sin(a) * R * k * flat);
    }, { ...o, uv: o.uv ?? null });
  }
  build(skinned = true) {
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('uv', this.uv, 2); f('color', this.col, 3); f('aux', this.aux, 3);
    if (skinned) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4)); f('skinWeight', this.sw, 4); }
    if (this.morphs) { g.morphAttributes.position = this.morphs.map(m => new THREE.BufferAttribute(new Float32Array(m.data), 3)); g.morphTargetsRelative = true; }
    g.setIndex(this.count > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1)); return g;
  }
}
const eu = new THREE.Euler(), qt = new THREE.Quaternion();
/** Матрица из положения, поворота [x,y,z] и масштаба */
export const at4 = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(p.isVector3 ? p : V(...p), qt.setFromEuler(eu.set(...(r ?? [0, 0, 0]))), typeof s === 'number' ? V(s, s, s) : V(...s));

/** Один шейдер на всех: шероховатость, металл и «кожа» берутся из вершин. */
export function personMat(map) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide }); m.name = 'person';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aux; varying vec3 vAux;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux = aux;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAux;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vAux.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vAux.y;')
      // Тёплое просвечивание кожи по краям и ворс ткани
      .replace('#include <emissivemap_fragment>', 'float fr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.5);\ntotalEmissiveRadiance += diffuseColor.rgb * (vAux.z * (vec3(0.10, 0.035, 0.02) + fr * vec3(0.22, 0.08, 0.05)) + (1.0 - vAux.z) * (1.0 - vAux.y) * vAux.x * fr * 0.10);');
  };
  m.customProgramCacheKey = () => 'tvips-person'; return m;
}
