// Кабинет кадровика: коробка помещения, окна, плафон. Стол, дверь и коридор — в соседних файлах.
import * as THREE from 'three';
import { box, canvasTex, card, cyl, group, lathe, mergeStatic, mesh, place } from '../core/kit.js';
import { model } from '../core/models.js';
import { mat } from './mats.js';
import { buildCorridor, buildDoor } from './room-door.js';
import { buildTable } from './room-table.js';
import { grain, molding, P_CORNICE, P_RAIL, P_SKIRT, ROOM, shade, wbox } from './room-util.js';

const { x: X, zBack: ZB, zFront: ZF, h: H, dado: Y, win: WN, door: DR, street: ST } = ROOM, NC = { cast: false };

function shell(g) {
  const up = mat('wall_upper'), lo = mat('wall_panel'), T = ROOM.wall, zb = ZB - T, a = m => g.add(m);
  a(wbox(-X, X, -0.06, 0, ZB, ZF, mat('floor'), NC)); a(wbox(-X, X, H, H + 0.05, ZB, ZF, mat('ceiling'), NC));
  // Задняя стена вокруг двух проёмов
  a(wbox(-X, DR.x0, 0, Y, zb, ZB, lo, NC)); a(wbox(DR.x1, X, 0, Y, zb, ZB, lo, NC));
  a(wbox(-X, WN.x0, Y, H, zb, ZB, up, NC)); a(wbox(WN.x0, WN.x1, Y, WN.y0, zb, ZB, up, NC)); a(wbox(WN.x0, WN.x1, WN.y1, H, zb, ZB, up, NC));
  a(wbox(WN.x1, DR.x0, Y, H, zb, ZB, up, NC)); a(wbox(DR.x0, DR.x1, DR.h, H, zb, ZB, up, NC)); a(wbox(DR.x1, X, Y, H, zb, ZB, up, NC));
  // Левая стена с уличным окном, правая и передняя глухие
  a(wbox(-X - T, -X, 0, Y, ZB, ZF, lo, NC)); a(wbox(-X - T, -X, Y, H, ZB, ST.z0, up, NC)); a(wbox(-X - T, -X, Y, H, ST.z1, ZF, up, NC)); a(wbox(-X - T, -X, Y, ST.y0, ST.z0, ST.z1, up, NC)); a(wbox(-X - T, -X, ST.y1, H, ST.z0, ST.z1, up, NC));
  a(wbox(X, X + T, 0, Y, ZB, ZF, lo, NC)); a(wbox(X, X + T, Y, H, ZB, ZF, up, NC)); a(wbox(-X, X, 0, Y, ZF, ZF + T, lo, NC)); a(wbox(-X, X, Y, H, ZF, ZF + T, up, NC));
  // Погонаж
  const WD = mat('wood_light'), dl = DR.x0 - 0.09, dr = DR.x1 + 0.09;
  for (const [s, p, q] of [['back', -X, dl], ['back', dr, X], ['left', ZB, ZF], ['right', ZB, ZF], ['front', -X, X]]) { a(molding(P_SKIRT, s, p, q, 0, mat('wood_dark'), NC)); a(molding(P_RAIL, s, p, q, Y - 0.03, WD, NC)); }
  for (const [s, p, q] of [['back', -X, X], ['left', ZB, ZF], ['right', ZB, ZF], ['front', -X, X]]) a(molding(P_CORNICE, s, p, q, H - 0.15, mat('plaster'), NC));
}
function factoryWindow(g) {
  const W = mat('wood_light'), T = ROOM.wall, cx = (WN.x0 + WN.x1) / 2, w = WN.x1 - WN.x0, h = WN.y1 - WN.y0, cy = (WN.y0 + WN.y1) / 2, z = ZB;
  // Откосы, рама и два тонких импоста
  for (const s of [-1, 1]) { box(0.03, h, T + 0.02, W, { pos: [cx + s * (w / 2 - 0.015), cy, z - T / 2], r: 0.003, parent: g }); box(0.075, h + 0.15, 0.028, W, { pos: [cx + s * (w / 2 + 0.037), cy, z + 0.014], r: 0.008, parent: g }); box(0.036, h, 0.05, W, { pos: [cx + s * w / 6, cy, z - 0.075], r: 0.008, parent: g }); }
  box(w, 0.03, T + 0.02, W, { pos: [cx, WN.y1 - 0.015, z - T / 2], r: 0.003, parent: g }); box(w + 0.15, 0.075, 0.028, W, { pos: [cx, WN.y1 + 0.037, z + 0.014], r: 0.008, parent: g }); box(w + 0.2, 0.022, 0.05, W, { pos: [cx, WN.y1 + 0.086, z + 0.025], r: 0.007, parent: g });
  box(w + 0.2, 0.034, 0.3, W, { pos: [cx, WN.y0 + 0.001, z - 0.015], r: 0.012, parent: g });
  for (const s of [-1, 1]) for (const y of [WN.y0 + 0.36, WN.y1 - 0.36]) cyl(0.007, 0.007, 0.05, mat('brass'), { pos: [cx + s * w / 6, y, z - 0.045], seg: 8, parent: g });
}
/** Вид с улицы: конкурент за забором покосился влево. */
function drawStreet(k) {
  return (c, w, h) => {
    const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(), e = Math.max(0, k * 1.5 - 0.5), n = Math.max(0, k * 4 - 3);
    const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, mix('#a9d0d6', '#4c4a72', e)); q.addColorStop(0.62, mix('#fbeecb', '#f39a55', e)); c.fillStyle = q; c.fillRect(0, 0, w, h);
    c.fillStyle = mix('#ffffff', '#f7b98a', e); c.globalAlpha = 0.6; for (const [x, y, r] of [[90, 90, 34], [130, 80, 44], [180, 95, 32], [370, 160, 28], [405, 150, 38], [445, 165, 24]]) { c.beginPath(); c.ellipse(x, y, r * 1.5, r * 0.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = mix('#a9bfae', '#6a5068', e); c.beginPath(); c.moveTo(0, 350); c.quadraticCurveTo(140, 290, 290, 335); c.quadraticCurveTo(400, 300, w, 345); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    c.save(); c.translate(270, 430); c.transform(1, 0, 0.13, 1, 0, 0); c.fillStyle = mix('#8d7c74', '#4a3340', e); c.fillRect(-150, -150, 270, 150);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-150 + i * 90, -150); c.lineTo(-150 + i * 90, -196); c.lineTo(-60 + i * 90, -150); c.fill(); }
    c.fillRect(62, -290, 34, 150); c.fillStyle = mix('#c58a74', '#6b3a3c', e); c.fillRect(58, -296, 42, 14);
    c.fillStyle = n > 0.05 || e > 0.6 ? '#ffd27a' : '#5b5452'; for (let i = 0; i < 6; i++) c.fillRect(-134 + i * 42, -62, 26, 32);
    c.fillStyle = '#f0dfbd'; c.fillRect(-138, -132, 246, 48); c.fillStyle = '#35190e'; c.font = '27px "Dela Gothic One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ЛЕВЫЕ ПАЛКИ', -15, -107); c.restore();
    c.fillStyle = mix('#efe9dc', '#a5788a', e); c.globalAlpha = 0.75; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(300 - i * 34, 120 - i * 13, 15 + i * 6, 0, 7); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = mix('#7f9a5e', '#4c4638', e); c.fillRect(0, 420, w, h); c.fillStyle = mix('#c48a4f', '#6b4230', e); for (let i = 0; i < 17; i++) { c.fillRect(i * 31 + 2, 414, 26, 100); } c.fillRect(0, 440, w, 9);
  };
}
function streetWindow(g) {
  const W = mat('wood_light'), zc = (ST.z0 + ST.z1) / 2, yc = (ST.y0 + ST.y1) / 2, w = ST.z1 - ST.z0, h = ST.y1 - ST.y0, q = group({ pos: [-X, yc, zc], rot: [0, Math.PI / 2, 0], parent: g });
  const tex = canvasTex(512, 512, drawStreet(0.2)), view = new THREE.MeshBasicMaterial({ map: tex, fog: false }); const pane = card(w, h, view, { pos: [0, 0, -0.11], receive: false, parent: q });
  for (const s of [-1, 1]) { box(0.05, h, 0.07, W, { pos: [s * (w / 2 - 0.025), 0, -0.06], parent: q }); box(0.075, h + 0.15, 0.028, W, { pos: [s * (w / 2 + 0.037), 0, 0.014], r: 0.008, parent: q }); }
  box(w, 0.05, 0.07, W, { pos: [0, h / 2 - 0.025, -0.06], parent: q }); box(0.04, h, 0.05, W, { pos: [0.12, 0, -0.07], parent: q }); box(w * 0.4, 0.035, 0.05, W, { pos: [w / 2 - w * 0.2, 0.3, -0.07], parent: q });
  box(w + 0.15, 0.075, 0.028, W, { pos: [0, h / 2 + 0.037, 0.014], r: 0.008, parent: q }); box(w + 0.22, 0.036, 0.24, W, { pos: [0, -h / 2, 0.02], r: 0.012, parent: q });
  q.traverse(o => { o.castShadow = false; }); return { tex, pane };
}

export function createRoom(ctx) {
  const root = group({ name: 'room' }), st = group({ parent: root, name: 'static' }); shell(st); { const fw = group({ parent: st }); factoryWindow(fw); fw.traverse(o => { o.castShadow = false; }); } const street = streetWindow(st);
  st.add(buildTable(), buildCorridor()); const { group: dg, door } = buildDoor(ctx); st.add(dg);
  // Плафон
  const milk = new THREE.MeshStandardMaterial({ color: '#fff0d2', emissive: '#ffdca4', emissiveIntensity: 0.75, roughness: 0.35 });
  lathe([[0.001, -0.17], [0.09, -0.163], [0.17, -0.135], [0.215, -0.09], [0.225, -0.045], [0.215, -0.02]], milk, { pos: [0, H, -2.1], smooth: 24, seg: 40, cast: false, parent: st });
  lathe([[0.2, -0.034], [0.236, -0.034], [0.245, -0.022], [0.238, -0.008], [0.25, 0]], mat('brass'), { pos: [0, H, -2.1], seg: 40, cast: false, parent: st }); lathe([[0.001, -0.192], [0.012, -0.186], [0.014, -0.172], [0.022, -0.166]], mat('brass'), { pos: [0, H, -2.1], seg: 16, cast: false, parent: st });
  // Стул посетителя
  const chair = model('visitor_chair'); place(chair, { pos: [0, 0, -1.55], parent: st }); shade('blob', 0.95, 0.95, { pos: [0, 0.004, -1.55], rot: [-Math.PI / 2, 0, 0], parent: st });
  const seatAnchor = group({ name: 'seat', pos: [0, 0, -1.55], parent: root });
  // Затемнения в углах: пол, стены, потолок
  const e = (w, h, pos, rot) => shade('edge', w, h, { pos, rot, parent: st }), R = Math.PI / 2, D = ZF - ZB, zc = (ZF + ZB) / 2, v = 0.004;
  e(2 * X, 0.7, [0, v, ZB + 0.35], [-R, 0, Math.PI]); e(D, 0.7, [-X + 0.35, v, zc], [-R, 0, -R]); e(D, 0.7, [X - 0.35, v, zc], [-R, 0, R]);
  e(2 * X, 0.5, [0, H - 0.15 - 0.25, ZB + v], [0, 0, Math.PI]); for (const s of [-1, 1]) { e(D, 0.5, [s * (X - v), H - 0.4, zc], [0, -s * R, Math.PI]); e(H, 0.55, [s * (X - 0.275), H / 2, ZB + v], [0, 0, s * R]); e(H, 0.6, [s * (X - v), H / 2, ZB + 0.3], [0, -s * R, -s * R]); }
  grain(st); mergeStatic(st);
  // Пятно света от уличного окна
  const sunTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let i = 8; i > 0; i--) { const s = i * 2.2, l = Math.round((9 - i) / 8 * 255); c.fillStyle = `rgb(${l},${l},${l})`; for (const [x, y, a, b] of [[14, 14, 56, 100], [78, 14, 36, 32], [78, 54, 36, 60]]) c.fillRect(x - s / 2 + 8, y - s / 2 + 8, a + s - 16, b + s - 16); } });
  const sun = mesh(new THREE.PlaneGeometry(1.15, 1.7), new THREE.MeshBasicMaterial({ map: sunTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), { cast: false, receive: false, name: 'sunpatch', parent: root });
  { const p = sun.geometry.attributes.position; for (let i = 0; i < 4; i++) p.setXYZ(i, p.getX(i) * 1.1 - 1.75, 0.006, p.getY(i) * -0.75 - 2.25 + p.getX(i) * 0.35); sun.geometry.computeBoundingSphere(); }
  const SUN = [new THREE.Color('#3f2f18'), new THREE.Color('#54290c')]; let lastK = -1;
  function setDayTime(k) {
    k = THREE.MathUtils.clamp(k, 0, 1); if (Math.abs(k - lastK) < 0.02) return; lastK = k; street.tex.redraw(drawStreet(k));
    sun.material.color.lerpColors(SUN[0], SUN[1], k).multiplyScalar(k > 0.8 ? (1 - k) * 5 : 1); milk.emissiveIntensity = 0.6 + k * 0.45; ctx.stage.wake();
  }
  setDayTime(0.25);
  const PEEK = ['В коридоре пусто. Справа — пустее.', 'Очередь ровная. Приятно посмотреть.', 'Никого. Только сквозняк, и тот справа.'], OUT = ['Конкурент опять покосился. Влево.', 'За забором гнут левую продукцию. Дымят.', 'Наш забор стоит прямо. Их сторона забора — нет.']; let np = 0, no = 0, busy = false;
  const items = [
    { id: 'door', object: door.object, label: 'Выглянуть в коридор', async use() { if (busy || door.isOpen) return; busy = true; ctx.audio.play('doorOpen', { gain: 0.6 }); const a = await door.ajar(0.5); if (a !== false) { ctx.say(PEEK[np++ % 3]); if (await ctx.wait(1.1) !== false && door.angleIs(-0.5)) await door.close(0.45); } busy = false; } },
    { id: 'street', object: street.pane, label: 'Посмотреть на улицу', use() { ctx.say(OUT[no++ % 3]); } },
  ];
  return { group: root, items, door, seatAnchor, setDayTime, update(dt, t) { door.update(dt, t); } };
}
