// Поведение человека: поза, походка, посадка, взгляд, мимика, речь. Всё считается в update(dt), без выделений памяти.
import * as THREE from 'three';
import { damp } from '../core/tween.js';
import { BI, copyArm, handQ, makeSolver, mixArm, newArm, newPose } from './rig.js';
import { V, clamp, gauss, lerp, sstep } from './mesher.js';
import { DEFS, envelope } from './gestures.js';
import { VISEMES } from './mouth.js';

const PI = Math.PI, S = Math.sin, wrapA = a => a - 2 * PI * Math.round(a / (2 * PI));
//                 улыбка перекос  бровиY  наклон  асимм верх.веко нижн.веко голова    корпус плечи раскр. округл. пот
const MOOD = { neutral: [0.32, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], happy: [0.8, 0, 0.004, 0.05, 0, -0.03, -0.17, -0.05, -0.03, 0.02, 0.1, 0, 0], nervous: [-0.12, 0.12, 0.004, 0.3, 0, 0.1, 0.03, 0.04, 0.07, 0.1, 0.03, 0, 1], proud: [0.42, 0.1, 0.004, -0.06, 0, -0.2, -0.05, -0.15, -0.12, 0.0, 0, 0, 0], angry: [-0.62, 0, -0.0055, -0.42, 0, -0.14, -0.14, 0.12, 0.06, 0.05, 0.02, 0, 0], sad: [-0.72, 0, 0.003, 0.46, 0, -0.2, 0, 0.17, 0.15, -0.05, 0, 0, 0], sly: [0.4, 0.42, 0.001, -0.14, 0.9, -0.27, -0.16, 0.05, 0.03, 0.02, 0, 0, 0], shocked: [-0.18, 0, 0.011, 0.12, 0, 0.3, 0.14, -0.08, -0.07, 0.08, 0.62, 0.75, 0] };
export const MOODS = Object.keys(MOOD);
// Походка: скорость, шаг, подскок, мах рук, раскачка, наклон, подъём стопы, присед
const GAIT = { normal: [1.02, 1, 1, 1, 1, 0.03, 1, 0], bouncy: [1.15, 1.02, 2.4, 1.35, 1, 0.02, 1.25, 0], heavy: [0.9, 0.95, 1.3, 0.85, 2.2, 0.03, 0.8, 0.012], hurried: [1.3, 0.86, 1, 0.7, 0.8, 0.13, 0.9, 0.01], dreamy: [0.82, 0.95, 1.5, 0.8, 1.8, -0.03, 1.2, 0], stiff: [0.95, 0.92, 0.5, 0.45, 0.4, -0.03, 0.9, 0], shuffle: [0.6, 0.58, 0.4, 0.4, 1.7, 0.16, 0.3, 0.02], sneaky: [0.72, 1, 0.8, 0.5, 0.8, 0.24, 2.5, 0.075], waddle: [0.85, 0.72, 1.2, 0.6, 5, 0, 0.9, 0], theatric: [0.92, 1.12, 1.2, 1.3, 1.5, -0.06, 1.5, 0] };

export function makeAnimator({ ctx, group, rig, mouth, headMesh, look, rnd, setProp, F }) {
  const { M, B } = rig, P = newPose(), sol = makeSolver(rig), L = M.up + M.fore, gait = GAIT[look.walk] ?? GAIT.normal, fem = M.f, bar = look.outfit.type === 'bar';
  const mood = MOOD.neutral.slice(); let moodT = MOOD.neutral, dead = false, time = rnd() * 50, jobs = new Set();
  const base = [newArm(1), newArm(-1)], tmpA = newArm(1), fx = { smile: 0, browY: 0, browAsym: 0, tilt: 0, lid: 0, open: 0, round: 0, sweat: 0 }, gaze = { x: 0, y: 0 };
  const v = V(), v2 = V(), fw = V(), pl = V(), acts = [], done = r => { const j = { r, end() { if (jobs.delete(j)) r(!dead); } }; jobs.add(j); return j; };
  const st = { talking: false, target: null, seat: 0, seatTo: 0, seatRate: 1, seatZ: -0.34, walk: 0, phase: rnd(), path: null, turn: null, stepT: 0, holding: false, clasp: fem ? rnd() < 0.65 : rnd() < 0.2 };
  let syl = 0, visN = VISEMES.rest, vis = [0, 1, 0], phrase = 6, beatT = 0.8, blinkT = 1 + rnd() * 2, blink = 1, sacT = 0, sx = 0, sy = 0, wx = 0, wy = 0, wanderT = 0, hy = 0, hx = 0, ex = 0, ey = 0, dangle = 0, dv = 0, dx = 0, dvx = 0, lastYaw = 0, lastHy = 0, sweatK = 0, sweatY = 0, talkK = 0, moodName = 'neutral', smileK = 0, spLast = V();

  // ---- доступ жестов ----
  const c = {
    fx, gaze, get seated() { return st.seat > 0.5; }, s: null, sound: n => ctx.audio?.play?.(n), prop: n => setProp(n, true),
    once(k, fn) { if (!c.s.flags[k]) { c.s.flags[k] = 1; fn(); } },
    put(i, fingers, palm, curl, pole) { const s = i ? -1 : 1; handQ(s, fingers, palm, tmpA.q); tmpA.pole.copy(pole ?? pl.set(s * 0.45, -0.75, -0.6)); for (let k = 0; k < 3; k++) tmpA.curl[k] = curl[k]; mixArm(P.arms[i], tmpA, c.s.w); },
    arm(i, x, y, z, fingers, palm, curl, pole) { const s = i ? -1 : 1; tmpA.p.copy(sol.shoulders[i]); tmpA.p.x += s * x * L; tmpA.p.y += y * L; tmpA.p.z += z * L; if (bar) tmpA.p.z += 0.05; c.put(i, fingers, palm, curl, pole); },
    // Относительно лица: dy от центра головы, dz от поверхности лица
    face(i, dx, dy, dz, fingers, palm, curl, pole) { const s = i ? -1 : 1; tmpA.p.set(s * dx, F.C.y + dy, F.mouth.z + dz).multiplyScalar(M.hk).applyQuaternion(sol.headQ).add(sol.headPos); c.put(i, fingers, palm, curl, pole); },
    /** Мировая точка (для передачи листа): лист продолжает кисть на reach */
    world(i, x, y, z, reach, k, f, p) { v.set(x, y, z); if (group.parent) group.parent.localToWorld(v); group.worldToLocal(v); if (Math.hypot(v.x, v.z) > 1.7 || v.z < 0.1) v.set(-0.05, 1.0, 0.72); const sh = sol.shoulders[i]; fw.copy(v).sub(sh); fw.y = 0; fw.normalize(); v.addScaledVector(fw, -reach); v2.copy(sh); v2.x += 0.05; v2.y -= 0.33 * L; v2.z += 0.42 * L; tmpA.p.lerpVectors(v2, v, k); f.copy(fw).setY(lerp(0.7, -0.42, k)); p.set(0.5 * (1 - k), 1, 0.35 * k); c.put(i, f, p, PAPER, null); },
  };
  const PAPER = [0.2, 0.24, 0.75];
  function gesture(name) {
    const d = DEFS[name]; if (!d || dead) return Promise.resolve(false); for (const a of acts) if (!a.d.soft || !d.soft) a.dur = Math.min(a.dur, a.t + 0.28);
    return new Promise(r => { const a = { d, t: 0, dur: d.dur, flags: {}, w: 0, cut: 0, job: done(r), name }; acts.push(a); c.s = a; d.start?.(c); });
  }
  const finish = a => { c.s = a; a.d.end?.(c); a.job.end(); };

  // ---- перемещение ----
  function walk(points, speed) {
    if (st.path) { st.path.job.end(); st.path = null; } if (dead || !points?.length) return Promise.resolve(false); st.seatTo = 0;
    if (st.exit) { const e = st.exit; st.exit = null; points = e(points); }
    const pts = [V(group.position.x, 0, group.position.z), ...points.map(q => V(q[0], 0, q[1]))].filter((q, i, a) => !i || q.distanceTo(a[i - 1]) > 0.04); if (pts.length < 2) return Promise.resolve(true);
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); return new Promise(r => { st.path = { cv, len: cv.getLength(), d: 0, v: speed ?? gait[0] * lerp(0.85, 1, (M.H - 1.5) / 0.35), job: done(r) }; });
  }
  const turnTo = yaw => new Promise(r => { if (dead || Math.abs(wrapA(yaw - group.rotation.y)) < 0.03) return r(!dead); st.turn?.job.end(); st.turn = { yaw, job: done(r) }; });
  const seatMove = to => new Promise(r => { if (dead || st.seat === to) return r(!dead); st.seatJob?.end(); st.seatTo = to; st.seatRate = 1 / (look.walk === 'shuffle' ? 1.7 : look.walk === 'heavy' ? 1.35 : 1.1); st.seatJob = done(r); });
  async function sit(anchor) {
    anchor.updateWorldMatrix(true, false); const a = V().setFromMatrixPosition(anchor.matrixWorld), q = anchor.getWorldQuaternion(new THREE.Quaternion()), f = V(0, 0, 1).applyQuaternion(q), yaw = Math.atan2(f.x, f.z), front = 0.17 + M.thigh * 0.5;
    if (group.parent) group.parent.worldToLocal(a); const rel = V(group.position.x - a.x, 0, group.position.z - a.z), lz = rel.x * Math.sin(yaw) + rel.z * Math.cos(yaw), lx = rel.x * Math.cos(yaw) - rel.z * Math.sin(yaw), W = (x, z) => [a.x + x * Math.cos(yaw) + z * Math.sin(yaw), a.z - x * Math.sin(yaw) + z * Math.cos(yaw)];
    // После стула обходим его сбоку, а не сквозь спинку
    const exit = P0 => { const [px, pz] = P0[0], rx = px - a.x, rz = pz - a.z, x = rx * Math.cos(yaw) - rz * Math.sin(yaw), z = rx * Math.sin(yaw) + rz * Math.cos(yaw), sd = x < 0 ? -1 : 1; return z < front - 0.2 ? [W(sd * 0.44, front - 0.04), W(sd * 0.56, 0.02), ...(Math.abs(x) < 0.7 && Math.abs(z) < 0.35 ? P0.slice(1).length ? P0.slice(1) : P0 : P0)] : P0; };
    st.exit = null; st.seatZ = -front; if (Math.hypot(lx, lz - front) > 0.06) { const sd = lx < 0 ? -1 : 1, pts = []; if (lz < front - 0.12 && Math.abs(lx) > 0.12) pts.push(W(sd * Math.max(0.42, Math.min(Math.abs(lx), 0.5)), Math.max(lz + 0.08, 0.06))); pts.push(W(sd * 0.05, front), W(0, front)); if (!(await walk(pts, gait[0] * 0.75))) return false; }
    if (!(await turnTo(yaw))) return false; st.exit = exit; return seatMove(1);
  }
  const stand = async () => seatMove(0);

  function locomotion(dt) {
    let want = 0; const p = st.path;
    if (p && st.seat === 0) {
      const cv = p.cv, u = clamp(p.d / p.len); cv.getTangentAt(Math.min(u + 0.02, 1), v); const yaw = Math.atan2(v.x, v.z), df = wrapA(yaw - group.rotation.y); group.rotation.y += df * (1 - Math.exp(-(Math.abs(df) > 1 ? 5 : 8) * dt));
      const rem = p.len - p.d, sp = p.v * Math.min(1, (p.d + 0.12) / 0.3, (rem + 0.06) / 0.28) * clamp(Math.cos(df) * 1.4, 0.04, 1); p.d = Math.min(p.len, p.d + sp * dt); cv.getPointAt(clamp(p.d / p.len), v); group.position.x = v.x; group.position.z = v.z; want = clamp(sp / p.v * 1.3, 0.25, 1); st.phase += sp * dt / (stepL * 2);
      if (rem < 0.012) { st.path = null; p.job.end(); }
    } else if (st.turn) { const d = wrapA(st.turn.yaw - group.rotation.y), m = Math.min(Math.abs(d), 3.1 * dt * clamp(Math.abs(d) * 2.2, 0.25, 1)); group.rotation.y += Math.sign(d) * m; want = 0.3; st.phase += dt * 1.25; if (Math.abs(d) < 0.02) { const j = st.turn.job; st.turn = null; j.end(); } }
    st.walk = damp(st.walk, want, want ? 9 : 7, dt); if (st.walk < 0.004) st.walk = 0;
    if (st.seat !== st.seatTo && !(st.seatTo === 1 && st.walk > 0.1)) { st.seat = clamp(st.seat + Math.sign(st.seatTo - st.seat) * st.seatRate * dt); if (st.seat === st.seatTo) { const j = st.seatJob; st.seatJob = null; j?.end(); } }
  }
  const stepL = 0.4 * M.H / 1.75 * gait[1];

  function basePose(dt) {
    const w = st.walk, k = st.seat, [, , bounce, swing, sway, lean, lift, crouch] = gait, ph = st.phase % 1, br = S(time * 1.75), sit = sstep(0, 1, k), e1 = sstep(0, 0.72, k), e2 = sstep(0.12, 1, k), bump = S(PI * k) ** 1.3 * (st.seatTo ? 1 : 1.15);
    const c4 = Math.cos((ph * 2 - 0.62) * 2 * PI), s2 = S((ph - 0.06) * 2 * PI), idle = (1 - w) * (1 - sit);
    P.hips.set(0.014 * sway * -s2 * w + 0.006 * S(time * 0.6) * idle, lerp(M.hipY - 0.008 - w * (0.01 + crouch) + 0.012 * bounce * c4 * w, M.seat, e2), lerp(0, st.seatZ, e1) + 0.012 * lean);
    P.hipsR.set(0.62 * bump + lean * 0.5 * w - 0.1 * sit, 0.1 * w * swing * Math.cos(ph * 2 * PI), (0.028 * sway * s2) * w + 0.012 * S(time * 0.6) * idle);
    P.spine.set(0.16 * bump + lean * 0.5 * w + 0.05 * sit + mood[8] * 0.4 + (look.face.old > 0.6 ? 0.06 : 0), -0.08 * w * swing * Math.cos(ph * 2 * PI), -0.02 * sway * s2 * w - 0.01 * S(time * 0.6) * idle);
    P.chest.set(0.012 * br + mood[8] * 0.6 + (look.face.old > 0.6 ? 0.07 : 0) + 0.03 * bump + 0.012 * talkK * S(time * 3.1), -0.1 * w * swing * Math.cos(ph * 2 * PI) + 0.03 * S(time * 0.37) * (1 - w), -0.012 * sway * s2 * w);
    P.clav[0] = P.clav[1] = mood[9] + 0.014 * br; P.head.set(mood[7] - 0.12 * bump + 0.02 * c4 * w, 0, 0.03 * S(time * 0.43) + (moodName === 'sly' ? 0.1 : 0) - 0.01 * s2 * sway * w);
    // Ноги
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, q = P.feet[i], u = (ph + i * 0.5) % 1, a = stepL * 0.6, moving = st.turn && !st.path ? 0.12 : 1; let z, y = 0, pt; if (u < 0.6) { const t = u / 0.6; z = lerp(a, -a, t); pt = -0.26 * (1 - sstep(0, 0.16, t)) + 0.6 * sstep(0.62, 1, t); } else { const t = (u - 0.6) / 0.4; z = lerp(-a, a, sstep(0, 1, t) * 0.6 + t * 0.4); y = S(PI * t) * 0.055 * lift; pt = lerp(0.6, -0.26, sstep(0, 0.8, t)); }
      z *= w * moving; pt *= w * moving * Math.min(1, lift + 0.2); const wx0 = lerp(M.legX * lerp(1.08, 0.72, w), M.legX * (fem ? 0.75 : 1.25) + 0.0, sit); q.p.set(s * wx0, M.ankle + y * w + Math.max(0, S(pt)) * 0.11 + Math.max(0, -S(pt)) * 0.045, z + 0.015 + lerp(0, 0.035 + (i && st.clasp ? -0.05 : 0), sit)); q.pitch = pt; q.yaw = s * lerp(0.17, 0.05, w) * (fem ? 0.6 : 1); q.pole.set(s * lerp(0.12, fem ? -0.04 : 0.22, sit), lerp(0, 0.6, sit), 1);
    }
  }
  const DOWN = V(0, -1, 0), pm = V(), REST = [[0.28, 0.34, 0.12], [0.3, 0.36, 0.15]];
  function baseArms(dt) {
    const w = st.walk, k = sstep(0.25, 0.95, st.seat), ph = st.phase % 1, swing = gait[3];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, a = P.arms[i], sh = sol.shoulders[i], sw = -Math.cos((ph + i * 0.5) * 2 * PI) * swing * w, out = Math.max(Math.abs(sh.x) + 0.02, (bar ? 0.3 : M.hip + 0.052) + (look.extras.includes('tools') ? 0.05 : 0) + (i === 0 && look.extras.includes('bag') ? 0.075 : 0));
      a.p.set(s * out + P.hips.x, sh.y - L * lerp(0.972, 0.93, w) + Math.abs(sw) * 0.035, sh.z + 0.03 + sw * 0.2 + Math.max(0, sw) * 0.05); a.pole.set(s * 0.35, 0, -1); fw.set(s * 0.02, -1, 0.1 + Math.max(0, sw) * 0.55); pm.set(-s, 0, -0.25); handQ(s, fw, pm, a.q); for (let q = 0; q < 3; q++) a.curl[q] = REST[i][q] + (look.walk === 'stiff' ? 0.3 : 0);
      if (look.walk === 'sneaky' && w > 0.05) { tmpA.p.set(sh.x * 0.75, sh.y - 0.3 * L, sh.z + (0.52 + 0.06 * sw) * L); handQ(s, fw.set(0, -0.35, 1), pm.set(0, -1, 0.2), tmpA.q); tmpA.pole.set(s, -0.4, -0.4); tmpA.curl[0] = tmpA.curl[1] = 0.45; tmpA.curl[2] = 0.1; mixArm(a, tmpA, w); }
      if (k > 0) { // Руки на коленях или сложены
        const cl = st.clasp && !bar, y = M.seat + M.thighR + 0.026 + Math.max(0, M.belly) * 0.004; if (cl) { tmpA.p.set(s * (0.062 - i * 0.01), y + 0.012 + i * 0.022, P.hips.z + M.thigh * 0.56 + i * 0.01); handQ(s, fw.set(-s * 0.85, -0.1, 0.55), pm.set(-s * 0.15, -1, 0), tmpA.q); } else { tmpA.p.set(s * (M.legX * (fem ? 1 : 1.12) + 0.02 + (bar ? 0.09 : 0)), y + 0.004, P.hips.z + M.thigh * (0.56 + 0.05 * (i ? 1 : 0))); handQ(s, fw.set(-s * 0.12, -0.16, 1), pm.set(0, -1, -0.1), tmpA.q); }
        tmpA.pole.set(s * 0.8, -0.3, -0.8); tmpA.curl[0] = cl ? 0.4 : 0.18; tmpA.curl[1] = cl ? 0.45 : 0.22; tmpA.curl[2] = 0.15; mixArm(a, tmpA, k); }
      if (moodName === 'nervous' && k > 0.5) a.p.x += 0.006 * S(time * 17 + i * 2);
      if (i === 1 && st.holding) { tmpA.p.copy(sh); tmpA.p.x += 0.02; tmpA.p.y -= 0.5 * L; tmpA.p.z += 0.45 * L; handQ(-1, fw.set(0.35, 0.35, 1), pm.set(1, 0.4, -0.2), tmpA.q); tmpA.pole.set(-0.5, -0.8, -0.6); tmpA.curl[0] = 0.5; tmpA.curl[1] = 0.55; tmpA.curl[2] = 0.7; mixArm(a, tmpA, st.holdK = damp(st.holdK ?? 0, 1, 8, dt)); }
    }
    if (!st.holding) st.holdK = 0;
  }

  function lookLogic(dt) {
    let ty = 0, tx = 0; wanderT -= dt; sacT -= dt;
    if (wanderT < 0) { const nerv = moodName === 'nervous' || moodName === 'sly'; wanderT = (nerv ? 0.5 : 1.4) + rnd() * (nerv ? 0.9 : 2.6); const amp = st.target ? (rnd() < (nerv ? 0.55 : 0.2) ? 0.5 : 0) : 0.55; wx = (rnd() - 0.5) * 2 * amp * (nerv ? 1.1 : 0.8); wy = (rnd() - 0.55) * amp * 0.6; }
    if (sacT < 0) { sacT = 0.25 + rnd() * 1.1; sx = (rnd() - 0.5) * 0.055; sy = (rnd() - 0.5) * 0.04; }
    if (st.target) { v.copy(st.target); group.worldToLocal(v); v.sub(sol.headPos); v.y -= F.eye.y * M.hk; ty = Math.atan2(v.x, v.z); tx = -Math.atan2(v.y, Math.hypot(v.x, v.z)); if (Math.abs(ty) > 2.2) ty = tx = 0; }
    gaze.x += wx; gaze.y += wy; const hyT = clamp(ty * 0.82 + (st.target ? 0 : wx * 0.45), -1.05, 1.05), hxT = clamp(tx * 0.7, -0.4, 0.45); hy = damp(hy, hyT, 5.5, dt); hx = damp(hx, hxT, 5.5, dt); P.head.y += hy; P.head.x += hx;
    // Глаза добирают остаток и живут быстрее головы; положительный y в gaze — вверх
    const oy = clamp(ty - P.head.y * 0.98 + gaze.x + sx, -0.62, 0.62), ox = clamp(tx - P.head.x * 0.9 - gaze.y + sy, -0.42, 0.42); ex = damp(ex, st.target ? ox : clamp(-gaze.y + sy, -0.4, 0.4), 26, dt); ey = damp(ey, st.target ? oy : clamp(gaze.x * 0.8 + sx, -0.6, 0.6), 26, dt);
  }
  function face(dt) {
    for (let i = 0; i < mood.length; i++) mood[i] = damp(mood[i], moodT[i], 7, dt); talkK = damp(talkK, st.talking ? 1 : 0, 8, dt);
    if (st.talking) { syl -= dt; if (syl <= 0) { if (--phrase <= 0) { phrase = 5 + (rnd() * 9) | 0; visN = VISEMES.rest; syl = 0.16 + rnd() * 0.22; } else { const K = ['A', 'O', 'E', 'I', 'U', 'M', 'A', 'E', 'F']; visN = VISEMES[K[(rnd() * K.length) | 0]]; syl = 0.075 + rnd() * 0.075; } } } else visN = VISEMES.rest;
    for (let i = 0; i < 3; i++) vis[i] = damp(vis[i], visN[i], 24, dt);
    blinkT -= dt; if (blinkT < 0) { blink = 0; blinkT = rnd() < 0.16 ? 0.24 : (moodName === 'nervous' ? 0.9 : 2) + rnd() * 3.2; } if (blink < 1) blink = Math.min(1, blink + dt / 0.17); const bl = blink < 1 ? S(PI * Math.min(1, Math.pow(blink, 0.7))) : 0;
    const sm = clamp(mood[0] + fx.smile * (1 - Math.max(0, mood[0]) * 0.6), -1, 1), op = clamp(mood[10] * (1 - talkK) + vis[0] * talkK * 0.92 + fx.open), rd = clamp(mood[11] * (1 - talkK) + vis[2] * talkK + fx.round), wd = lerp(1, vis[1], talkK) * (1 - 0.34 * clamp(mood[11] * (1 - talkK) + fx.round));
    mouth.set(op, wd, rd, sm * (1 - rd * 0.6), mood[1], Math.max(0, sm) * 0.35 * op + op * 0.25); smileK = Math.max(0, sm); headMesh.morphTargetInfluences[0] = op; headMesh.morphTargetInfluences[1] = smileK * (0.85 + 0.15 * op);
    const sleepy = look.face.sleepy * 0.32, up = 0.63 + mood[5] - sleepy + fx.lid - ex * 0.62, dn = 0.52 + mood[6] + Math.max(0, ex) * 0.25 - smileK * 0.09, cl = clamp(bl + Math.max(0, -(up + 0.2) * 0));
    const uo = lerp(Math.max(up, -0.2), -0.2, cl), dl = lerp(lerp(dn, 0.2, clamp((0.1 - up) * 1.6)), 0.2, cl), tilt = mood[3] + fx.tilt;
    for (const s of [1, -1]) {
      const X = s > 0 ? 'L' : 'R', as = (mood[4] + fx.browAsym) * (s > 0 ? 1 : -0.35); B['eye' + X].rotation.set(ex, ey - s * 0.035, 0, 'YXZ'); B['lidU' + X].rotation.set(-uo, 0, s * (-tilt * 0.34 + look.face.tilt * 0.6)); B['lidD' + X].rotation.set(dl, 0, s * (look.face.tilt * 0.5 + smileK * 0.05));
      const b = B['brow' + X], o = browO[X]; b.position.set(o.x - s * Math.max(0, -tilt) * 0.006, o.y + mood[2] + fx.browY + as * 0.006 + (up - 0.63) * 0.006 + talkK * 0.0022 * S(time * 4.3), o.z + Math.max(0, mood[2]) * -0.15); b.rotation.z = s * (-tilt * 0.8 - as * 0.1);
    }
    sweatK = damp(sweatK, clamp(mood[12] + fx.sweat), 4, dt); sweatY = (sweatY + dt * 0.32) % 1; const sc = sweatK * S(PI * Math.min(1, sweatY * 1.15)); B.sweat.scale.setScalar(Math.max(sc, 0.001)); B.sweat.position.y = sweat0 - sweatY * 0.055;
  }
  const browO = { L: B.browL.position.clone(), R: B.browR.position.clone() }, sweat0 = B.sweat.position.y;
  function secondary(dt) { // пружина для хвоста, помпона
    const d = Math.min(dt, 0.05), yaw = group.rotation.y + P.head.y, hv = (P.head.x + P.hips.y * 3 - lastHy) / Math.max(d, 0.001), av = wrapA(yaw - lastYaw) / Math.max(d, 0.001); lastHy = P.head.x + P.hips.y * 3; lastYaw = yaw;
    dv += (-90 * dangle - 7 * dv + clamp(hv, -4, 4) * 9) * d; dangle = clamp(dangle + dv * d, -0.6, 0.6); dvx += (-90 * dx - 7 * dvx - clamp(av, -5, 5) * 9) * d; dx = clamp(dx + dvx * d, -0.6, 0.6); B.dangle.rotation.set(dangle - P.head.x * 0.5, 0, dx);
  }

  function update(dt) {
    if (dead) return; dt = Math.min(dt, 0.1); time += dt; for (const k in fx) fx[k] = 0; gaze.x = gaze.y = 0; group.updateWorldMatrix(true, false);
    locomotion(dt); basePose(dt);
    if (st.talking && !acts.length) { beatT -= dt; if (beatT < 0) { beatT = 0.7 + rnd() * 2.6; gesture(['beatOne', 'beatTwo', 'beatFinger', 'beatTwo'][(rnd() * 4) | 0]); } }
    for (let i = acts.length - 1; i >= 0; i--) { const a = acts[i]; a.t += dt; if (a.d.done && a.t >= a.d.done) a.job.end(); if (a.t >= a.dur) { acts.splice(i, 1); finish(a); } }
    for (const a of acts) { a.w = envelope(a.t, a.dur, 0.32, Math.min(a.d.out ?? 0.42, a.dur < a.d.dur ? 0.28 : 9)); c.s = a; a.d.body?.(a.t, a.w, P, c); }
    if (talkK > 0.01) { P.head.x += talkK * (0.035 * S(time * 5.1) + 0.05 * vis[0]); P.head.z += talkK * 0.035 * S(time * 2.3); P.head.y += talkK * 0.045 * S(time * 1.7); }
    lookLogic(dt); sol.torso(P); baseArms(dt); for (const a of acts) { c.s = a; a.d.arms?.(a.t, a.w, c); }
    sol.limbs(P); face(dt); secondary(dt); B.pack.scale.z = lerp(1, 0.3, st.seat);
  }
  return { update, walk, sit, stand, turnTo, gesture, st, mood(n) { moodName = MOOD[n] ? n : 'neutral'; moodT = MOOD[moodName]; }, talk(on) { st.talking = !!on; if (on) { syl = 0; beatT = 0.5; } }, lookAt(t) { if (!t !== !st.target) wanderT = 0; st.target = t ? (st.target ?? V()).copy(t) : null; }, setSeated(z) { st.seat = st.seatTo = 1; if (z != null) st.seatZ = z; },
    dispose() { dead = true; for (const j of [...jobs]) j.end(); acts.length = 0; }, BI, copyArm, base };
}
