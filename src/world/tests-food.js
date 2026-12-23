// Тесты «на съедобном»: топильщик, дегустатор, проверяльщик сыпучести вафли.
import * as THREE from 'three';
import { box, canvasMat, card, cyl, dynamic, group, lathe, mesh, sphere, tube } from '../core/kit.js';
import { mat } from './mats.js';

const DELA = '"Dela Gothic One", sans-serif', GOLOS = '"Golos Text", sans-serif', TAU = Math.PI * 2;
export const tone = s => (s >= 0.65 ? 2 : s >= 0.4 ? 1 : 0);
export const pct = s => Math.round(s * 100);
const num = (v, d = 1) => v.toFixed(d).replace('.', ',');

/** Котелок: тает ровно, комками или убегает пеной. */
export function melter({ g, fx, rng, score, keep, show, sign, dyn, play, tween, wait, to, ease, alive }) {
  const T = tone(score), X = -0.03, RIM = 0.118, fire = group({ pos: [X, 0, 0], parent: g });
  lathe([[0.001, 0], [0.056, 0], [0.058, 0.006], [0.05, 0.016], [0.03, 0.02], [0.028, 0.028], [0.001, 0.028]], mat('metal_dark'), { parent: fire }); cyl(0.009, 0.009, 0.012, mat('plastic_red'), { rot: [Math.PI / 2, 0, 0], pos: [0.02, 0.011, 0.058], parent: fire });
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; tube([[Math.cos(a) * 0.052, 0.008, Math.sin(a) * 0.052], [Math.cos(a) * 0.057, 0.03, Math.sin(a) * 0.057], [Math.cos(a) * 0.05, 0.049, Math.sin(a) * 0.05], [Math.cos(a) * 0.02, 0.05, Math.sin(a) * 0.02]], 0.0025, mat('metal_dark'), { parent: fire, seg: 6 }); }
  const fm = keep(new THREE.MeshBasicMaterial({ color: '#4aa3ff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })), flames = dynamic(new THREE.InstancedMesh(new THREE.ConeGeometry(0.0065, 0.026, 8, 1, true).translate(0, 0.013, 0), fm, 10)); flames.frustumCulled = false; fire.add(flames);
  const pot = group({ pos: [X, 0.052, 0], parent: g }); lathe([[0.001, 0], [0.044, 0], [0.056, 0.008], [0.062, 0.03], [0.061, 0.062], [0.066, 0.066], [0.064, 0.069], [0.057, 0.064], [0.057, 0.03], [0.05, 0.01], [0.001, 0.005]], mat('brass'), { parent: pot, seg: 40 });
  for (const s of [-1, 1]) tube([[s * 0.06, 0.05, -0.014], [s * 0.078, 0.053, -0.01], [s * 0.078, 0.053, 0.01], [s * 0.06, 0.05, 0.014]], 0.0035, mat('wood_dark'), { parent: pot }); dyn(pot);
  const choc = dynamic(group({ pos: [0, 0.03, 0], parent: pot })); cyl(0.0565, 0.0565, 0.002, mat('choco'), { seg: 36, parent: choc, cast: false }); const sw = []; for (let i = 0; i < 46; i++) { const a = i * 0.36, r = 0.004 + i * 0.00102; sw.push([Math.cos(a) * r, 0.0006, Math.sin(a) * r]); } tube(sw, 0.0022, mat('choco_dark'), { steps: 130, seg: 6, parent: choc, scale: [1, 0.5, 1], cast: false }); choc.scale.setScalar(0.8);
  const lumps = [0, 1, 2, 3, 4].map(i => { const a = i * TAU / 5, m = box(0.03, 0.018, 0.022, mat('choco'), { r: 0.004, pos: [Math.cos(a) * 0.028, 0.044 + (i % 2) * 0.008, Math.sin(a) * 0.028], rot: [i, i * 1.3, i * 0.7], parent: pot }); return dynamic(m); });
  const spoon = dynamic(group({ pos: [0.02, 0.03, 0], rot: [0, 0, -0.32], parent: pot })); cyl(0.0035, 0.004, 0.15, mat('wood_light'), { pos: [0, 0.075, 0], parent: spoon, seg: 10 }); sphere(0.013, mat('wood_light'), { pos: [0, 0.002, 0], scale: [1, 1.2, 0.45], parent: spoon, seg: 14 }); dyn(spoon);
  // Градусник
  const th = group({ pos: [-0.17, 0, -0.01], rot: [0, 0.2, 0], parent: g }); box(0.05, 0.008, 0.035, mat('wood_dark'), { r: 0.003, pos: [0, 0.004, 0], parent: th }); const back = group({ pos: [0, 0.07, 0], rot: [-0.14, 0, 0], parent: th }); box(0.042, 0.126, 0.006, mat('wood_light'), { r: 0.003, parent: back });
  card(0.036, 0.118, keep(canvasMat(110, 360, (c, w, h) => { c.fillStyle = '#f6ead0'; c.fillRect(0, 0, w, h); c.fillStyle = '#e4a095'; c.fillRect(0, 40, w, 80); c.fillStyle = '#a9d3b0'; c.fillRect(0, 120, w, 90); c.fillStyle = '#35190e'; c.font = `600 22px ${GOLOS}`; for (let i = 0; i < 13; i++) c.fillRect(0, 40 + i * 22, i % 3 ? 14 : 26, 3); c.fillText('АЙ', 74, 84); c.fillText('ОК', 74, 172); c.textAlign = 'center'; c.fillText('°C', 86, 340); })), { pos: [0, 0, 0.0035], parent: back });
  sphere(0.0085, mat('plastic_red'), { pos: [0, -0.046, 0.006], parent: back, seg: 14 }); const red = dynamic(cyl(0.0035, 0.0035, 1, mat('plastic_red'), { pos: [0, -0.045, 0.006], parent: back, cast: false, seg: 10 })); red.geometry.translate(0, 0.5, 0); const setT = k => { red.scale.y = 0.012 + 0.09 * k; }; setT(0.1);
  sign(0.155, -0.035, -0.15);
  // Пена: шары лезут через край и сползают на поднос
  const NF = 64, foam = dynamic(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), mat('choco'), NF)); foam.castShadow = true; foam.frustumCulled = false; foam.visible = false; g.add(foam); const f = Array.from({ length: NF }, (_, i) => ({ a: rng.float(0, TAU), r: Math.sqrt(rng.next()), s: rng.float(0.011, 0.021), d: i / NF, out: i % 2 === 0 })), M = new THREE.Matrix4();
  const setFoam = k => { foam.visible = k > 0.01; f.forEach((p, i) => { const q = Math.min(1, Math.max(0, (k * 1.6 - p.d * 0.6))), s = p.s * Math.min(1, q * 4) * (0.9 + 0.1 * Math.sin(k * 30 + i)); let r = p.r * 0.05, y = 0.05 + 0.034 * q + 0.022 * (1 - p.r) * q; if (p.out && q > 0.35) { const o = (q - 0.35) / 0.65, over = Math.min(1, o * 3); r = 0.05 + 0.022 * over + 0.03 * Math.max(0, o - 0.75) * 4 * p.r; y = 0.085 + 0.045 * (1 - over) - o * 0.12 * (0.35 + 0.65 * p.r); y = Math.max(y, -0.05 + s * 0.5); } M.makeScale(s, s * 0.85, s).setPosition(X + Math.cos(p.a) * r, 0.052 + y, Math.sin(p.a) * r); foam.setMatrixAt(i, M); }); foam.instanceMatrix.needsUpdate = true; };
  let heat = 0, stir = 0, bub = 0, smoke = 0, burst = 0, ph = 0; const fh = new THREE.Color(), A = new THREE.Color('#3f97ff'), B = new THREE.Color('#ff8a2a');
  return {
    update(dt, t) {
      const h = 0.25 + heat; for (let i = 0; i < 10; i++) { const a = i * TAU / 10, w = h * (0.8 + 0.25 * Math.sin(t * 19 + i * 2.1)); M.makeScale(0.8 + h * 0.4, w, 0.8 + h * 0.4).setPosition(Math.cos(a) * 0.032, 0.026, Math.sin(a) * 0.032); flames.setMatrixAt(i, M); } flames.instanceMatrix.needsUpdate = true; fm.color.copy(fh.lerpColors(A, B, Math.min(1, burst)));
      if (stir) { ph += dt * 3.4 * stir; spoon.position.x = Math.cos(ph) * 0.026; spoon.position.z = Math.sin(ph) * 0.026; spoon.rotation.set(Math.sin(ph) * 0.3, 0, -0.3 * Math.cos(ph) - 0.05); choc.rotation.y = -ph * 0.6; }
      if (bub && (smoke -= dt) < 0) { smoke = burst > 0.5 ? 0.05 : 0.22; const a = rng.float(0, TAU); fx.puff(X + Math.cos(a) * 0.03, RIM + 0.02, Math.sin(a) * 0.03, 0, 0.08 + 0.1 * burst, 0, 0.02, 0.07 + 0.06 * burst, 1.2, burst > 0.5 ? '#3a3532' : '#4a4036'); if (burst > 0.5) fx.puff(X + Math.cos(a) * 0.065, 0.045, Math.sin(a) * 0.065, Math.cos(a) * 0.03, 0.16, Math.sin(a) * 0.03, 0.05, 0.01, 0.5, rng.chance(0.5) ? '#ff7a1c' : '#ffc044'); }
    },
    async run() {
      heat = 0.55; stir = 1; bub = 1; play('sizzle'); const goal = T === 2 ? 0.62 : T === 1 ? 0.5 : 1.12;
      await tween(2.7, k => { setT(0.1 + (goal - 0.1) * k); show(num(24 + 38 * k * goal, 0) + ' °C'); choc.position.y = 0.03 + 0.021 * k; choc.scale.setScalar(0.8 + 0.2 * k); lumps.forEach((l, i) => { const q = Math.min(1, Math.max(0, k * 1.5 - i * 0.1)) * (T === 1 && i % 2 ? 0.35 : 1); l.scale.setScalar(Math.max(0.001, 1 - q)); l.position.y = 0.05 - 0.004 * q; }); if (!T) burst = Math.max(0, k * 2 - 1.2); }, ease.linear); if (!alive()) return '';
      if (T === 0) {
        stir = 2.4; play('alarm'); let s = 0; await tween(2.2, k => { setFoam(k); heat = 0.55 + 1.6 * k; burst = 0.8 + 0.4 * k; pot.position.x = X + Math.sin(k * 90) * 0.0016; pot.rotation.z = Math.sin(k * 70) * 0.02; if (k > s) { s += 0.34; play('sizzle', { rate: 1.3 }); } }, ease.linear);
        stir = 0; play('fail'); show('УБЕЖАЛ', 0); heat = 0.15; burst = 0.4; await wait(0.8); return rng.pick([`Плавность ${pct(score)} %. Шоколад ушёл сам, без заявления`, `Плавность ${pct(score)} %. Котёл просит больше не звонить`]);
      }
      stir = 0; heat = 0.2; const p0 = spoon.position.clone(), r0 = spoon.rotation.z;
      const rib = dynamic(cyl(0.003, 0.0045, 1, mat('choco_wet'), { seg: 10, parent: pot })); rib.geometry.translate(0, 0.5, 0); await tween(0.8, k => { spoon.position.set(p0.x * (1 - k), 0.03 + 0.075 * k, p0.z * (1 - k)); spoon.rotation.z = r0 + (-0.9 - r0) * k; rib.position.set(0, choc.position.y, 0); rib.scale.set(1.1 - 0.4 * k, Math.max(0.001, spoon.position.y - choc.position.y), 1.1 - 0.4 * k); });
      play('drip'); show(pct(score) + ' %', T); if (T === 2) { play('ding'); for (let i = 0; i < 14; i++) fx.puff(X + rng.float(-0.05, 0.05), RIM, rng.float(-0.04, 0.04), rng.float(-0.03, 0.03), rng.float(0.05, 0.14), 0, 0.012, 0.003, rng.float(0.8, 1.6), '#ffcf6a'); } else play('pop');
      await tween(1.2, k => { rib.scale.x = rib.scale.z = 0.7 - 0.45 * k; choc.rotation.y -= 0.01; }, ease.linear);
      return T === 2 ? rng.pick([`Плавность ${pct(score)} %. Котёл доволен`, `Плавность ${pct(score)} %. В шоколаде видно своё отражение`]) : rng.pick([`Плавность ${pct(score)} %. Комки назвали «авторской задумкой»`, `Плавность ${pct(score)} %. Местами шоколад, местами щебень`]);
    },
  };
}

/** Заводная челюсть пробует три палочки. */
export function taster({ g, fx, rng, score, keep, show, sign, dyn, play, tween, wait, ease, alive }) {
  const T = tone(score), XS = [0.105, -0.025, -0.155], N = 5, L = 0.018, bad = T === 0 ? 2 : -1, marks = [], text = ['?', '?', '?'], M = new THREE.Matrix4(), O = new THREE.Object3D();
  // Кусочки всех палочек — инстансы: шоколад, вафельная сердцевина, фольга
  const inst = (src, n) => { const m = dynamic(new THREE.InstancedMesh(src.geometry, src.material, n)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; };
  const shell = inst(box(L - 0.0006, 0.021, 0.023, mat('choco'), { r: 0.004 }), 15), core = inst(box(L + 0.0012, 0.013, 0.0155, mat('wafer'), { r: 0.001 }), 15), foil = inst(box(L + 0.0004, 0.022, 0.024, mat('foil_gold'), { r: 0.004 }), 5); foil.visible = bad >= 0;
  const putSeg = (i, j, on, squash = 1) => { O.position.set(XS[i] + (N - 1) / 2 * L - j * L, 0.017, 0.032); O.rotation.x = i === bad ? j * 0.13 : 0; O.scale.set(1, squash, 1 / squash); O.updateMatrix(); const z = M.makeScale(0, 0, 0), k = i * N + j; if (i === bad) { foil.setMatrixAt(j, O.matrix); shell.setMatrixAt(k, z); core.setMatrixAt(k, z); } else { shell.setMatrixAt(k, on ? O.matrix : z); core.setMatrixAt(k, on ? O.matrix : z); } for (const m of [shell, core, foil]) m.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < 3; i++) for (let j = 0; j < N; j++) putSeg(i, j, true);
  for (let i = 0; i < 3; i++) {
    const p = group({ pos: [XS[i], 0, 0.032], parent: g }); lathe([[0.001, 0], [0.028, 0], [0.034, 0.003], [0.052, 0.009], [0.053, 0.011], [0.034, 0.006], [0.001, 0.005]], mat('enamel_cream'), { parent: p, seg: 36, scale: [1.08, 1, 0.78] }); mesh(new THREE.TorusGeometry(0.0525, 0.0018, 8, 44), mat('plastic_red'), { pos: [0, 0.0105, 0], rot: [Math.PI / 2, 0, 0], scale: [1.08, 0.78, 1], parent: p });
    const m = keep(canvasMat(128, 96, (c, w, h) => { const v = text[i], n = parseFloat(v.replace(',', '.')) || 0; c.fillStyle = '#f6ead0'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = v === '?' ? '#35190e' : n < 5 ? '#b8281e' : n < 7.5 ? '#b9771c' : '#2f7a4c'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); c.font = `48px ${DELA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v, w / 2, h / 2 + 3); }));
    const f = dynamic(group({ pos: [XS[i], 0.05, -0.032], rot: [-0.2, 0, 0], parent: g })); box(0.062, 0.046, 0.003, mat('wood_dark'), { r: 0.001, parent: f }); card(0.057, 0.0425, m, { pos: [0, 0, 0.0018], parent: f }); box(0.004, 0.03, 0.004, mat('brass'), { r: 0.001, pos: [XS[i], 0.014, -0.034], parent: g }); marks.push({ m, f });
  }
  // Челюсть: дёсны-подковы и зубы, пасть смотрит влево
  const jaw = dynamic(group({ pos: [0.2, 0.02, 0.032], parent: g })), low = group({ parent: jaw }), up = group({ pos: [0.018, 0.002, 0], parent: jaw });
  for (const [par, ox, s] of [[low, 0, 1], [up, -0.018, -1]]) {
    const arc = []; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i / 12 * Math.PI; arc.push([ox + Math.cos(a) * 0.022 + 0.006, -0.009 * s, Math.sin(a) * 0.019]); } arc.unshift([ox + 0.024, -0.009 * s, 0.019]); arc.push([ox + 0.024, -0.009 * s, -0.019]);
    tube(arc, 0.0065, mat('plastic_red'), { parent: par, steps: 40, seg: 10 }); for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + (i + 0.5) / 9 * Math.PI; box(0.0062, 0.0105, 0.0075, mat('ceramic_white'), { r: 0.002, pos: [ox + Math.cos(a) * 0.022 + 0.006, -0.0015 * s, Math.sin(a) * 0.019], rot: [0, -a, 0], parent: par }); }
  }
  box(0.016, 0.02, 0.03, mat('plastic_red'), { r: 0.005, pos: [0.022, -0.003, 0], parent: low }); const key = dynamic(group({ pos: [0.032, 0, 0], parent: low })); for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.0055, 0.0018, 6, 14), mat('brass'), { pos: [0.007, s * 0.006, 0], parent: key }); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.0085, 16, 12), mat('ceramic_white'), { pos: [-0.012, 0.018, s * 0.009], parent: up }); for (const s of [-1, 1]) sphere(0.0042, mat('plastic_black'), { seg: 10, rings: 8, pos: [-0.0185, 0.0195, s * 0.009], parent: up }); dyn(low); dyn(up); dyn(key);
  const bite = k => { up.rotation.z = -0.62 * k; low.rotation.z = 0.16 * k; }; bite(0.4); let spin = 0;
  return {
    update(dt) { key.rotation.x += dt * spin; },
    async run() {
      spin = 9; let last = 0.2; const sum = [];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < N; j++) {
          const x = XS[i] + (N - 1) / 2 * L - j * L + 0.016, x0 = last; await tween(j ? 0.1 : 0.3, k => { jaw.position.x = x0 + (x - x0) * k; jaw.position.y = 0.022 + (j ? 0.004 : 0.03) * Math.sin(k * Math.PI); bite(k); }, ease.linear); last = x; if (!alive()) return '';
          await tween(0.09, k => bite(1 - k), ease.in); if (i === bad) { play('crumble', { rate: 1.8 }); if (j === 1) break; putSeg(i, j, true, 0.7); continue; }
          play('crunch', { rate: 0.95 + j * 0.05, gain: 0.8 }); putSeg(i, j, false); for (let n = 0; n < 5; n++) fx.bit(x - 0.02, 0.03, 0.032 + rng.float(-0.01, 0.01), rng.float(-0.12, 0.06), rng.float(0.05, 0.3), rng.float(-0.1, 0.14), rng.float(0.0016, 0.0036), rng.next(), 2.2, n % 2 ? '#6b3a20' : '#e0b169');
        }
        if (i === bad) {
          play('boing'); spin = 40; for (let n = 0; n < 16; n++) fx.bit(jaw.position.x - 0.015, 0.035, 0.032, rng.float(-0.35, 0.35), rng.float(0.2, 0.75), rng.float(-0.2, 0.3), 0.0045, rng.next(), 3, n % 3 ? '#fffaf0' : '#d8a640'); text[i] = 'ФУ'; marks[i].m.map.redraw(); show('ФОЛЬГА', 0);
          await tween(1.1, k => { jaw.position.x = last + 0.075 * k; jaw.position.y = 0.022 + 0.09 * Math.sin(Math.min(1, k * 1.2) * Math.PI) * (1 - k * 0.3); jaw.rotation.z = -TAU * k - 0.0; bite(1.6 - 0.4 * k); }, ease.linear); jaw.rotation.z = 0; spin = 0; play('fail'); await wait(0.9); return rng.pick([`Вкус ${pct(score)} %. Фольгу похвалил за хруст`, `Вкус ${pct(score)} %. Обёртка была «с нотками металла»`]);
        }
        const v = Math.min(10, Math.max(1, T === 2 ? 8.2 + score * 1.6 + rng.float(-0.4, 0.4) : 4 + score * 4 + rng.float(-0.8, 0.8))); sum.push(v); play('ding', { rate: 0.9 + i * 0.12 }); const mk = marks[i]; await tween(0.16, k => { mk.f.scale.x = Math.max(0.02, 1 - k); }); text[i] = v >= 9.95 ? '10' : num(v); mk.m.map.redraw(); tween(0.2, k => { mk.f.scale.x = 0.02 + 0.98 * k; }, ease.back);
      }
      const x0 = last; play(T === 2 ? 'fanfare' : 'pop'); await tween(0.9, k => { jaw.position.x = x0 + 0.02 * k; jaw.position.y = 0.022 + 0.03 * Math.abs(Math.sin(k * TAU)); bite(0.5 + 0.5 * Math.cos(k * 30)); }, ease.linear); spin = 0; bite(0.5);
      const avg = num(sum.reduce((a, b) => a + b, 0) / 3); return T === 2 ? rng.pick([`Средний балл ${avg}. Язык застрахован заводом`, `Средний балл ${avg}. Отличил понедельничный шоколад от вторничного`]) : rng.pick([`Средний балл ${avg}. Сказал «ничего так» и попросил ещё`, `Средний балл ${avg}. Вафлю принял за начинку`]);
    },
  };
}

/** Сито, вафля и мерный стакан. */
export function sifter({ g, fx, rng, score, keep, show, sign, dyn, play, tween, wait, to, ease, alive }) {
  const T = tone(score), X = -0.075, Y = 0.112, R = 0.055;
  // Штатив
  box(0.13, 0.008, 0.1, mat('wood_dark'), { r: 0.003, pos: [X, 0.004, 0], parent: g }); for (const s of [-1, 1]) { cyl(0.0035, 0.0035, 0.12, mat('brass'), { pos: [X + s * 0.066, 0.06, -0.028], parent: g, seg: 10 }); sphere(0.0055, mat('brass'), { pos: [X + s * 0.066, 0.122, -0.028], parent: g, seg: 12 }); }
  const sieve = group({ pos: [X, Y, 0], parent: g }); mesh(new THREE.CylinderGeometry(R, R * 0.96, 0.02, 36, 1, true), mat('wood_light'), { parent: sieve }); mesh(new THREE.CylinderGeometry(R - 0.004, R * 0.96 - 0.004, 0.02, 36, 1, true).scale(-1, 1, 1), mat('wood_light'), { parent: sieve, cast: false }); for (const y of [-0.01, 0.01]) mesh(new THREE.TorusGeometry(R - 0.002, 0.0026, 8, 40), mat('wood_light'), { pos: [0, y, 0], rot: [Math.PI / 2, 0, 0], parent: sieve }); for (const s of [-1, 1]) cyl(0.003, 0.003, 0.03, mat('brass'), { pos: [s * 0.06, 0, -0.026], rot: [0, 0, Math.PI / 2], parent: sieve, seg: 8 });
  const net = keep(canvasMat(256, 256, (c, w) => { c.clearRect(0, 0, w, w); c.strokeStyle = '#8b7a58'; c.lineWidth = 3; for (let i = 0; i <= 22; i++) { const q = i * w / 22; c.beginPath(); c.moveTo(q, 0); c.lineTo(q, w); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); } }, { transparent: true, double: true, roughness: 0.5 })); mesh(new THREE.CircleGeometry(R - 0.003, 36), net, { rot: [-Math.PI / 2, 0, 0], pos: [0, -0.006, 0], parent: sieve, cast: false }); dyn(sieve);
  // Вафля: брусок с ромбами
  const wafer = dynamic(group({ pos: [0, 0.006, 0], parent: sieve })); box(0.068, 0.02, 0.05, mat('wafer'), { r: 0.003, pos: [0, 0.01, 0], parent: wafer }); for (let i = -2; i <= 2; i++) { box(0.0025, 0.003, 0.05, mat('wafer'), { r: 0.001, pos: [i * 0.0145, 0.021, 0], parent: wafer }); if (Math.abs(i) < 2) box(0.068, 0.003, 0.0025, mat('wafer'), { r: 0.001, pos: [0, 0.021, i * 0.0145], parent: wafer }); } box(0.066, 0.0035, 0.0508, mat('choco'), { r: 0.001, pos: [0, 0.01, 0], parent: wafer, cast: false }); dyn(wafer);
  // Стакан: стекло, риски и насыпь
  const GR = 0.036, GH = 0.072, glass = group({ pos: [X, 0.008, 0], parent: g }); mesh(new THREE.CylinderGeometry(GR, GR * 0.92, GH, 32, 1, true), mat('glass'), { pos: [0, GH / 2, 0], parent: glass, cast: false }); mesh(new THREE.TorusGeometry(GR, 0.0014, 8, 36), mat('ceramic_white'), { pos: [0, GH, 0], rot: [Math.PI / 2, 0, 0], parent: glass, cast: false }); cyl(GR * 0.95, GR * 0.98, 0.004, mat('ceramic_white'), { pos: [0, 0.002, 0], parent: glass });
  const marks = keep(canvasMat(256, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#b8281e'; c.font = `600 24px ${GOLOS}`; c.textBaseline = 'middle'; for (let i = 0; i <= 10; i++) { const y = h - 8 - i * (h - 20) / 10; c.fillRect(60, y - 1.5, i % 5 ? 26 : 50, 3.5); if (i % 5 === 0) c.fillText(String(i * 10), 116, y); } }, { transparent: true })); marks.depthWrite = false; mesh(new THREE.CylinderGeometry(GR + 0.0006, GR * 0.92 + 0.0006, GH - 0.008, 20, 1, true, -0.75, 1.5), marks, { pos: [0, GH / 2, 0], parent: glass, cast: false });
  const heap = dynamic(group({ pos: [X, 0.0125, 0], parent: g })), body = cyl(GR * 0.92, GR * 0.89, 1, mat('wafer'), { parent: heap, seg: 28 }); body.geometry.translate(0, 0.5, 0); const cap = mesh(new THREE.SphereGeometry(GR * 0.92, 28, 8, 0, TAU, 0, Math.PI / 2), mat('wafer'), { parent: heap }); const fill = k => { heap.visible = k > 0.003; body.scale.y = 0.055 * k + 0.0001; cap.position.y = 0.055 * k; cap.scale.y = 0.13 * Math.min(1, k * 3); }; fill(0); dynamic(body); dynamic(cap);
  sign(0.145, -0.035, -0.15);
  let shake = 0, rain = 0, acc = 0, lvl = 0;
  return {
    update(dt, t) {
      sieve.position.x = X + Math.sin(t * 41) * 0.0035 * shake; sieve.rotation.z = Math.sin(t * 33) * 0.03 * shake;
      if (rain) { acc += dt * rain; while (acc > 1) { acc--; const a = rng.float(0, TAU), r = Math.sqrt(rng.next()) * 0.026; fx.bit(X + Math.cos(a) * r, Y - 0.005, Math.sin(a) * r, 0, -0.05, 0, rng.float(0.0015, 0.0032), rng.next(), Math.sqrt(Math.max(0.02, (Y - 0.02 - lvl * 0.062) * 0.77)) - 0.02, rng.chance(0.25) ? '#c98f45' : '#ecc584'); } }
    },
    async run() {
      shake = 1; play('crumble'); const goal = T === 0 ? 0.03 : score; rain = T === 0 ? 7 : 110; let s = 0.28;
      await tween(T === 0 ? 2.1 : 3.1, k => { lvl = goal * k; fill(lvl); show(pct(lvl) + ' %'); if (T) { const q = 1 - k * (T === 2 ? 1 : 0.62); wafer.scale.set(0.35 + 0.65 * q, Math.max(0.001, q), 0.35 + 0.65 * q); wafer.rotation.y = Math.sin(k * 40) * 0.09; } else { wafer.position.y = 0.006 + 0.004 * Math.abs(Math.sin(k * 50)); wafer.rotation.y = k * 0.7; shake = 1 + k * 1.6; } if (k > s) { s += 0.28; play('crumble', { rate: 1 + k * 0.3 }); } }, ease.linear); if (!alive()) return ''; rain = 0;
      if (T === 0) {
        shake = 0; await wait(0.35); play('crumble', { rate: 0.6 }); g.attach(wafer); const p0 = wafer.position.clone(); play('whoosh'); await tween(0.75, k => { wafer.position.set(p0.x + 0.1 * k, p0.y + 0.05 * Math.sin(k * Math.PI) - (p0.y - 0.002) * k * k, p0.z + 0.052 * k); wafer.rotation.z = -TAU * k; }, ease.linear); wafer.rotation.set(0, 0.5, 0); play('fail'); for (let i = 0; i < 12; i++) fx.bit(wafer.position.x, 0.02, wafer.position.z, rng.float(-0.25, 0.25), rng.float(0.1, 0.4), rng.float(-0.2, 0.2), rng.float(0.002, 0.004), rng.next(), 2.6, '#e0b169');
        show('ГЛЫБА', 0); await tween(0.4, k => { wafer.scale.set(1 + 0.1 * (1 - k), 0.75 + 0.25 * k, 1 + 0.1 * (1 - k)); }, ease.elastic); await wait(0.9); return rng.pick([`Сыпучесть ${pct(score)} %. Вафля оказалась монолитом`, `Сыпучесть ${pct(score)} %. Глыбу передали в отдел фундаментов`]);
      }
      shake = 0; show(pct(score) + ' %', T); play(T === 2 ? 'ding' : 'pop'); if (T === 2) for (let i = 0; i < 12; i++) fx.puff(X + rng.float(-0.04, 0.04), 0.09, 0.03, rng.float(-0.03, 0.03), rng.float(0.04, 0.12), 0.01, 0.012, 0.003, rng.float(0.8, 1.5), '#ffcf6a'); await wait(1);
      return T === 2 ? rng.pick([`Сыпучесть ${pct(score)} %. Крошка к крошке`, `Сыпучесть ${pct(score)} %. Песочные часы завидуют`]) : rng.pick([`Сыпучесть ${pct(score)} %. Остаток доел комиссионно`, `Сыпучесть ${pct(score)} %. Сыплется, но с раздумьями`]);
    },
  };
}
