// Тест настройщика: мини-робот раскладывает правую и левую палочки по ящикам.
import * as THREE from 'three';
import { box, canvasMat, card, cyl, dynamic, group, mesh, sphere, tube } from '../core/kit.js';
import { mat } from './mats.js';
import { drawTwipsLabel } from './textures/labels.js';
import { pct, tone } from './tests-food.js';

const DELA = '"Dela Gothic One", sans-serif', TAU = Math.PI * 2;
export function robot({ g, fx, rng, score, keep, show, sign, dyn, play, tween, wait, ease, alive }) {
  const T = tone(score), BX = 0.155;
  // Ящики: правый справа от игрока
  const signs = keep(canvasMat(256, 128, (c, w) => { for (const [i, t, bg] of [[0, 'ЛЕВЫЕ', '#3f7d6d'], [1, 'ПРАВЫЕ', '#c5281f']]) { c.fillStyle = bg; c.fillRect(0, i * 64, w, 64); c.strokeStyle = '#fff3d6'; c.lineWidth = 4; c.strokeRect(5, i * 64 + 5, w - 10, 54); c.fillStyle = '#fff3d6'; c.font = `36px ${DELA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, i * 64 + 34); } }));
  for (const s of [-1, 1]) { const b = group({ pos: [s * BX, 0, 0.012], parent: g }), W = 0.108, D = 0.075, H = 0.034; box(W, 0.003, D, mat('wood_dark'), { r: 0.001, pos: [0, 0.0015, 0], parent: b }); for (const q of [-1, 1]) { box(W, H, 0.004, mat('wood_light'), { r: 0.0015, pos: [0, H / 2, q * D / 2], parent: b }); box(0.004, H, D, mat('wood_light'), { r: 0.0015, pos: [q * W / 2, H / 2, 0], parent: b }); } const c = card(0.094, 0.0235, signs, { pos: [0, H / 2, D / 2 + 0.0025], parent: b }), uv = c.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) / 2 + (s < 0 ? 0.5 : 0)); }
  // Батончики в обёртках: красная — наша, мятная — конкурент
  const bar = (side, x) => { const o = group({ pos: [x, 0.0075, 0.075], parent: g }), t = document.createElement('canvas'); t.width = 256; t.height = 84; box(0.074, 0.014, 0.022, mat(side === 'right' ? 'wrapper_red' : 'enamel_mint'), { r: 0.005, parent: o }); card(0.076, 0.024, keep(canvasMat(256, 84, (c, w, h) => drawTwipsLabel(c, w, h, { side }), { roughness: 0.45 })), { pos: [0, 0.0074, 0], rot: [-Math.PI / 2, 0, 0], parent: o }); return dyn(o); };
  const right = bar('right', 0.045), left = bar('left', -0.045);
  // Робот на поворотном круге, лицом к игроку
  cyl(0.036, 0.04, 0.01, mat('metal_dark'), { pos: [0, 0.005, -0.03], parent: g }); const bot = dynamic(group({ pos: [0, 0.01, -0.03], parent: g })), body = group({ parent: bot });
  cyl(0.017, 0.028, 0.014, mat('metal_dark'), { pos: [0, 0.007, 0], parent: body }); box(0.052, 0.046, 0.04, mat('enamel_mint'), { r: 0.012, seg: 4, pos: [0, 0.036, 0], parent: body }); box(0.03, 0.018, 0.003, mat('enamel_cream'), { r: 0.001, pos: [0, 0.037, 0.0205], parent: body }); for (let i = 0; i < 3; i++) sphere(0.0032, mat(['plastic_red', 'caramel', 'leaf'][i]), { seg: 8, rings: 6, pos: [(i - 1) * 0.009, 0.037, 0.0225], parent: body, cast: false }); cyl(0.008, 0.008, 0.008, mat('metal_dark'), { pos: [0, 0.062, 0], parent: body }); for (const s of [-1, 1]) sphere(0.0095, mat('metal_dark'), { seg: 14, rings: 10, pos: [s * 0.029, 0.046, 0], parent: body }); cyl(0.0025, 0.0025, 0.026, mat('chrome'), { pos: [-0.029, 0.03, 0], parent: body, seg: 8 }); sphere(0.007, mat('plastic_red'), { pos: [-0.029, 0.016, 0], seg: 12, parent: body });
  const head = dynamic(group({ pos: [0, 0.066, 0], parent: bot })), hb = group({ parent: head }); box(0.046, 0.032, 0.034, mat('enamel_cream'), { r: 0.011, seg: 4, pos: [0, 0.016, 0], parent: hb }); box(0.037, 0.018, 0.004, mat('plastic_black'), { r: 0.002, pos: [0, 0.0175, 0.0165], parent: hb }); cyl(0.0012, 0.0012, 0.02, mat('metal_dark'), { pos: [0, 0.041, 0], parent: hb, seg: 6 }); sphere(0.0048, mat('plastic_red'), { pos: [0, 0.052, 0], seg: 12, parent: hb }); for (const s of [-1, 1]) cyl(0.006, 0.006, 0.005, mat('metal_dark'), { pos: [s * 0.0245, 0.017, 0], rot: [0, 0, Math.PI / 2], parent: hb, seg: 14 });
  const eye = keep(new THREE.MeshBasicMaterial({ color: '#8ff0c8' })), eyes = dynamic(group({ pos: [0, 0.018, 0.0195], parent: head })); for (const s of [-1, 1]) mesh(new THREE.CircleGeometry(0.0046, 16), eye, { pos: [s * 0.0092, 0, 0], parent: eyes, cast: false }); dyn(eyes); dyn(hb); dyn(body);
  const arm = dynamic(group({ pos: [0.029, 0.046, 0], parent: bot })); tube([[0, 0, 0], [0.004, 0.008, 0.028], [-0.006, 0.004, 0.056], [-0.018, -0.004, 0.078]], 0.0045, mat('chrome'), { parent: arm, seg: 8 }); for (const s of [-1, 1]) tube([[-0.02, -0.004, 0.078], [-0.022 + s * 0.013, -0.01, 0.081], [-0.022 + s * 0.012, -0.022, 0.082]], 0.0032, mat('metal_dark'), { parent: arm, seg: 6 }); dyn(arm); const grip = new THREE.Vector3(-0.021, -0.026, 0.081), v = new THREE.Vector3(); arm.rotation.x = -0.5;
  let held = null, blink = 1.5, spark = 0, sad = false; const turn = async (a, d) => { play('robot', { rate: 0.9 + rng.next() * 0.3 }); const a0 = bot.rotation.y; await tween(d, k => { bot.rotation.y = a0 + (a - a0) * k; }, ease.inOut); };
  const grab = async o => { await turn(Math.atan2(o.position.x - 0.008, o.position.z + 0.03) , 0.32); const a = arm.rotation.x; await tween(0.22, k => { arm.rotation.x = a + (0.22 - a) * k; }); play('click'); held = o; await tween(0.24, k => { arm.rotation.x = 0.22 - 0.8 * k; }); };
  const drop = async (o, s, hi = 0.02, dx = 0) => { held = null; const p = o.position.clone(), q = o.rotation.y, tx = s * BX + dx, y1 = 0.012 + (o.userData.up ?? 0); play('whoosh', { gain: 0.6 }); await tween(0.42, k => { o.position.set(p.x + (tx - p.x) * k, p.y + (y1 - p.y) * k * k + hi * 4 * k * (1 - k), p.z + (0.012 - p.z) * k); o.rotation.y = q * (1 - k) + dx * 4; if (hi > 0.05) o.rotation.x = TAU * k; }, ease.linear); o.rotation.x = 0; play('pop'); };
  return {
    update(dt, t) {
      if (held) { bot.updateMatrixWorld(); v.copy(grip); arm.localToWorld(v); g.worldToLocal(v); held.position.copy(v); held.rotation.y = bot.rotation.y; }
      blink -= dt; eyes.scale.y = blink < 0.09 ? 0.12 : 1; if (blink < 0) blink = rng.float(0.7, 2.2); head.rotation.z = sad ? 0.3 : Math.sin(t * 3) * 0.05;
      if (spark > 0 && rng.next() < spark) { fx.puff(rng.float(-0.03, 0.03), rng.float(0.05, 0.12), -0.02, rng.float(-0.35, 0.35), rng.float(0, 0.35), rng.float(-0.1, 0.3), 0.022, 0.003, 0.4, rng.chance(0.5) ? '#ffd23a' : '#7fd0ff'); }
    },
    async run() {
      const bad = T === 0; await wait(0.15); await grab(right); if (!alive()) return '';
      if (bad) { show('Э-Э-Э…', 1); eye.color.set('#ffc23a'); await turn(1.1, 0.3); await turn(-0.7, 0.3); await turn(0.6, 0.25); await turn(-1.15, 0.25); eye.color.set('#ff4a30'); await drop(right, -1, 0.09); play('buzz'); show('ОШИБКА', 0); }
      else { if (T === 1) { eye.color.set('#ffc23a'); await turn(-0.6, 0.4); show('ИЛИ НЕТ?', 1); play('beep'); await wait(0.25); } await turn(1.3, 0.4); eye.color.set('#8ff0c8'); await drop(right, 1, 0.02, T === 1 ? 0.012 : 0); play('ding'); show('ПРАВАЯ: ДА', 2); }
      if (!alive()) return '';
      if (bad) {
        spark = 0.9; play('alarm'); const a0 = bot.rotation.y; let n = 0; await tween(1.8, k => { bot.rotation.y = a0 + TAU * 3 * k * k; arm.rotation.x = -0.6 - 1.4 * k; head.rotation.y = -TAU * 2 * k; if (k > n) { n += 0.3; play('buzz', { rate: 0.8 + k * 0.6 }); } }, ease.linear); spark = 0.12; sad = true; play('fail'); for (let i = 0; i < 8; i++) fx.puff(rng.float(-0.02, 0.02), 0.11, -0.03, rng.float(-0.02, 0.02), rng.float(0.05, 0.1), 0, 0.03, 0.1, 1.6, '#3a3532'); show('СБОЙ', 0);
        const b0 = bot.rotation.y; await tween(0.6, k => { bot.rotation.x = 0.16 * k; arm.rotation.x = -2 + 2.4 * k; bot.rotation.y = b0 + (TAU * Math.round(b0 / TAU) - b0) * k; head.rotation.x = 0.3 * k; }, ease.bounce); await wait(0.8); return rng.pick([`Точность ${pct(score)} %. Робот просится в отпуск`, `Точность ${pct(score)} %. Робот перешёл на сторону левых`]);
      }
      await grab(left); if (T === 1) { eye.color.set('#ffc23a'); await turn(0.5, 0.3); await wait(0.15); } await turn(-1.1, 0.4); eye.color.set('#8ff0c8'); await drop(left, -1, 0.02, T === 1 ? -0.01 : 0); show(pct(score) + ' %', T); play(T === 2 ? 'fanfare' : 'pop'); await turn(0, 0.3);
      await tween(0.8, k => { bot.position.y = 0.01 + (T === 2 ? 0.02 : 0.005) * Math.abs(Math.sin(k * TAU)); arm.rotation.x = -0.6 - (T === 2 ? 1.2 * Math.sin(k * Math.PI) : 0); }, ease.linear); if (T === 2) for (let i = 0; i < 14; i++) fx.puff(rng.float(-0.05, 0.05), 0.1, 0, rng.float(-0.05, 0.05), rng.float(0.03, 0.12), 0.02, 0.013, 0.003, rng.float(0.7, 1.3), '#ffcf6a');
      return T === 2 ? rng.pick([`Точность ${pct(score)} %. Робот впервые сказал «спасибо»`, `Точность ${pct(score)} %. Робот предложил дружбу и прошивку`]) : rng.pick([`Точность ${pct(score)} %. Робот думает, но с акцентом`, `Точность ${pct(score)} %. Рассортировал и сразу усомнился`]);
    },
  };
}
