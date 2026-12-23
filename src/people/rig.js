// Скелет, пропорции и обратная кинематика. Кости в покое не повёрнуты: руки и ноги висят вдоль −Y, лицо в +Z.
// Сторона s: +1 — левая рука человека (+X), −1 — правая (−X).
import * as THREE from 'three';
import { V, clamp, lerp } from './mesher.js';

const side = n => ['L', 'R'].map(x => n + x);
const TREE = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', dangle: 'head', sweat: 'head', pack: 'chest' };
const LIMB = { clav: 'chest', arm: 'clav', elb: 'arm', fore: 'arm', hand: 'fore', idxA: 'hand', idxB: 'idxA', finA: 'hand', finB: 'finA', thA: 'hand', thB: 'thA', thigh: 'hips', knee: 'thigh', shin: 'thigh', foot: 'shin', sock: 'head', eye: 'sock', lidU: 'sock', lidD: 'sock', brow: 'head' };
export const NAMES = Object.keys(TREE); for (const n in LIMB) NAMES.push(...side(n));
export const BI = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const bi = (n, s) => BI[n + (s > 0 ? 'L' : 'R')];

/** Все размеры человека в метрах относительно тазобедренной точки. */
export function metrics(look, face) {
  const H = look.height, b = look.build, f = look.sex === 'f', bar = look.outfit.type === 'bar', M = { H, f };
  M.T = 0.305 * H; M.N = 0.045; M.hk = 1.22; M.headTop = face.top * M.hk; M.hipY = H - M.T - M.N - M.headTop; M.ankle = 0.075;
  M.shoulder = (f ? 0.188 : 0.205) * (0.55 + 0.45 * H / 1.72) + b.shoulder; M.limb = b.limb;
  M.armR = 0.05 * b.limb; M.jx = M.shoulder - M.armR * 0.5; M.jy = 0.79 * M.T; if (bar) { M.jx = 0.232; M.jy = 0.70 * M.T; }
  M.up = 0.157 * H; M.fore = 0.142 * H; M.hand = (f ? 1.08 : 1.2) * (0.6 + 0.4 * H / 1.75);
  M.hip = (f ? 0.158 : 0.148) + b.hip + Math.max(0, b.belly) * 0.03; M.waist = (f ? 0.122 : 0.136) + b.shoulder * 0.4 + Math.max(0, b.belly) * 0.064 + Math.min(0, b.belly) * 0.02; M.chest = lerp(M.waist, M.shoulder, 0.62);
  M.belly = b.belly; M.bust = b.bust; M.thighR = 0.08 * lerp(1, b.limb, 0.8); M.legX = M.hip * 0.53; M.neckR = (f ? 0.044 : 0.053) * lerp(1, b.limb, 0.6);
  M.thigh = (M.hipY - M.ankle) * 0.5; M.shin = M.thigh; M.seat = 0.46 + M.thighR + 0.012; M.face = face;
  return M;
}

export function makeRig(M) {
  const abs = {}, F = M.face, set = (n, x, y, z) => (abs[n] = V(x, y, z));
  set('hips', 0, 0, 0); set('spine', 0, 0.2 * M.T, 0); set('chest', 0, 0.5 * M.T, -0.005); set('neck', 0, 0.97 * M.T, -0.012); set('pack', 0, 0.55 * M.T, -0.115); set('head', 0, M.T + M.N, 0);
  const h = abs.head, hd = (n, x, y, z) => set(n, x, h.y + y, h.z + z);
  hd('dangle', ...F.dangle); hd('sweat', F.eye.x * 1.45, F.eye.y + 0.07, F.eye.z + 0.0);
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', q = M.hand;
    set('clav' + S, s * 0.03, M.jy, 0); set('arm' + S, s * M.jx, M.jy, 0); set('elb' + S, s * M.jx, M.jy - M.up, 0); set('fore' + S, s * M.jx, M.jy - M.up, 0);
    const wy = M.jy - M.up - M.fore, X = s * M.jx; set('hand' + S, X, wy, 0);
    set('idxA' + S, X, wy - 0.078 * q, 0.026 * q); set('idxB' + S, X, wy - 0.111 * q, 0.026 * q); set('finA' + S, X, wy - 0.08 * q, -0.008 * q); set('finB' + S, X, wy - 0.115 * q, -0.008 * q);
    set('thA' + S, X - s * 0.004 * q, wy - 0.024 * q, 0.022 * q); set('thB' + S, X - s * 0.013 * q, wy - 0.047 * q, 0.045 * q);
    const lx = s * M.legX; set('thigh' + S, lx, 0, 0); set('knee' + S, lx, -M.thigh, 0); set('shin' + S, lx, -M.thigh, 0); set('foot' + S, lx, -M.thigh - M.shin, 0);
    hd('sock' + S, s * F.eye.x, F.eye.y, F.eye.z); hd('eye' + S, s * F.eye.x, F.eye.y, F.eye.z); hd('lidU' + S, s * F.eye.x, F.eye.y, F.eye.z); hd('lidD' + S, s * F.eye.x, F.eye.y, F.eye.z);
    hd('brow' + S, s * F.brow.x, F.brow.y, F.brow.z);
  }
  const bones = NAMES.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), B = Object.fromEntries(NAMES.map((n, i) => [n, bones[i]]));
  const parent = n => { if (n in TREE) return TREE[n]; const s = n.slice(-1), p = LIMB[n.slice(0, -1)]; return p in TREE ? p : p + s; };
  const inv = [];
  for (const n of NAMES) { const p = parent(n); if (p) B[p].add(B[n]); B[n].position.copy(abs[n]); if (p) B[n].position.sub(abs[p]); inv.push(new THREE.Matrix4().makeTranslation(-abs[n].x, -abs[n].y, -abs[n].z)); }
  B.head.scale.setScalar(M.hk); return { M, B, bones, abs, skeleton: new THREE.Skeleton(bones, inv), off: n => B[n].position.clone() };
}

// ---- Поза ----
const E = new THREE.Euler(0, 0, 0, 'YXZ');
export const quat = (rx, ry, rz, out = new THREE.Quaternion()) => out.setFromEuler(E.set(rx, ry, rz, 'YXZ'));
const X = V(), Y = V(), Z = V(), mt = new THREE.Matrix4();
const basis = (x, y, z, out) => out.setFromRotationMatrix(mt.makeBasis(x, y, z));
/** Ориентация кисти: куда смотрят пальцы и ладонь (в осях тела). */
export function handQ(s, fingers, palm, out = new THREE.Quaternion()) {
  Y.copy(fingers).normalize().negate(); X.copy(palm).multiplyScalar(-s); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); return basis(X, Y, Z, out);
}
const D = V(), PP = V(), EL = V(), W = V();
/** Двухзвенная ИК. sgn: локоть (−1) или колено (+1). Пишет абсолютные повороты и точку сустава. */
function solve(S, T, a, b, pole, sgn, qa, qb, end) {
  D.copy(T).sub(S); let d = D.length(); if (d < 1e-4) { D.set(0, -1, 0); d = 1e-4; } D.divideScalar(d); d = clamp(d, Math.abs(a - b) + 0.02, (a + b) * 0.9985); end.copy(S).addScaledVector(D, d);
  PP.copy(pole).addScaledVector(D, -pole.dot(D)); if (PP.lengthSq() < 1e-6) PP.set(0.01, 0, sgn).addScaledVector(D, -sgn * D.z); PP.normalize();
  const k = (a * a + d * d - b * b) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)); EL.copy(S).addScaledVector(D, k).addScaledVector(PP, h);
  Y.copy(S).sub(EL).normalize(); Z.copy(PP).multiplyScalar(sgn); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); basis(X, Y, Z, qa);
  W.copy(X); Y.copy(EL).sub(end).normalize(); X.copy(W); Z.crossVectors(X, Y).normalize(); basis(X, Y, Z, qb);
}
const arm0 = s => ({ s, p: V(), pole: V(0, 0, -1), q: new THREE.Quaternion(), curl: [0.3, 0.35, 0.2] });
export const newArm = arm0;
export function copyArm(a, b) { a.p.copy(b.p); a.pole.copy(b.pole); a.q.copy(b.q); for (let i = 0; i < 3; i++) a.curl[i] = b.curl[i]; return a; }
export function mixArm(a, b, k) { a.p.lerp(b.p, k); a.pole.lerp(b.pole, k); a.q.slerp(b.q, k); for (let i = 0; i < 3; i++) a.curl[i] = lerp(a.curl[i], b.curl[i], k); return a; }
export const newPose = () => ({ hips: V(), hipsR: V(), spine: V(), chest: V(), head: V(), clav: [0, 0], arms: [arm0(1), arm0(-1)], feet: [0, 1].map(() => ({ p: V(), pitch: 0, yaw: 0, pole: V(0, 0, 1) })) });

/** Применяет позу к костям. Сначала torso() — тогда известны плечи и голова, потом limbs(). */
export function makeSolver(rig) {
  const { B, M } = rig, Qh = new THREE.Quaternion(), Qs = new THREE.Quaternion(), Qc = new THREE.Quaternion(), Qn = new THREE.Quaternion(), Qk = new THREE.Quaternion(), qi = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), tw = new THREE.Quaternion();
  const pS = V(), pC = V(), pH = V(), pN = V(), sh = [V(), V()], cq = [new THREE.Quaternion(), new THREE.Quaternion()], end = V(), hipP = V(), off = {}; for (const n of ['spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'armL', 'armR', 'thighL', 'thighR']) off[n] = rig.off(n);
  const local = (bone, parentQ, absQ) => bone.quaternion.copy(qi.copy(parentQ).invert()).multiply(absQ);
  const api = { shoulders: sh, headPos: pH, headQ: Qk, chestPos: pC, chestQ: Qc, hipPos: hipP };
  api.torso = P => {
    B.hips.position.copy(P.hips); hipP.copy(P.hips); quat(P.hipsR.x, P.hipsR.y, P.hipsR.z, Qh); B.hips.quaternion.copy(Qh);
    quat(P.spine.x, P.spine.y, P.spine.z, B.spine.quaternion); Qs.copy(Qh).multiply(B.spine.quaternion); pS.copy(off.spine).applyQuaternion(Qh).add(P.hips);
    quat(P.chest.x, P.chest.y, P.chest.z, B.chest.quaternion); Qc.copy(Qs).multiply(B.chest.quaternion); pC.copy(off.chest).applyQuaternion(Qs).add(pS);
    // Голова держит собственный наклон, шея делит разницу
    const lean = P.hipsR.x + P.spine.x + P.chest.x; quat(P.head.x + lean * 0.3, P.head.y, P.head.z + (P.hipsR.z + P.spine.z + P.chest.z) * 0.4, Qk);
    Qn.copy(Qc).slerp(Qk, 0.5); local(B.neck, Qc, Qn); local(B.head, Qn, Qk); pN.copy(off.neck).applyQuaternion(Qc).add(pC); pH.copy(off.head).applyQuaternion(Qn).add(pN);
    [1, -1].forEach((s, i) => { const S = s > 0 ? 'L' : 'R'; quat(0, 0, s * P.clav[i], B['clav' + S].quaternion); cq[i].copy(Qc).multiply(B['clav' + S].quaternion); sh[i].copy(off['arm' + S]).applyQuaternion(cq[i]); PP.copy(off['clav' + S]).applyQuaternion(Qc); sh[i].add(PP).add(pC); });
  };
  api.limbs = P => {
    [1, -1].forEach((s, i) => {
      const S = s > 0 ? 'L' : 'R', a = P.arms[i]; solve(sh[i], a.p, M.up, M.fore, a.pole, -1, q1, q2, end);
      local(B['arm' + S], cq[i], q1); local(B['fore' + S], q1, q2); B['elb' + S].quaternion.identity().slerp(B['fore' + S].quaternion, 0.5);
      // Половину поворота кисти вокруг оси забирает предплечье — запястье не перекручивается
      q3.copy(q2).invert().multiply(a.q); const n = Math.hypot(q3.y, q3.w) || 1, sg = q3.w < 0 ? -1 : 1; tw.set(0, sg * q3.y / n, 0, sg * q3.w / n); qi.identity().slerp(tw, 0.55); tw.copy(qi);
      B['fore' + S].quaternion.multiply(tw); q2.multiply(tw); local(B['hand' + S], q2, a.q);
      const [ci, cf, ct] = a.curl; for (const [A2, c] of [['idx', ci], ['fin', cf]]) { quat(0, 0, -s * c * 1.45, B[A2 + 'A' + S].quaternion); quat(0, 0, -s * c * 1.6, B[A2 + 'B' + S].quaternion); }
      const up = Math.max(0, -ct), fo = Math.max(0, ct); quat(-0.95 * up + 0.25 * fo, -s * (fo * 1.0) + s * up * 0.3, 0, B['thA' + S].quaternion); quat(0, -s * fo * 0.8, 0, B['thB' + S].quaternion);
      const f = P.feet[i]; EL.copy(off['thigh' + S]).applyQuaternion(Qh).add(P.hips); pN.copy(EL); solve(pN, f.p, M.thigh, M.shin, f.pole, 1, q1, q2, end);
      local(B['thigh' + S], Qh, q1); local(B['shin' + S], q1, q2); B['knee' + S].quaternion.identity().slerp(B['shin' + S].quaternion, 0.5); quat(f.pitch, f.yaw, 0, q3); local(B['foot' + S], q2, q3);
    });
  };
  return api;
}
