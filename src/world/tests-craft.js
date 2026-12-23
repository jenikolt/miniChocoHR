// Тесты «на аккуратность»: раскрашиватель этикеток и проверяльщик прямоты палочки.
import * as THREE from 'three';
import { box, canvasMat, canvasTex, card, cyl, dynamic, group, mesh, sphere } from '../core/kit.js';
import { mat } from './mats.js';
import { drawProtractor } from './desk-toys.js';
import { drawTwipsLabel } from './textures/labels.js';
import { pct, tone } from './tests-food.js';

const DELA = '"Dela Gothic One", sans-serif', TAU = Math.PI * 2, num = (v, d = 1) => v.toFixed(d).replace('.', ',');

/** Кисть проявляет этикетку мазками; при провале уезжает на поднос. */
export function painter({ g, fx, rng, score, keep, show, sign, dyn, play, tween, wait, ease, alive }) {
  const T = tone(score), W = 512, H = 190, LW = 0.27, LH = LW * H / W, full = document.createElement('canvas'); full.width = W; full.height = H; drawTwipsLabel(full.getContext('2d'), W, H);
  const tex = canvasTex(W, H, (c, w, h) => { // контур вместо готовой этикетки: блёклая бумага
    c.fillStyle = '#f3ead6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a89a80'; c.lineWidth = 3; c.setLineDash([10, 7]); c.strokeRect(10, 10, w - 20, h - 20); c.setLineDash([]); c.font = `88px ${DELA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 2.5; c.strokeText('ТВИПС', w / 2 - 20, h * 0.45); c.font = `18px ${DELA}`; c.fillStyle = '#a89a80'; c.fillText('раскрась меня правой рукой', w / 2, h * 0.84);
  }), label = keep(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })), paint = tex.image.getContext('2d'), pat = paint.createPattern(full, 'no-repeat');
  const E = group({ pos: [-0.075, 0.068, -0.035], rot: [-0.42, 0, 0], parent: g }); box(LW + 0.014, LH + 0.014, 0.006, mat('wood_light'), { r: 0.002, pos: [0, 0, -0.004], parent: E }); const sheet = dynamic(card(LW, LH, label, { pos: [0, 0, 0], parent: E })); for (const s of [-1, 1]) box(0.008, 0.13, 0.008, mat('wood_dark'), { r: 0.002, pos: [-0.075 + s * 0.1, 0.055, -0.078], rot: [0.06, 0, 0], parent: g }); box(0.24, 0.007, 0.016, mat('wood_dark'), { r: 0.002, pos: [-0.075, 0.012, -0.005], parent: g }); for (const s of [-1, 1]) box(0.01, 0.014, 0.05, mat('wood_dark'), { r: 0.002, pos: [-0.075 + s * 0.1, 0.006, -0.03], parent: g });
  const POTS = [['wrapper_red', -0.165], ['caramel', -0.12], ['choco_dark', -0.075]]; for (const [m, x] of POTS) { cyl(0.017, 0.015, 0.022, mat('ceramic_white'), { pos: [x, 0.011, 0.062], parent: g }); cyl(0.0145, 0.0145, 0.001, mat(m), { pos: [x, 0.0222, 0.062], parent: g, cast: false }); }
  const brush = dynamic(group({ parent: g })), tip = keep(new THREE.MeshStandardMaterial({ color: '#c5281f', roughness: 0.4 })); mesh(new THREE.ConeGeometry(0.0075, 0.024, 14).rotateX(Math.PI).translate(0, 0.012, 0), tip, { parent: brush }); cyl(0.0062, 0.0075, 0.014, mat('brass'), { pos: [0, 0.031, 0], parent: brush, seg: 14 }); cyl(0.0035, 0.0062, 0.095, mat('enamel_mint'), { pos: [0, 0.085, 0], parent: brush, seg: 14 }); sphere(0.0037, mat('enamel_mint'), { pos: [0, 0.133, 0], parent: brush, seg: 10 }); dyn(brush); brush.rotation.set(0.75, 0, -0.5);
  sign(0.165, -0.04, -0.2);
  // Кляксы на подносе
  const NS = 40, blots = dynamic(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8), tip, NS)), M = new THREE.Matrix4(); blots.count = 0; blots.frustumCulled = false; g.add(blots); const blot = (x, z, s) => { if (blots.count >= NS) return; M.makeScale(s, 0.0014, s * rng.float(0.7, 1.2)).setPosition(x, 0.0006, z); blots.setMatrixAt(blots.count++, M); blots.instanceMatrix.needsUpdate = true; };
  const v = new THREE.Vector3(), at = (u, w, lift = 0) => { v.set((u / W - 0.5) * LW, (0.5 - w / H) * LH, 0.002 + lift).applyEuler(E.rotation).add(E.position); brush.position.copy(v); }; at(60, 40, 0.05);
  let px = 0, py = 0; const stroke = (x, y, w, style) => { paint.lineCap = 'round'; paint.lineJoin = 'round'; paint.strokeStyle = style; paint.lineWidth = w; paint.beginPath(); paint.moveTo(px, py); paint.lineTo(x, y); paint.stroke(); px = x; py = y; tex.needsUpdate = true; };
  return { async run() {
    const wob = (1 - score) * 20, rows = 3, path = k => { const r = Math.min(rows - 1, Math.floor(k * rows)), f = k * rows - r; return [r % 2 ? W - 6 - (W - 12) * f : 6 + (W - 12) * f, (r + 0.5) * H / rows + Math.sin(f * 46) * (10 + wob * 0.7)]; };
    const stop = T === 0 ? 0.42 : 1; let s = 0; [px, py] = path(0);
    await tween(0.35, k => at(60 + (px - 60) * k, 40 + (py - 40) * k, 0.05 * (1 - k))); tip.color.set('#c5281f');
    await tween(T === 0 ? 1.7 : 3.3, k => { const [x, y] = path(Math.min(0.9999, k * stop)); at(x, y); brush.rotation.z = -0.5 + 0.25 * Math.sin(k * 40); if (Math.abs(x - px) > 1) stroke(x, y, H / rows * (T === 2 ? 1.75 : 0.45 + score * 0.6), pat); show(pct(k * stop * Math.max(score, 0.3)) + ' %'); if (k > s) { s += 0.2; play('brush', { rate: 0.95 + rng.next() * 0.2 }); } }, ease.linear); if (!alive()) return '';
    if (T === 0) {
      play('squeak'); const c = ['#c5281f', '#d9902f', '#35190e']; for (let i = 0; i < 3; i++) { tip.color.set(c[i]); const x0 = px, y0 = py; let n = 0; await tween(0.42, k => { const x = x0 + (rng.float(0.2, 0.9) * W - x0) * k + Math.sin(k * 13) * 70, y = H / 2 + Math.sin(k * 9 + i * 2) * H * 0.52; at(x, y); if (++n % 2) stroke(x, y, 15, c[i]); }, ease.linear); play('brush', { rate: 1.4 }); }
      tip.color.set('#c5281f'); play('whoosh'); const a = brush.position.clone(); let last = 0; await tween(1.1, k => { const x = a.x + (0.12 - a.x) * k, z = 0.035 + 0.035 * Math.sin(k * 11), d = Math.min(1, k * 5); brush.position.set(x, a.y * (1 - d) + 0.002, a.z + (z - a.z) * d); if (d === 1 && k - last > 0.028) { last = k; blot(x, z, rng.float(0.006, 0.011)); } }, ease.linear);
      play('fail'); for (let i = 0; i < 9; i++) blot(rng.float(-0.05, 0.19), rng.float(0.02, 0.09), rng.float(0.002, 0.006)); show('МИМО', 0); const q = brush.position.clone(); play('boing'); await tween(0.7, k => { brush.position.set(q.x + 0.025 * k, q.y + 0.007 * k + 0.07 * Math.sin(k * Math.PI), q.z); brush.rotation.set(0.75 + (Math.PI / 2 - 0.75) * k, 0, -0.5 - 0.7 * k - TAU * k); }, ease.linear); await wait(0.9);
      return rng.pick([`Попадание ${pct(score)} %. Поднос раскрашен отлично`, `Попадание ${pct(score)} %. Этикетка не пострадала, пострадали все остальные`]);
    }
    show(pct(score) + ' %', T); play(T === 2 ? 'ding' : 'pop'); const p = brush.position.clone(), r = brush.rotation.clone(); await tween(0.6, k => { brush.position.set(p.x + (0.185 - p.x) * k, p.y + (0.0085 - p.y) * k + 0.05 * Math.sin(k * Math.PI), p.z + (0.07 - p.z) * k); brush.rotation.set(r.x + (Math.PI / 2 - r.x) * k, 0, r.z + (1.48 - r.z) * k); });
    if (T === 2) { play('fanfare'); for (let i = 0; i < 16; i++) fx.puff(-0.075 + rng.float(-0.13, 0.13), 0.08, 0.01, rng.float(-0.03, 0.03), rng.float(0.03, 0.12), 0.02, 0.013, 0.003, rng.float(0.8, 1.5), '#ffcf6a'); } await tween(0.9, k => { sheet.position.z = 0.012 * Math.sin(k * Math.PI); }, ease.linear);
    return T === 2 ? rng.pick([`Аккуратность ${pct(score)} %. Буквы стоят по стойке смирно`, `Аккуратность ${pct(score)} %. Третьяковка просит дубликат`]) : rng.pick([`Аккуратность ${pct(score)} %. Недокрас назвал «воздухом»`, `Аккуратность ${pct(score)} %. Издалека красиво. Из соседнего цеха`]);
  } };
}

/** Правомер: стрелка ищет правду, плохая палочка гнётся. */
export function straight({ g, fx, rng, score, keep, show, sign, dyn, play, tween, wait, ease, alive }) {
  const T = tone(score), X = -0.06, PY = 0.034, dev = T === 2 ? (1 - score) * 6 + 0.1 : T === 1 ? 4 + (0.65 - score) * 40 : -(18 + (0.4 - score) * 70);
  const face = group({ pos: [X, 0.004, -0.045], rot: [-0.2, 0, 0], parent: g }), W = 0.25, H = 0.14; box(W + 0.012, H + 0.006, 0.006, mat('wood_dark'), { r: 0.003, pos: [0, H / 2, -0.004], parent: face });
  card(W, H, keep(canvasMat(512, 287, (c, w, h) => { drawProtractor(c, w, h, { bg: '#f6ead0' }); c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#7fae9b'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; })), { pos: [0, H / 2, 0], parent: face }); const piv = dynamic(group({ pos: [0, H * 0.1, 0.003], parent: face })); box(0.0032, 0.1, 0.002, mat('plastic_red'), { r: 0.0009, pos: [0, 0.047, 0], parent: piv }); mesh(new THREE.ConeGeometry(0.006, 0.016, 3), mat('plastic_red'), { pos: [0, 0.102, 0], parent: piv }); cyl(0.0085, 0.0085, 0.005, mat('brass'), { rot: [Math.PI / 2, 0, 0], pos: [0, 0, 0.001], parent: piv }); dyn(piv);
  // Две опоры и зажим
  for (const s of [-1, 1]) { box(0.012, PY - 0.012, 0.03, mat('brass'), { r: 0.002, pos: [X + s * 0.045, (PY - 0.012) / 2, 0.045], parent: g }); for (const q of [-1, 1]) box(0.012, 0.014, 0.004, mat('brass'), { r: 0.0015, pos: [X + s * 0.045, PY - 0.007, 0.045 + q * 0.0145], parent: g }); }
  const N = 13, L = 0.0125, stick = dynamic(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0105, 0.0105, L * 1.35, 16).rotateZ(Math.PI / 2), mat('choco'), N)); stick.castShadow = stick.receiveShadow = true; stick.frustumCulled = false; g.add(stick); const ends = dynamic(new THREE.InstancedMesh(new THREE.SphereGeometry(0.0105, 16, 10).scale(0.45, 1, 1), mat('choco'), 2)); ends.castShadow = true; ends.frustumCulled = false; g.add(ends); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1);
  // bend — угол между соседними звеньями; середина стоит на месте
  const set = (y, bend, roll = 0) => { for (const s of [-1, 1]) { let x = X, yy = y, a = roll * s; for (let i = 0; i <= (N - 1) / 2; i++) { if (i) { a -= bend; x += s * Math.cos(a) * L; yy += Math.sin(a) * L; } if (i || s > 0) stick.setMatrixAt((N - 1) / 2 + s * i, M.compose(P.set(x, yy, 0.045), Q.setFromAxisAngle(Z, a * s), S)); } ends.setMatrixAt(s > 0 ? 1 : 0, M.compose(P.set(x + s * Math.cos(a) * L * 0.65, yy + Math.sin(a) * L * 0.65, 0.045), Q.setFromAxisAngle(Z, a * s), S)); } stick.instanceMatrix.needsUpdate = ends.instanceMatrix.needsUpdate = true; }; set(0.16, 0);
  sign(0.155, -0.02, -0.2);
  return { async run() {
    await tween(0.5, k => set(0.16 + (PY - 0.16) * k, 0), ease.bounce); play('click'); let n = 0; const target = -dev * Math.PI / 180;
    await tween(3.1, k => { const a = target * Math.min(1, k * 1.5) + Math.sin(k * 26) * 0.95 * Math.exp(-3.4 * k) * (1 - k); piv.rotation.z = a; if (T === 0) set(PY, 0.055 * k * k + 0.004 * Math.sin(k * 60) * k); if (Math.floor(k * 16) > n) { n++; show(num(Math.abs(a * 180 / Math.PI)) + '°'); play('tick', { rate: 1 + k * 0.4, gain: 0.6 }); } }, ease.linear); if (!alive()) return ''; piv.rotation.z = target; const d = num(Math.abs(dev));
    if (T === 0) { play('boing'); show(d + '° ЛЕВО', 0); await tween(1, k => { set(PY + 0.012 * Math.sin(Math.min(1, k * 2) * Math.PI), 0.055 + 0.13 * k); piv.rotation.z = target + 0.08 * Math.sin(k * 60) * (1 - k); }, ease.elastic); play('fail'); await wait(0.8); return rng.pick([`Отклонение ${d}°. Это уже не палочка, это подкова`, `Отклонение ${d}° влево. Палочка поникла от вопросов`]); }
    show(d + '°', T); play(T === 2 ? 'ding' : 'beep'); if (T === 2) for (let i = 0; i < 14; i++) fx.puff(X + rng.float(-0.08, 0.08), PY + 0.012, 0.05, rng.float(-0.03, 0.03), rng.float(0.04, 0.12), 0.01, 0.012, 0.003, rng.float(0.8, 1.5), '#ffcf6a'); await wait(1.2);
    return T === 2 ? rng.pick([`Отклонение ${d}°. Линейка попросила автограф`, `Отклонение ${d}°. Прямее только приказ директора`]) : rng.pick([`Отклонение ${d}°. С наклоном головы — ровно`, `Отклонение ${d}°. Почти прямая, если не всматриваться`]);
  } };
}
