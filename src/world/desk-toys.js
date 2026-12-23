// Съедобное и бесполезное: какао, образцы, кактус, маятник, фото, правомер.
import * as THREE from 'three';
import { box, canvasMat, card, cyl, dynamic, group, lathe, mesh, sphere, tube } from '../core/kit.js';
import { model } from '../core/models.js';
import { mat } from './mats.js';
import { print, printBand } from './desk-print.js';
import { dyn, instanced, picker } from './desk-util.js';

const DELA = '"Dela Gothic One", sans-serif', GOLOS = '"Golos Text", sans-serif';

export function buildMug({ root, add, rng, fx }) {
  const g = group({ pos: [0.4, 0, -0.2], rot: [0, -0.35, 0], parent: root }); g.add(model('mug')); printBand('mug', 0.0432, 0.0432, 0.034, 2.3, { pos: [0, 0.05, 0], rot: [0, -0.15, 0], parent: g }); g.rotation.order = 'YXZ'; dyn(g);
  const cocoa = dynamic(cyl(1, 1, 0.002, mat('choco_wet'), { seg: 28, parent: g, cast: false })); let level = 3;
  const setLevel = k => { cocoa.position.y = 0.022 + 0.062 * k; cocoa.scale.set(0.031 + 0.003 * k, 1, 0.031 + 0.003 * k); cocoa.visible = k > 0.02; }; setLevel(1);
  const sips = picker(rng, ['Какао. 60 процентов удовольствия, 40 процентов отчётности.', 'М-м. Сварено из забракованных левых. Пусть искупают.', 'Горячо! Производственная травма языка, лёгкая.', 'Глоток вдохновения. Норма: три глотка на кандидата.', 'Усы из какао. Для солидности.']);
  const fills = picker(rng, ['Кружка наполнилась сама. Трубопровод «Цех — Кадры», 1974 год.', '[Долил|Долила] из служебного крана. Кран не спрашивает.', 'Автодолив. Лучшее изобретение завода после обеда.']);
  const home = g.position.clone(); let steam = 0;
  add('mug', 'Глотнуть какао', [0.12, 0.1, 0.1], [0.4, 0, -0.2], async ctx => {
    if (!level) { ctx.audio.play('drip'); ctx.say(fills()); await ctx.tween(1.3, k => setLevel(k)); level = 3; return; }
    await ctx.tween(0.55, k => { g.position.lerpVectors(home, SIP, k); g.rotation.x = 0.35 * k; }); ctx.audio.play('slurp'); const from = level / 3, till = --level / 3;
    await ctx.tween(0.6, k => { g.rotation.x = 0.35 + 0.5 * Math.sin(k * Math.PI); setLevel(from + (till - from) * k); }); await ctx.tween(0.5, k => { g.position.lerpVectors(SIP, home, k); g.rotation.x = 0.35 * (1 - k); }); ctx.audio.play('click'); ctx.say(sips());
  });
  const SIP = new THREE.Vector3(0.1, 0.37, 0.12);
  return { update(dt, t) { if ((steam -= dt) > 0 || !level) return; steam = 0.42; const p = g.position; fx.puff(p.x + Math.sin(t * 3) * 0.012, p.y + 0.095, p.z, Math.sin(t * 1.7) * 0.006, 0.045, 0.004, 0.022, 0.075, 2.3, '#4a4036'); } };
}

export function buildSamples({ root, add, rng, fx }) {
  const N = 6, g = group({ pos: [0.62, 0, -0.72], rot: [0, -0.12, 0], parent: root }), W = 0.25, D = 0.17;
  box(W, 0.008, D, mat('enamel_cream'), { r: 0.004, pos: [0, 0.004, 0], parent: g }); for (const s of [-1, 1]) { box(W, 0.02, 0.006, mat('enamel_cream'), { r: 0.003, pos: [0, 0.012, s * D / 2], parent: g }); box(0.006, 0.02, D, mat('enamel_cream'), { r: 0.003, pos: [s * W / 2, 0.012, 0], parent: g }); }
  box(W - 0.02, 0.001, D - 0.02, mat('foil_gold'), { r: 0, pos: [0, 0.0087, 0], parent: g, cast: false });
  for (const [x, z, a, y] of [[0.028, -0.055, 0.05, 0], [0.034, -0.004, -0.06, 0], [0.03, -0.03, 0.22, 0.025]]) { const w = model('twips_wrapped'); w.position.set(x, 0.009 + y, z); w.rotation.y = a; g.add(w); }
  const s = group({ pos: [0, 0.018, D / 2 + 0.012], rot: [-0.6, 0, 0], parent: g }); box(0.13, 0.034, 0.003, mat('wood_dark'), { r: 0.001, parent: s }); print('samples', 0.124, 0.031, { pos: [0, 0, 0.0017], parent: s });
  const whole = instanced('twips_stick', N, g), bitten = instanced('twips_bitten', N, g), state = new Uint8Array(N).fill(2), base = [], mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  // Правая стопка: два ряда палочек впереди, поперёк свёртков
  for (let i = 0; i < N; i++) base.push([-0.085 + (i % 3) * 0.024 + (i > 2 ? 0.004 : 0), 0.0092 + (i > 2 ? 0.0182 : 0), 0.004 + (i % 2) * 0.004, Math.PI / 2 + (i * 7 % 5 - 2) * 0.03]);
  const put = (i, dx = 0, dy = 0, dz = 0, tilt = 0, sc = 1) => { const [x, y, z, a] = base[i]; mx.compose(v.set(x + dx, y + dy, z + dz), q.setFromEuler(e.set(tilt, a, 0, 'YXZ')), one.setScalar(sc)); poses[i].copy(mx); whole.begin(); bitten.begin(); for (let k = 0; k < N; k++) if (state[k]) (state[k] === 2 ? whole : bitten).add(poses[k]); whole.end(); bitten.end(); };
  const poses = base.map(() => new THREE.Matrix4()); for (let i = 0; i < N; i++) put(i);
  const says = picker(rng, ['Хрусть. Проверка качества, пункт первый и единственный.', 'Правая. Чувствуется правый привкус.', 'Это не перекус, это входной контроль.', 'Одна палочка в день, и доктор завидует.', 'Надкус оформлю как рабочий момент.', 'Хруст: 74 децибела. Соседний кабинет завистливо притих.']);
  const refill = picker(rng, ['Лоток снова полон. Не спрашивайте кто. Я не спрашиваю.', 'Пополнение образцов. Где-то в цеху улыбнулся конвейер.', 'Палочки вернулись. Это называется «устойчивое снабжение».']);
  let idle = 0, busy = false;
  const fill = async ctx => { if (busy) return; busy = true; ctx.audio.play('pop'); for (let i = 0; i < N; i++) state[i] = 2; await ctx.tween(0.8, k => { for (let i = 0; i < N; i++) { const f = Math.min(1, Math.max(0, k * 2 - i * 0.18)); put(i, 0, 0.12 * (1 - f), 0, 0, 0.001 + ctx.ease.back(f)); } }, ctx.ease.linear); ctx.say(refill()); busy = false; };
  add('samples', 'Откусить образец', [0.12, 0.06, 0.16], [-0.06, 0, 0], async ctx => {
    if (busy) return; let i = -1; for (let k = N - 1; k >= 0; k--) if (state[k] === 1) { i = k; break; } if (i < 0) for (let k = N - 1; k >= 0; k--) if (state[k] === 2) { i = k; break; } if (i < 0) return fill(ctx);
    busy = true; const fly = k => put(i, -0.44 * k, 0.4 * k, 0.86 * k, -0.5 * k); await ctx.tween(0.5, fly); ctx.audio.play('crunch'); state[i]--; fly(1);
    for (let n = 0; n < 9; n++) fx.bit(0.14 + rng.float(-0.02, 0.02), 0.41, 0.1, rng.float(-0.12, 0.12), rng.float(0, 0.25), rng.float(-0.15, 0.05), rng.float(0.002, 0.0045), rng.next(), 1.6, n % 3 ? '#8a5230' : '#e0b169');
    await ctx.wait(0.25); ctx.say(says()); if (state[i]) await ctx.tween(0.45, k => fly(1 - k)); else put(i); busy = false; idle = 14;
  }, g);
  add('wrapped', 'Пошуршать обёрткой', [0.12, 0.06, 0.15], [0.065, 0, 0], async ctx => { ctx.audio.play('paper', { rate: 1.5 }); ctx.say(foil()); await ctx.wait(0.4); }, g);
  const foil = picker(rng, ['Шур-шур. В цеху обернулись трое.', 'Обёртка правая, шов справа. Красота.', 'На обороте: «Состав: шоколад, вафля, дисциплина».', 'Завёрнутые не трогаю. Это на чёрный день. Или на вечер.']);
  return { update(dt, t, ctx) { if (idle > 0 && (idle -= dt) <= 0) { let n = 0; for (let i = 0; i < N; i++) n += state[i]; if (n <= 4 && !busy) fill(ctx); } } };
}

export function buildCactus({ root, add, rng, fx }) {
  const g = group({ pos: [-0.715, 0, -0.475], parent: root }); lathe([[0.001, 0], [0.034, 0], [0.036, 0.004], [0.044, 0.05], [0.049, 0.051], [0.05, 0.062], [0.044, 0.063], [0.042, 0.054]], mat('enamel_red'), { parent: g }); cyl(0.043, 0.04, 0.004, mat('soil'), { pos: [0, 0.054, 0], parent: g, cast: false });
  printBand('trainee', 0.0432, 0.039, 0.03, 1.5, { pos: [0, 0.028, 0], rot: [0, 0.65, 0], parent: g });
  const c = group({ pos: [0, 0.053, 0], parent: g }), leaf = mat('leaf'), spine = mat('paper');
  const blob = (r, h, x, y, z, rot = [0, 0, 0]) => { // ребристое тело: радиус волной по углу
    const geo = new THREE.SphereGeometry(1, r > 0.02 ? 40 : 30, r > 0.02 ? 16 : 10), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - 0.11 * Math.pow(Math.abs(Math.sin(a * 5)), 0.6); p.setXYZ(i, p.getX(i) * r * k, p.getY(i) * h, p.getZ(i) * r * k); } geo.computeVertexNormals(); const m = group({ pos: [x, y, z], rot, parent: c }); mesh(geo, leaf, { parent: m });
    for (let row = -2; row <= 3; row++) for (let j = 0; j < 10; j++) { const v = row / 4.2, a = j / 10 * Math.PI * 2, rr = r * Math.sqrt(1 - v * v); const s = mesh(new THREE.ConeGeometry(0.0007, 0.0085, 3, 1, true), spine, { pos: [Math.cos(a) * rr, v * h, Math.sin(a) * rr], parent: m, cast: false }); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * rr / r, v * 0.8, Math.sin(a) * rr / r).normalize()); }
  };
  blob(0.03, 0.045, 0, 0.038, 0); blob(0.0135, 0.022, 0.034, 0.05, 0.004, [0, 0, -0.55]); blob(0.011, 0.018, -0.03, 0.056, 0.006, [0, 0, 0.6]);
  const fl = group({ pos: [0.004, 0.082, 0.004], rot: [0.25, 0, -0.1] }); for (let i = 0; i < 7; i++) sphere(0.0078, mat('plastic_red'), { seg: 10, rings: 7, scale: [1, 0.35, 0.5], pos: [Math.cos(i * 0.9) * 0.008, 0.002, Math.sin(i * 0.9) * 0.008], rot: [0, -i * 0.9, 0.35], parent: fl, cast: false }); sphere(0.0042, mat('caramel'), { seg: 10, rings: 7, pos: [0, 0.004, 0], parent: fl, cast: false }); c.add(fl); dyn(c);
  const says = picker(rng, ['Ай. Кактус тоже рад.', 'Кактус вырос на 0,3 мм. Быстрее карьеры стажёра.', 'Гладить строго по часовой. Он правозакрученный.', 'Единственный в отделе, кто не просит отпуск.', '[Погладил|Погладила]. Пять иголок в плюс, один палец в минус.', 'Поливать какао нельзя. Один раз полили, потребовал оклад.']);
  add('cactus', 'Погладить кактус', [0.1, 0.16, 0.1], [0, 0, 0], async ctx => {
    ctx.audio.play('squeak', { rate: 1.3 }); await ctx.tween(0.18, k => c.scale.set(1 + 0.12 * k, 1 - 0.2 * k, 1 + 0.12 * k)); ctx.audio.play('boing'); ctx.say(says()); for (let i = 0; i < 5; i++) fx.puff(-0.715 + rng.float(-0.03, 0.03), 0.14, -0.47, rng.float(-0.03, 0.03), rng.float(0.05, 0.1), 0.02, 0.012, 0.004, 1, '#ff7a5a');
    await ctx.tween(0.9, k => { const b = Math.exp(-4 * k) * Math.cos(k * 22); c.scale.set(1 + 0.12 * b, 1 - 0.2 * b, 1 + 0.12 * b); c.rotation.z = 0.16 * Math.exp(-3 * k) * Math.sin(k * 18); }, ctx.ease.linear); c.scale.setScalar(1); c.rotation.z = 0;
  }, g);
}

export function buildCradle({ root, add, rng }) {
  const g = group({ pos: [0.855, 0, -0.655], rot: [0, -0.3, 0], parent: root }), R = 0.0128, L = 0.082, TOP = 0.118, HW = 0.062, HD = 0.034;
  box(0.15, 0.014, 0.092, mat('wood_dark'), { r: 0.005, pos: [0, 0.007, 0], parent: g });
  for (const z of [-HD, HD]) tube([[-HW, 0.012, z], [-HW, TOP - 0.012, z], [-HW + 0.012, TOP, z], [0, TOP, z], [HW - 0.012, TOP, z], [HW, TOP - 0.012, z], [HW, 0.012, z]], 0.0024, mat('brass'), { steps: 40, seg: 8, parent: g });
  const balls = dynamic(new THREE.InstancedMesh(new THREE.SphereGeometry(R, 18, 12), mat('choco_wet'), 5)); balls.castShadow = true; balls.frustumCulled = false; g.add(balls);
  const pos = new Float32Array(60), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const lines = dynamic(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#c9b48a' }))); lines.frustumCulled = false; g.add(lines);
  const m = new THREE.Matrix4(), draw = (a0, a4, mid) => { for (let i = 0; i < 5; i++) { const a = i === 0 ? a0 : i === 4 ? a4 : mid, x0 = (i - 2) * R * 2.01, x = x0 + Math.sin(a) * L, y = TOP - Math.cos(a) * L; balls.setMatrixAt(i, m.makeTranslation(x, y, 0)); const o = i * 12; pos[o] = pos[o + 6] = x0; pos[o + 1] = pos[o + 7] = TOP; pos[o + 2] = -HD; pos[o + 8] = HD; pos[o + 3] = pos[o + 9] = x; pos[o + 4] = pos[o + 10] = y + R * 0.8; pos[o + 5] = pos[o + 11] = 0; } balls.instanceMatrix.needsUpdate = true; lg.attributes.position.needsUpdate = true; };
  let amp = 0.45, ph = 0, side = 1; draw(0, 0, 0);
  const says = picker(rng, ['Шарики стукают ровно. В отличие от сердца кандидата.', 'Доказано: импульс передаётся слева направо. Обратно идёт неохотно.', 'Маятник из шоколада. Физика, которую можно съесть.', 'Гипнотизирует. Вы хотите… нанимать…', 'Крайний правый шарик — передовик. Висит на доске почёта.']);
  add('cradle', 'Раскачать маятник', [0.15, 0.13, 0.09], [0, 0, 0], async ctx => { ctx.audio.play('tick'); amp = 0.75; ph = 0; ctx.say(says()); await ctx.wait(0.4); }, g);
  return { update(dt, t, ctx) {
    if (amp < 0.004) return; ph += dt * 7.2; amp *= Math.exp(-dt * 0.11); const s = Math.sin(ph), now = s >= 0 ? 1 : -1; if (now !== side) { side = now; if (amp > 0.3) ctx.audio.play('tick', { gain: amp * 0.5, rate: 1.4 }); }
    draw(s < 0 ? s * amp : 0, s > 0 ? s * amp : 0, Math.sin(ph * 1.7) * amp * 0.012);
  } };
}

export function buildPhoto({ root, add, rng }) {
  const g = group({ pos: [0.875, 0, -0.49], rot: [0, -0.55, 0], parent: root }), f = group({ pos: [0, 0.002, 0.03], parent: g }), t = group({ pos: [0, 0.055, 0], rot: [-0.24, 0, 0], parent: f }), W = 0.138, H = 0.108;
  for (const s of [-1, 1]) { box(W, 0.011, 0.011, mat('brass'), { r: 0.004, pos: [0, s * (H / 2 - 0.0055), 0], parent: t }); box(0.011, H, 0.011, mat('brass'), { r: 0.004, pos: [s * (W / 2 - 0.0055), 0, 0], parent: t }); } box(W - 0.004, H - 0.004, 0.004, mat('wood_dark'), { r: 0.001, pos: [0, 0, -0.004], parent: t }); box(0.03, 0.09, 0.003, mat('wood_dark'), { r: 0.001, pos: [0, -0.008, -0.03], rot: [0.62, 0, 0], parent: t });
  print('photo', W - 0.018, H - 0.018, { pos: [0, 0, 0.0005], parent: t }); dyn(f);
  const says = picker(rng, ['Семейство Батончиковых. Сняты в тени, иначе бы не доехали.', 'Младший хочет стать вафлей. Весь в маму.', 'Папа на фото слева. Но по убеждениям правый.', 'Отпуск. Море. Плюс тридцать. Фотограф торопился.', 'Они смотрят на меня, когда я ем образцы.']);
  add('photo', 'Рассмотреть фото', [0.14, 0.11, 0.07], [0, 0, 0.03], async ctx => { ctx.audio.play('pop'); ctx.say(says()); await ctx.tween(0.9, k => { f.rotation.y = 0.35 * Math.sin(k * Math.PI * 4) * (1 - k); f.position.y = 0.002 + 0.03 * Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k); }, ctx.ease.linear); }, g);
}

/** Чертёж транспортира: общий для стола и теста на правоту. Центр внизу, (cx, cy) в пикселях. */
export function drawProtractor(g, w, h, { bg = 'rgba(255,214,120,.62)', title = 'ПРАВОМЕР' } = {}) {
  const cx = w / 2, cy = h * 0.9, R = Math.min(w / 2 - 6, cy - 6); g.clearRect(0, 0, w, h); g.beginPath(); g.arc(cx, cy, R, Math.PI, 0); g.lineTo(cx + R, h - 4); g.lineTo(cx - R, h - 4); g.closePath(); g.fillStyle = bg; g.fill(); g.lineWidth = 4; g.strokeStyle = '#7a3d12'; g.stroke();
  // Чем дальше вправо, тем правее
  g.beginPath(); g.arc(cx, cy, R * 0.86, -0.35, 0); g.arc(cx, cy, R * 0.98, 0, -0.35, true); g.fillStyle = 'rgba(47,122,76,.75)'; g.fill(); g.beginPath(); g.arc(cx, cy, R * 0.86, Math.PI, Math.PI + 0.35); g.arc(cx, cy, R * 0.98, Math.PI + 0.35, Math.PI, true); g.fillStyle = 'rgba(184,40,30,.75)'; g.fill();
  g.strokeStyle = g.fillStyle = '#35190e'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= 36; i++) { const a = Math.PI + i / 36 * Math.PI, big = i % 6 === 0, r = R * (big ? 0.82 : 0.9); g.lineWidth = big ? 4 : 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); if (big && i && i < 36) { g.font = `600 ${R * 0.085}px ${GOLOS}`; g.fillText(String(Math.abs(i * 5 - 90)), cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72); } }
  g.font = `${R * 0.135}px ${DELA}`; g.fillText(title, cx, cy - R * 0.4); g.font = `600 ${R * 0.075}px ${GOLOS}`; g.fillStyle = '#b8281e'; g.fillText('ЛЕВО', cx - R * 0.66, cy - R * 0.1); g.fillStyle = '#2f7a4c'; g.fillText('ПРАВО', cx + R * 0.66, cy - R * 0.1); g.fillStyle = '#35190e'; g.beginPath(); g.arc(cx, cy, R * 0.03, 0, 7); g.fill();
}
export function buildProtractor({ root, add, rng }) {
  const p = dynamic(group({ pos: [-0.105, 0.0025, -0.5], rot: [0, 0.18, 0], parent: root })); p.rotation.order = 'YXZ'; card(0.17, 0.095, canvasMat(512, 286, (g, w, h) => drawProtractor(g, w, h), { transparent: true, roughness: 0.25, double: true }), { rot: [-Math.PI / 2, 0, 0], parent: p, cast: false });
  const says = picker(rng, ['Правомер показывает: стол отклонился на 0,2° влево. [Подложил|Подложила] бумажку.', 'Прибор поверен в 1974 году. С тех пор ему верят на слово.', '[Измерил|Измерила] свою правоту. Зашкаливает.', 'Правда где-то посередине. Но нам правее.', 'Ноль градусов — палочка. Пять — повод для беседы. Десять — конкурент.']);
  add('protractor', 'Измерить правоту', [0.16, 0.06, 0.1], [-0.105, 0, -0.5], async ctx => { ctx.audio.play('whoosh', { gain: 0.5 }); await ctx.tween(0.35, k => { p.position.y = 0.0025 + 0.1 * k; p.rotation.x = 1.0 * k; }, ctx.ease.out); await ctx.tween(0.9, k => { p.rotation.z = 0.5 * Math.sin(k * 14) * (1 - k); }, ctx.ease.linear); ctx.audio.play('beep'); ctx.say(says()); await ctx.wait(0.7); await ctx.tween(0.3, k => { p.position.y = 0.0025 + 0.1 * (1 - k); p.rotation.x = 1.0 * (1 - k); }, ctx.ease.in); ctx.audio.play('click'); });
}
