// Тело игрока от первого лица: грудь, рукава, кисти. Рукава — трубки, перестраиваются только при движении рук.
import * as THREE from 'three';
import { canvasTex, dynamic, group, mesh, sphere, tube } from '../core/kit.js';
import { model } from '../core/models.js';
import { damp, ease, to, tween, wait } from '../core/tween.js';

const RINGS = 18, SEG = 16, V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Углы сгиба фаланг [большой, указательный, средний, безымянный, мизинец] и разведение */
const POSES = {
  rest: { curl: [0.15, 0.16, 0.2, 0.26, 0.32], spread: 0.05 }, flat: { curl: [0, 0.02, 0.02, 0.03, 0.05], spread: 0.08 },
  grip: { curl: [0.55, 0.85, 0.9, 0.95, 0.95], spread: 0 }, fist: { curl: [0.7, 1.3, 1.35, 1.4, 1.4], spread: 0 }, point: { curl: [0.6, 0.02, 1.25, 1.3, 1.35], spread: 0 },
};
const REST = { r: { p: V(0.3, 0.795, -0.225), yaw: 0.3 }, l: { p: V(-0.25, 0.795, -0.2), yaw: -0.3 } };

export function createPlayer(ctx, sex) {
  const female = sex === 'f', root = dynamic(group({ name: 'player' }));
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
  const knit = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d5d5d5'; g.lineWidth = 3; for (let x = 0; x < w; x += 16) for (let y = -8; y < h; y += 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 8); g.lineTo(x + 16, y); g.stroke(); } }, { repeat: [10, 10] });
  const stripes = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f7efdd'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3cfae'; g.fillRect(8, 0, 5, h); g.fillRect(40, 0, 5, h); }, { repeat: [7, 1] });
  const skin = M(female ? '#eab590' : '#dfa57d', { roughness: 0.55 }), nail = M(female ? '#c5281f' : '#efc3a6', { roughness: female ? 0.2 : 0.4 });
  const sleeveMat = female ? M('#d9902f', { map: knit }) : M('#5f7f78', { map: knit }), shirtMat = female ? M('#f6ead2') : M('#ffffff', { map: stripes }), dark = M('#35190e'), gold = M('#d8a640', { metalness: 0.8, roughness: 0.3 });

  // ——— Торс: поверхность вращения, сплюснутая по глубине; для женской фигуры профиль мягче в груди
  const torso = group({ parent: root, rot: [0.85, 0, 0] });
  const shell = (mat, off, open) => {
    const nu = 40, nv = 26, pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const v = j / nv, a = open + (Math.PI * 2 - 2 * open) * (i / nu), y = 0.62 + v * 0.5; // a=0 — вперёд
      const shoulder = Math.min(1, (1 - v) / 0.16) ** 0.45, w = (female ? 0.18 + 0.03 * Math.abs(v - 0.45) : 0.215 + 0.025 * v) * shoulder;
      const front = Math.max(0, Math.cos(a)), side = Math.sin(a), bust = female ? 0.052 * Math.exp(-(((v - 0.66) / 0.17) ** 2)) * front * (1 - 0.18 * Math.exp(-((side / 0.22) ** 2))) : 0.028 * Math.exp(-(((v - 0.68) / 0.22) ** 2)) * front + 0.045 * Math.exp(-(((v - 0.2) / 0.22) ** 2)) * front;
      const d = (female ? 0.115 : 0.135) * (0.45 + 0.55 * shoulder) + bust, fold = 0.0025 * Math.sin(v * 34 + side * 5) * front;
      pos.push(side * (w + off), y, -Math.cos(a) * (d + off + fold)); uv.push(i / nu, v);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; idx.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    mat.side = THREE.DoubleSide; return mesh(g, mat, { parent: torso });
  };
  shell(shirtMat, 0, 0); shell(sleeveMat, 0.012, 0.42);
  const frontZ = v => { const m = torso.children[0].geometry.attributes.position, j = Math.round(v * 26); return m.getZ(j * 41); };
  for (let i = 0; i < 5; i++) { const v = 0.22 + i * 0.14; sphere(0.006, female ? gold : dark, { pos: [female ? 0 : 0.016, 0.62 + v * 0.5, frontZ(v) - 0.002], scale: [1, 1, 0.5], parent: torso, cast: false }); }
  if (female) { // платок с палочками и брошь
    const scarf = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#c5281f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.save(); g.translate((i * 71) % w, (i * 37) % h); g.rotate(i); g.fillStyle = i % 2 ? '#e0b169' : '#5a2f1a'; g.fillRect(-9, -3, 18, 6); g.restore(); } });
    tube([[-0.1, 1.09, 0.02], [-0.06, 1.05, -0.085], [0, 1.03, -0.135], [0.06, 1.05, -0.085], [0.1, 1.09, 0.02]], 0.021, M('#fff', { map: scarf }), { parent: torso, seg: 12, steps: 30 });
    sphere(0.022, M('#fff', { map: scarf }), { pos: [0.004, 1.025, -0.152], parent: torso });
    for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.026, 0.085, 14), M('#fff', { map: scarf }), { pos: [s * 0.025, 0.985, -0.166], rot: [0.12, 0, s * 0.45], scale: [1, 1, 0.4], parent: torso }); e.castShadow = false; }
  } else { // галстук-батончик
    const tie = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#c5281f'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8a640'; for (let y = -64; y < h; y += 44) { g.beginPath(); g.moveTo(0, y + 34); g.lineTo(w, y); g.lineTo(w, y + 12); g.lineTo(0, y + 46); g.fill(); } });
    const g = new THREE.PlaneGeometry(1, 1, 6, 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i), v = 0.84 - t * 0.7, w = 0.032 + 0.05 * Math.min(1, t * 1.25) - (t > 0.93 ? 0.05 : 0); const x = p.getX(i); p.setXYZ(i, x * w, 0.62 + v * 0.5, frontZ(Math.max(0, v)) - 0.013 - (0.25 - x * x) * 0.02); }
    g.computeVertexNormals(); mesh(g, M('#fff', { map: tie, side: THREE.DoubleSide, roughness: 0.45 }), { parent: torso }); sphere(0.021, M('#c5281f', { roughness: 0.45 }), { pos: [0, 1.045, frontZ(0.85) - 0.012], scale: [1.05, 0.85, 0.7], parent: torso });
    for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.034, 0.08, 3), shirtMat, { pos: [s * 0.045, 1.045, -0.115], rot: [0.3, s * 0.3, s * 2.2], scale: [1, 1, 0.25], parent: torso });
  }
  // Пропуск на груди
  const pass = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#f6efdf'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fae9b'; g.fillRect(0, 0, w, 44); g.fillStyle = '#35190e'; g.font = '30px "Dela Gothic One"'; g.fillText('ТВИПС', 14, 34); g.font = '600 25px "Golos Text"'; g.fillText('Отдел кадров', 14, 86); g.fillText('ПРАВОМОЧЕН', 14, 126); });
  mesh(new THREE.PlaneGeometry(0.062, 0.039), M('#fff', { map: pass, roughness: 0.4 }), { pos: [0.115, 0.95, frontZ(0.66) + 0.004], rot: [-0.1, Math.PI + 0.62, 0], parent: torso, cast: false }).material.side = THREE.DoubleSide;

  // ——— Руки
  const arms = {}; const tmp = { a: V(), b: V(), t: V(), n: V(), bn: V(), up: V(0, 1, 0) };
  for (const side of ['r', 'l']) {
    const s = side === 'r' ? 1 : -1, hand = group({ parent: root }), h = model('hand_r'); hand.add(h); if (s < 0) h.scale.x = -1;
    const bones = {}; h.traverse(o => { if (o.isBone) { bones[o.name] = o; o.userData.q = o.quaternion.clone(); } if (o.isMesh) { const n = o.material.name; o.material = /nail/.test(n) ? nail : skin; o.frustumCulled = false; if (s < 0) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; } } });
    const g = new THREE.BufferGeometry(), n = (RINGS + 1) * (SEG + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const uv = new Float32Array(n * 2), idx = []; for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= SEG; i++) { const q = j * (SEG + 1) + i; uv[q * 2] = i / SEG; uv[q * 2 + 1] = j / RINGS * 1.4; if (j < RINGS && i < SEG) idx.push(q, q + 1, q + SEG + 1, q + 1, q + SEG + 2, q + SEG + 1); }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const sm = sleeveMat.clone(); sm.side = THREE.DoubleSide; const sleeve = mesh(g, sm, { parent: root }); sleeve.frustumCulled = false;
    const cuff = mesh(new THREE.CylinderGeometry(0.043, 0.041, 0.034, 20, 1, true), M(female ? '#f6ead2' : '#f7efdd', { side: THREE.DoubleSide }), { rot: [Math.PI / 2, 0, 0], pos: [0, 0.002, 0.062], scale: [1, 1, 0.82], parent: hand });
    if (side === 'l') { mesh(new THREE.TorusGeometry(0.0385, 0.0075, 8, 26), M('#6e3522'), { pos: [0, 0.002, 0.036], scale: [1, 0.8, 1], parent: hand }); mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.009, 24), gold, { pos: [0, 0.034, 0.036], parent: hand }); mesh(new THREE.CircleGeometry(0.0155, 24), M('#f6efdf'), { pos: [0, 0.0392, 0.036], rot: [-Math.PI / 2, 0, 0], parent: hand, cast: false }); }
    const A = arms[side] = { s, hand, h, bones, sleeve, cuff, p: REST[side].p.clone(), yaw: REST[side].yaw, pitch: 0, roll: 0, curl: [...POSES.rest.curl], goal: POSES.rest, spread: 0.05, held: null, busy: false, last: V(9, 9, 9), lastBody: 9 };
    A.shoulder = V(s * (female ? 0.185 : 0.215), 1.03, 0);
  }
  const eul = new THREE.Euler(), quat = new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), dq = new THREE.Quaternion();
  function layout(A) {
    const { hand, sleeve, s } = A; hand.position.copy(A.p); hand.rotation.set(A.pitch, A.yaw, A.roll, 'YXZ');
    const w = tmp.b.set(0, 0.002, 0.068).applyEuler(hand.rotation).add(A.p), sh = tmp.a.copy(A.shoulder).applyEuler(torso.rotation).add(torso.position), dir = V(0, 0, 1).applyEuler(hand.rotation), len = 0.23;
    const c2 = w.clone().addScaledVector(dir, len * 0.75), c1 = sh.clone().add(V(s * 0.09, -0.16, -0.06)), curve = new THREE.CubicBezierCurve3(sh.clone(), c1, c2, w.clone());
    const P = sleeve.geometry.attributes.position, N = sleeve.geometry.attributes.normal;
    for (let j = 0; j <= RINGS; j++) {
      const t = j / RINGS, c = curve.getPoint(t); curve.getTangent(t, tmp.t); tmp.bn.crossVectors(tmp.t, tmp.up).normalize(); tmp.n.crossVectors(tmp.bn, tmp.t);
      const r = (0.075 - 0.026 * t) * (1 + 0.028 * Math.sin(t * 40) * (t > 0.35 && t < 0.9 ? 1 : 0.2)) * (j === RINGS ? 0.96 : 1);
      for (let i = 0; i <= SEG; i++) { const a = i / SEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), q = j * (SEG + 1) + i, nx = tmp.bn.x * ca + tmp.n.x * sa, ny = tmp.bn.y * ca + tmp.n.y * sa, nz = tmp.bn.z * ca + tmp.n.z * sa; P.setXYZ(q, c.x + nx * r, c.y + ny * r * 0.92, c.z + nz * r); N.setXYZ(q, nx, ny, nz); }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
  function fingers(A) {
    FINGERS.forEach((f, k) => { for (let j = 1; j <= 3; j++) { const b = A.bones[f + j]; if (!b) continue; dq.setFromAxisAngle(X, A.curl[k] * (k ? [0.75, 1, 0.8][j - 1] : [0.35, 0.6, 0.8][j - 1])); b.quaternion.copy(b.userData.q).multiply(dq); if (j === 1 && k) b.quaternion.premultiply(quat.setFromAxisAngle(Y, (2.4 - k) * A.spread)); } });
  }
  for (const A of Object.values(arms)) { layout(A); fingers(A); }

  let typing = 0, clock = 0; const camP = ctx.stage.camera.position;
  function update(dt, t) {
    clock = t; const v = ctx.stage.view, near = v === 'main' || v === 'door' || v === 'title';
    // Торс держится под камерой; в крупных видах отъезжает назад, чтобы не лезть в кадр
    torso.position.set(damp(torso.position.x, near ? camP.x * 0.8 : camP.x * 0.5, 8, dt), 0.25 + 0.004 * Math.sin(t * 1.5), damp(torso.position.z, near ? -0.625 : -0.1, 6, dt)); torso.scale.z = 1 + 0.012 * Math.sin(t * 1.5);
    for (const k in arms) {
      const A = arms[k]; let ch = Math.abs(torso.position.z - A.lastBody) > 0.0008; let moved = false;
      for (let i = 0; i < 5; i++) { let g = A.goal.curl[i]; if (typing > 0 && i) g += 0.3 * Math.max(0, Math.sin(t * (13 + i * 1.7) + i * 2 + (k === 'l' ? 1.3 : 0))); const n = damp(A.curl[i], g, 14, dt); if (Math.abs(n - A.curl[i]) > 0.0005) moved = true; A.curl[i] = n; }
      A.spread = damp(A.spread, A.goal.spread, 10, dt); if (moved) fingers(A);
      if (ch || A.last.distanceToSquared(A.p) > 1e-8 || A.lastR !== A.pitch + A.yaw * 3 + A.roll * 7) { layout(A); A.last.copy(A.p); A.lastR = A.pitch + A.yaw * 3 + A.roll * 7; A.lastBody = torso.position.z; }
    }
    if (typing > 0) typing -= dt;
  }
  const pose = (k, name) => { arms[k].goal = POSES[name]; };
  /** Дуговое движение кисти: reach('r', [x,y,z], {pose, yaw, pitch, roll, dur, arc}) */
  function reach(k, p, o = {}) {
    const A = arms[k], a = A.p.clone(), b = p.isVector3 ? p.clone() : V(...p), y0 = A.yaw, p0 = A.pitch, r0 = A.roll, y1 = o.yaw ?? 0, p1 = o.pitch ?? 0, r1 = o.roll ?? 0; if (o.pose) pose(k, o.pose); ctx.stage.wake(0.5);
    return tween(o.dur ?? 0.4, e => { A.p.lerpVectors(a, b, e); A.p.y += Math.sin(Math.PI * e) * (o.arc ?? 0.05); A.yaw = y0 + (y1 - y0) * e; A.pitch = p0 + (p1 - p0) * e; A.roll = r0 + (r1 - r0) * e; }, o.ease ?? ease.inOut);
  }
  const rest = (k, dur = 0.45) => (k ? reach(k, REST[k].p, { pose: 'rest', yaw: REST[k].yaw, dur }) : Promise.all([rest('r', dur), rest('l', dur)]));
  /** Взять штамп, ударить по листу, вернуть. hit() вызывается в момент удара */
  async function stamp(obj, target, hit) {
    const home = obj.getWorldPosition(V()), parent = obj.parent, A = arms.r, lp = obj.position.clone(), lq = obj.quaternion.clone(); if (A.busy) return; A.busy = true;
    const off = V(0, 0.105, 0.085); const grab = p => p.clone().add(off);
    await reach('r', grab(home), { pose: 'grip', pitch: -0.25, dur: 0.38 }); ctx.scene.attach(obj); const rel = obj.position.clone().sub(A.p); let hold = true;
    const follow = () => { if (hold) obj.position.copy(A.p).add(rel); }; ctx.stage.updaters.add(follow);
    await reach('r', grab(target).add(V(0, 0.16, 0)), { pose: 'grip', pitch: -0.1, dur: 0.36 }); await reach('r', grab(target), { pose: 'grip', pitch: -0.25, dur: 0.1, arc: 0, ease: ease.in }); follow(); hit(); ctx.stage.shake(0.012);
    await wait(0.16); await reach('r', grab(target).add(V(0, 0.12, 0)), { pose: 'grip', pitch: -0.1, dur: 0.18, arc: 0 }); await reach('r', grab(home), { pose: 'grip', pitch: -0.25, dur: 0.36 }); follow(); hold = false; ctx.stage.updaters.delete(follow);
    parent.attach(obj); obj.position.copy(lp); obj.quaternion.copy(lq); await rest('r'); A.busy = false;
  }
  /** Коснуться точки пальцем (щелчок по предмету) */
  async function poke(world) {
    const k = world.x < -0.05 ? 'l' : 'r', A = arms[k]; if (A.busy || typing > 0) return; const p = world.clone(); if (Math.abs(p.x) > 0.95 || p.z < -0.92 || p.y > 1.15 || p.y < 0.7) return; A.busy = true;
    p.y += 0.03; p.z += 0.17; const yaw = -Math.sign(p.x) * 0.15; await reach(k, p, { pose: 'point', pitch: -0.15, yaw, dur: 0.28 }); await wait(0.12); await rest(k, 0.4); A.busy = false;
  }
  async function type(s = 1.5) { typing = s; ctx.audio.play('typing'); await Promise.all([reach('l', [-0.5, 0.812, -0.24], { pose: 'rest', yaw: 0.1, dur: 0.35 }), reach('r', [-0.33, 0.812, -0.21], { pose: 'rest', yaw: 0.35, dur: 0.35 })]); await wait(s); typing = 0; await rest(); }
  async function wave() { const A = arms.r; if (A.busy) return; A.busy = true; await reach('r', [0.3, 1.02, -0.25], { pose: 'flat', pitch: 1.25, dur: 0.35 }); await tween(0.9, k => { A.roll = Math.sin(k * Math.PI * 5) * 0.35; }, ease.linear); await rest('r'); A.busy = false; }
  return { root, torso, arms, update, reach, rest, pose, stamp, poke, type, wave, to, name: female ? 'Римма Правдина' : 'Роман Правдин' };
}
