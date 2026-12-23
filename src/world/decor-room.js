// Наполнение кабинета: расстановка, щелчки по предметам и реакция на события игры.
import * as THREE from 'three';
import { model } from '../core/models.js';
import { canvasTex, dynamic, group, mergeStatic } from '../core/kit.js';
import { damp } from '../core/tween.js';
import { mat } from './mats.js';
import { drawPosters } from './decor-posters.js';
import { BOARD, COUNTER, boardState, drawBoard, drawLabels } from './decor-labels.js';
import { createFx } from './decor-fx.js';
import { LABEL, POSTER, atlasCard, beacon, cabinets, clock, cooler, etalon, extinguisher, flipPoster, framed, hats, hit, moving, shelf, wateringCan } from './decor-props.js';
import { LINES, shortName, jobTitle } from './decor-lines.js';

const HALF = Math.PI / 2;
export function createDecor(ctx) {
  const root = group({ name: 'decor' }), items = [], paper = map => new THREE.MeshStandardMaterial({ map, roughness: 0.82 });
  const A = paper(canvasTex(1024, 1024, drawPosters)), B = paper(canvasTex(1024, 1024, drawLabels)), st = boardState(), boardTex = canvasTex(1024, 1024, g => drawBoard(g, st)), C = paper(boardTex);
  A.name = 'decorA'; B.name = 'decorB'; C.name = 'decorC'; const redraw = () => boardTex.redraw();
  const fx = createFx(); root.add(...fx.meshes); fx.meshes.forEach(dynamic);
  // Боковые стены: локальный X идёт вдоль стены, Z — от стены в комнату. Справа X = z мира, слева X = −z мира.
  const back = group({ pos: [0, 0, -4.2], parent: root }), right = group({ pos: [2.8, 0, 0], rot: [0, -HALF, 0], parent: root }), left = group({ pos: [-2.8, 0, 0], rot: [0, HALF, 0], parent: root });

  /* ---- Задняя стена ---- */
  atlasCard(1.98, 0.206, A, POSTER.banner, { pos: [-0.925, 2.475, 0.064], parent: back });
  const pMain = flipPoster(0.68, 0.958, A, POSTER.right, B, LABEL.secret1, { pos: [2.39, 1.88, 0.03], parent: back });
  const pSmall = flipPoster(0.4, 0.572, A, POSTER.nolefty, B, LABEL.secret2, { pos: [0.665, 1.5, 0.03], parent: back });
  const clk = clock(B, { pos: [0.665, 2.2, 0], parent: back });
  const et = etalon(B, { pos: [2.4, 0, 0.42], rot: [0, -0.5, 0], parent: back }), bcn = beacon(B, { pos: [2.39, 2.52, 0], parent: back });
  const plantG = group({ pos: [-2.48, 0, 0.36], parent: back }), plant = group({ parent: plantG }); plant.add(model('plant')); moving(plant);
  const can = wateringCan(B, { pos: [-2.08, 0, 0.3], parent: back });

  /* ---- Правая стена ---- */
  const cab = cabinets(B, { pos: [-2.62, 0, 0], parent: right }), board = framed(1.36, 0.93, C, BOARD, { pos: [-2.62, 1.98, 0], parent: right }, 'wood_dark', 0.04);
  framed(0.86, 0.774, A, POSTER.safety, { pos: [-1.33, 1.93, 0], parent: right });
  const ext = extinguisher(B, { pos: [0.65, 0.34, 0.11], parent: back });
  framed(0.52, 0.743, A, POSTER.gear, { pos: [-0.5, 1.75, 0], parent: right });

  const hat = hats(B, { pos: [-1.33, 1.405, 0], parent: right });

  /* ---- Левая стена: в середине окно на улицу, под ним низкий стеллаж ---- */
  const cool = cooler(B, { pos: [3.2, 0, 0.2], parent: left }), counter = framed(0.72, 0.45, C, COUNTER, { pos: [3.2, 2.0, 0], parent: left });
  const sh = shelf(B, { pos: [2.09, 0, 0], parent: left }, ctx.rng.fork());
  framed(0.52, 0.743, A, POSTER.bite, { pos: [1.0, 1.75, 0], parent: left });
  framed(0.52, 0.743, A, POSTER.pour, { pos: [0.3, 1.75, 0], parent: left });

  // Тень только у крупной мебели: проход тени удваивает число вызовов.
  root.traverse(o => { if (o.isMesh) o.castShadow = o.castShadow && ['enamel_mint', 'enamel_cream', 'wood_light', 'leaf'].includes(o.material.name); });
  mergeStatic(root);

  /* ---- Общие помощники ---- */
  const { audio, to, wait, ease } = ctx, snd = (n, o) => audio.play(n, o), nextLine = {};
  const say = key => { const a = LINES[key], i = nextLine[key] = ((nextLine[key] ?? Math.floor(ctx.rng.next() * a.length)) + 1) % a.length; ctx.say(a[i]); };
  function item(id, object, label, fn) { let busy = false; items.push({ id, object, label, async use() { if (busy) return; busy = true; ctx.stage.wake?.(3); try { await fn(); } finally { busy = false; } } }); }
  const wp = new THREE.Vector3(), at = (obj, x = 0, y = 0, z = 0) => obj.localToWorld(wp.set(x, y, z));
  // Импульсы: события игры толкают предметы, update гасит качание. Щелчки двигают другие поля, поэтому не спорят.
  const kick = { plant: 0, posters: 0, radio: 0, alarm: 0, bubbles: 0.15 };

  /* ---- Щелчки ---- */
  hit(0.6, 1.2, 0.55, { pos: [0, 0.6, 0], parent: plantG }); item('plant', plantG, 'Полить фикус какао', async () => {
    const p0 = can.position.clone(); snd('squeak'); await to(can.position, { x: -2.2, y: 1.22, z: 0.5 }, 0.7); await to(can.rotation, { z: 0.75 }, 0.3); kick.plant = 1; snd('drip');
    await ctx.tween(1.1, () => { at(can, -0.19, 0.19, 0); fx.drip(wp.x, wp.y, wp.z, '#4a2412', 0.03, 0.5); }, ease.linear); snd('slurp'); say('plant'); kick.plant = 1.6;
    await to(can.rotation, { z: 0 }, 0.3); await ctx.tween(0.5, k => plant.scale.set(1 - 0.05 * Math.sin(k * Math.PI), 1 + 0.08 * Math.sin(k * Math.PI), 1 - 0.05 * Math.sin(k * Math.PI)), ease.linear); await to(can.position, { x: p0.x, y: p0.y, z: p0.z }, 0.6);
  });
  const hot = cab.hot, z0 = hot.position.z; hit(0.44, 0.3, 0.1, { parent: hot }); item('drawer', hot, 'Ящик «Слишком левые»', async () => {
    const inn = hot.userData.inner; inn.visible = true; snd('squeak'); await to(hot.position, { z: z0 + 0.36 }, 0.55, ease.back); snd('gasp'); say('drawer');
    await ctx.tween(1.5, k => { inn.position.y = Math.abs(Math.sin(k * 19)) * 0.035 * (1 - k); inn.rotation.z = Math.sin(k * 31) * 0.05 * (1 - k); }, ease.linear); await wait(0.5); await to(hot.position, { z: z0 }, 0.25, ease.in); snd('doorClose', { gain: 0.5 }); inn.visible = false; kick.posters = 0.5;
  });
  hit(0.42, 1.3, 0.42, { pos: [0, 0.65, 0], parent: et.group }); item('etalon', et.group, 'Потрогать эталон (нельзя)', async () => {
    const y = et.dome.position.y; snd('whoosh', { gain: 0.5 }); to(et.dome.rotation, { z: -0.35 }, 0.7); to(et.dome.position, { x: 0.12 }, 0.7); await to(et.dome.position, { y: y + 0.42 }, 0.7); snd('alarm', { gain: 0.6 }); kick.alarm = 2.4; say('etalon');
    await ctx.tween(1.8, k => { et.stick.rotation.y = k * Math.PI * 4; et.stick.position.y = 1.055 + Math.sin(k * Math.PI) * 0.06; }, ease.inOut); to(et.dome.rotation, { z: 0 }, 0.35); to(et.dome.position, { x: 0 }, 0.35); await to(et.dome.position, { y }, 0.6, ease.bounce); snd('ding');
  });
  hit(0.38, 1.38, 0.42, { pos: [0, 0.69, 0], parent: cool.group }); item('cooler', cool.group, 'Налить какао', async () => {
    snd('drip'); kick.bubbles = 9; await ctx.tween(1.2, () => { at(cool.group, 0, 0.71, 0.212); fx.drip(wp.x, wp.y, wp.z, '#5a2f1a', 0.002, 0.665); }, ease.linear); const c = cool.cup.position, x = c.x, y = c.y, z = c.z;
    await to(c, { x: 0.05, y: 1.12, z: 0.75 }, 0.6); snd('slurp'); await to(cool.cup.rotation, { x: -0.9 }, 0.45); say('cooler'); await wait(0.5); await to(cool.cup.rotation, { x: 0 }, 0.2); await to(c, { x, y, z }, 0.6);
  });
  hit(0.36, 0.66, 0.16, { pos: [0, 0.0, 0.08], parent: clk.group }); item('clock', clk.group, 'Спросить у часов', async () => {
    for (let i = 0; i < 2; i++) { snd('tick'); clk.bird.visible = true; to(clk.door.rotation, { y: -2.1 }, 0.15); await to(clk.bird.position, { z: 0.17 }, 0.3, ease.back); snd('boing', { gain: 0.7 }); if (!i) say('clock'); await ctx.tween(0.45, k => (clk.bird.rotation.x = Math.sin(k * Math.PI * 2) * 0.35), ease.linear); await to(clk.bird.position, { z: 0.03 }, 0.2); } await to(clk.door.rotation, { y: 0 }, 0.12); clk.bird.visible = false; snd('click');
  });
  const hh = hat.fall, hp = hh.position.clone(), hr = hh.rotation.x; hit(0.34, 0.34, 0.18, { pos: [0, -0.2, 0.09], parent: hat.group }); item('helmet', hat.group, 'Счастливая каска', async () => {
    snd('squeak'); await to(hh.rotation, { z: 0.5 }, 0.25); to(hh.rotation, { x: 0, z: 0.35 }, 0.75); to(hh.position, { z: 0.4 }, 0.75, ease.linear); let done = false; const fall = to(hh.position, { y: 0.015 - 1.405 }, 0.95, ease.bounce); wait(0.34).then(() => snd('boing')); wait(0.68).then(() => snd('click')); await fall; say('helmet');
    await ctx.tween(1.1, k => { hh.rotation.z = Math.sin(k * 26) * 0.35 * (1 - k); hh.rotation.y = k * 5; }, ease.linear); await wait(0.5); snd('whoosh'); hh.rotation.y = 0; to(hh.rotation, { x: hr, z: 0 }, 0.6); to(hh.position, { z: hp.z }, 0.6, ease.in); await to(hh.position, { y: hp.y }, 0.6, ease.back); snd('pop');
  });
  hit(0.42, 0.34, 0.24, { pos: [0, 0.16, 0], parent: sh.radio }); item('radio', sh.radio, 'Включить радиоточку', async () => { snd('click'); await wait(0.15); snd('buzz', { gain: 0.35 }); kick.radio = 1; await wait(0.35); snd('ding'); say('radio'); for (let i = 0; i < 5; i++) { await wait(0.45); kick.radio = 0.8; } snd('click'); });
  hit(0.2, 0.42, 0.18, { pos: [0, 0.2, 0], parent: sh.cup }); const cy = sh.cup.position.y; item('trophy', sh.cup, 'Протереть кубок', async () => { snd('squeak'); await ctx.tween(0.9, k => { sh.cup.rotation.y = k * Math.PI * 4; sh.cup.position.y = cy + Math.sin(k * Math.PI) * 0.05; }, ease.inOut); snd('ding'); at(sh.cup, 0, 0.36, 0.06); for (let i = 0; i < 8; i++) fx.puff.emit(wp.x, wp.y, wp.z, Math.cos(i * 0.785) * 0.4 + 0.2, Math.random() * 0.7, Math.sin(i * 0.785) * 0.4, { s: 0.007, life: 0.6, g: 0, drag: 3, color: '#ffe9a0' }); say('trophy'); });
  const flip = (id, p, w, h, label, key) => { hit(w, h, 0.05, { parent: p }); const z = p.position.z; item(id, p, label, async () => {
    snd('paper'); await to(p.position, { z: z + w * 0.62 }, 0.35); snd('paperSlide'); await to(p.rotation, { y: Math.PI }, 0.6); to(p.position, { z: z + 0.03 }, 0.3); say(key); await wait(3.4); await to(p.position, { z: z + w * 0.62 }, 0.3); snd('paperSlide'); await to(p.rotation, { y: Math.PI * 2 }, 0.55); p.rotation.y = 0; await to(p.position, { z }, 0.3); snd('paper'); }); };
  flip('posterMain', pMain, 0.7, 0.98, 'Заглянуть за плакат', 'plan'); flip('posterSmall', pSmall, 0.42, 0.6, 'Что на обороте?', 'left');
  hit(1.4, 0.98, 0.05, { pos: [0, 0, 0.02], parent: board }); item('board', board, 'Доска почёта', async () => { say('board'); for (const [w, s] of [[true, 0.35], [false, 0.25], [true, 0.3], [false, 0]]) { st.wink = w; redraw(); if (w) snd('pop'); await wait(s); } });
  // Счётчик живёт в общем порядке: щелчок и конец дня не должны перебивать друг друга.
  let counting = false; const oneDay = async () => { if (counting) return; counting = true; await wait(0.3); st.days = 1; redraw(); snd('fanfare', { gain: 0.4 }); await wait(1.6); st.days = 0; redraw(); snd('crunch'); counting = false; };
  hit(0.78, 0.52, 0.05, { pos: [0, 0, 0.02], parent: counter }); item('counter', counter, 'Проверить счётчик', async () => { const p = oneDay(); await wait(2.1); say('counter'); await p; });
  hit(0.26, 0.52, 0.2, { pos: [0, 0.25, 0.02], parent: ext }); item('extinguisher', ext, 'Огнетушитель со сливками', async () => { await to(ext.rotation, { z: 0.35 }, 0.25, ease.back); snd('sizzle'); say('cream'); await ctx.tween(0.8, () => { at(ext, 0.1, 0.1, 0.08); fx.puff.emit(wp.x, wp.y, wp.z, Math.random() * 1.4 - 0.7, 0.5 + 0.9 * Math.random(), 0.9 + Math.random() * 0.8, { s: 0.02 + Math.random() * 0.03, life: 1.7, g: 2.2, drag: 2, color: '#fff3d6', floor: 0.03 }); ext.rotation.x = Math.random() * 0.05; }, ease.linear); ext.rotation.x = 0; await to(ext.rotation, { z: 0 }, 0.4); });

  /* ---- Часы и кадр ---- */
  let hours = 9, shown = 9, auto = true, bub = 0;
  function setClock(h) { if (auto) { auto = false; shown = h; } hours = h; }
  function update(dt, t) {
    if (auto) hours += dt / 60; shown = h12(shown, hours, dt); clk.hour.rotation.z = -shown / 12 * Math.PI * 2; clk.minute.rotation.z = -(shown % 1) * Math.PI * 2; clk.pend.rotation.z = Math.sin(t * 4.2) * 0.22;
    for (const k in kick) if (k !== 'bubbles' && k !== 'alarm') kick[k] = damp(kick[k], 0, 1.7, dt); kick.alarm = Math.max(0, kick.alarm - dt);
    plant.rotation.z = Math.sin(t * 1.1) * 0.008 + Math.sin(t * 9) * 0.075 * kick.plant; plant.rotation.x = Math.sin(t * 7.3) * 0.04 * kick.plant;
    pMain.rotation.z = Math.sin(t * 6) * 0.05 * kick.posters; pSmall.rotation.z = Math.sin(t * 7 + 1) * 0.07 * kick.posters; sh.radio.rotation.z = Math.sin(t * 38) * 0.035 * kick.radio; sh.radio.scale.y = 1 + Math.sin(t * 27) * 0.05 * kick.radio;
    bcn.glow.emissiveIntensity = kick.alarm > 0 ? 0.6 + 3.4 * Math.max(0, Math.sin(t * 11)) : 0.15;
    kick.bubbles = damp(kick.bubbles, 0.15, 0.9, dt); bub += dt * kick.bubbles; while (bub > 0.35) { bub -= 0.35; const a = Math.random() * 2.4 + 0.35; at(cool.group, Math.cos(a) * 0.128, 1.05, Math.sin(a) * 0.128); fx.puff.emit(wp.x, wp.y, wp.z, 0, 0.13, 0, { s: 0.008 + Math.random() * 0.008, life: 1.35, g: 0, color: '#c08a5c' }); }
    fx.update(dt);
  }
  function onEvent(name, d = {}) {
    if (name === 'hire') { const c = d?.candidate ?? d?.cand ?? d?.c ?? d ?? {}, sex = c.sex ?? d?.sex ?? 'm'; st.hires.push({ short: shortName(c.name), job: jobTitle(d?.vacancy ?? d?.vacancyId ?? c.applied), photo: d?.photo, sex, hair: ['#35190e', '#8a4a22', '#c98a45', '#6b6258'][st.hires.length % 4] }); redraw(); fx.confetti(2.1, 1.1, -2.6, -1, 75); fx.confetti(-2.1, 1.1, -2.6, 1, 75); snd('pop'); kick.plant = 1.5; }
    else if (name === 'reject') { kick.posters = 1.2; kick.plant = 0.5; kick.alarm = Math.max(kick.alarm, 0.5); }
    else if (name === 'spy') { kick.alarm = 4; kick.posters = 0.8; kick.radio = 1.5; }
    else if (name === 'dayEnd') { oneDay(); kick.posters = 0.4; }
  }
  return { group: root, items, update, onEvent, setClock };
}
/** Стрелки догоняют время плавно и только вперёд, кроме перехода на новый день. */
const h12 = (a, b, dt) => (b < a - 0.5 ? b : damp(a, b, 3, dt));
