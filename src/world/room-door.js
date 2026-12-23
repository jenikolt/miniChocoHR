// Дверь с филёнками и матовым стеклом, коробка, табло и коридор за ней.
import * as THREE from 'three';
import { box, canvasMat, canvasTex, card, cyl, dynamic, group, lathe, mergeStatic, sphere, tube } from '../core/kit.js';
import { mat } from './mats.js';
import { grain, molding, P_SKIRT, ROOM, shade, wbox } from './room-util.js';

const glow = (w, h, draw, k) => { const map = canvasTex(w, h, draw); return new THREE.MeshStandardMaterial({ map, emissive: '#fff', emissiveMap: map, emissiveIntensity: k, roughness: 0.5 }); };
const text = (g, s, x, y, font, color) => { g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

function buildLeaf() {
  const w = 0.876, h = 2.075, t = 0.04, W = mat('wood_light'), B = mat('brass'), g = group({ pos: [-w / 2, 0.008, 0] });
  const st = 0.115, bar = (x0, x1, y0, y1, d = t) => box(x1 - x0, y1 - y0, d, W, { pos: [(x0 + x1) / 2, (y0 + y1) / 2, 0], r: 0.004, parent: g });
  bar(-w / 2, -w / 2 + st, 0, h); bar(w / 2 - st, w / 2, 0, h); const x0 = -w / 2 + st, x1 = w / 2 - st;
  bar(x0, x1, 0, 0.19); bar(x0, x1, 0.86, 1.02); bar(x0, x1, h - 0.12, h); bar(-0.05, 0.05, 0.19, 0.86);
  for (const s of [-1, 1]) { const c = s * (0.05 + x1) / 2, pw = x1 - 0.05; box(pw, 0.67, 0.014, W, { pos: [c, 0.525, 0], r: 0.001, parent: g }); box(pw - 0.07, 0.6, 0.03, W, { pos: [c, 0.525, 0], r: 0.012, parent: g }); }
  // Штапик вокруг стекла
  for (const y of [1.026, h - 0.126]) box(x1 - x0, 0.014, 0.05, B, { pos: [0, y, 0], r: 0.004, parent: g });
  for (const x of [x0 + 0.006, x1 - 0.006]) box(0.014, h - 1.14, 0.05, B, { pos: [x, (1.02 + h - 0.12) / 2, 0], r: 0.004, parent: g });
  const gw = x1 - x0, gh = h - 1.14, gm = glow(512, 740, (c, a, b) => {
    c.clearRect(0, 0, a, b); const q = c.createLinearGradient(0, 0, a * 0.4, b); q.addColorStop(0, 'rgba(238,236,214,.93)'); q.addColorStop(0.5, 'rgba(226,224,200,.9)'); q.addColorStop(1, 'rgba(206,204,176,.94)'); c.fillStyle = q; c.fillRect(0, 0, a, b);
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,250,.16)' : 'rgba(120,120,90,.07)'; c.beginPath(); c.arc((i * 197.3) % a, (i * 71.7) % b, 3 + i % 6, 0, 7); c.fill(); }
    // Изнутри надпись читается зеркально
    c.save(); c.translate(a, 0); c.scale(-1, 1); c.strokeStyle = '#6b2a1c'; c.lineWidth = 5; c.strokeRect(34, 200, a - 68, 262); c.lineWidth = 2; c.strokeRect(44, 210, a - 88, 242);
    text(c, 'ОТДЕЛ', a / 2, 278, '76px "Dela Gothic One"', '#6b2a1c'); text(c, 'КАДРОВ', a / 2, 366, '76px "Dela Gothic One"', '#6b2a1c'); text(c, 'стучать правой рукой', a / 2, 428, '600 30px "Golos Text"', '#6b2a1c'); c.restore();
  }, 0.3); gm.transparent = true;
  card(gw, gh, gm, { pos: [0, 1.02 + gh / 2, 0.004], receive: false, parent: g });
  // Ручка у свободного края
  for (const s of [-1, 1]) {
    box(0.042, 0.2, 0.008, B, { pos: [-w / 2 + 0.058, 0.97, s * 0.023], r: 0.003, parent: g }); cyl(0.011, 0.013, 0.05, B, { pos: [-w / 2 + 0.058, 1.01, s * 0.045], rot: [Math.PI / 2, 0, 0], seg: 14, parent: g });
    tube([[-w / 2 + 0.058, 1.01, s * 0.066], [-w / 2 + 0.1, 1.012, s * 0.07], [-w / 2 + 0.15, 1.005, s * 0.068], [-w / 2 + 0.178, 0.996, s * 0.06]], 0.0105, B, { seg: 10, parent: g });
    sphere(0.0115, B, { pos: [-w / 2 + 0.178, 0.996, s * 0.06], seg: 10, rings: 8, parent: g });
  }
  const pivot = group({ name: 'door', pos: [ROOM.door.x1 - 0.012, 0, -4.262] }, mergeStatic(grain(g))); return dynamic(pivot);
}

export function buildDoor(ctx) {
  const g = group({ name: 'doorway' }), W = mat('wood_light'), { x0, x1, h } = ROOM.door, zf = ROOM.zBack, zb = zf - ROOM.wall, leaf = buildLeaf(); g.add(leaf);
  // Коробка и наличники с обеих сторон
  wbox(x0 - 0.02, x0 + 0.01, 0, h, zb - 0.01, zf + 0.01, W, { parent: g }); wbox(x1 - 0.01, x1 + 0.02, 0, h, zb - 0.01, zf + 0.01, W, { parent: g }); wbox(x0 - 0.02, x1 + 0.02, h - 0.012, h + 0.02, zb - 0.01, zf + 0.01, W, { parent: g });
  wbox(x0, x1, 0, 0.008, zb, zf, mat('wood_dark'), { cast: false, parent: g });
  for (const [z, s] of [[zf, 1], [zb, -1]]) {
    for (const x of [x0 - 0.045, x1 + 0.045]) { box(0.09, h + 0.01, 0.026, W, { pos: [x, h / 2, z + s * 0.013], r: 0.008, parent: g }); box(0.03, h - 0.14, 0.012, W, { pos: [x, h / 2 + 0.07, z + s * 0.028], r: 0.005, parent: g }); box(0.1, 0.15, 0.034, W, { pos: [x, 0.075, z + s * 0.017], r: 0.006, parent: g }); }
    box(x1 - x0 + 0.22, 0.1, 0.03, W, { pos: [(x0 + x1) / 2, h + 0.055, z + s * 0.015], r: 0.008, parent: g }); box(x1 - x0 + 0.27, 0.024, 0.052, W, { pos: [(x0 + x1) / 2, h + 0.115, z + s * 0.026], r: 0.008, parent: g });
  }
  // Табло
  const sx = (x0 + x1) / 2, sign = glow(640, 144, (c, a, b) => {
    c.fillStyle = '#b8231b'; c.fillRect(0, 0, a, b); const q = c.createRadialGradient(a / 2, b / 2, 20, a / 2, b / 2, a / 2); q.addColorStop(0, 'rgba(255,140,90,.55)'); q.addColorStop(1, 'rgba(60,0,0,.25)'); c.fillStyle = q; c.fillRect(0, 0, a, b);
    text(c, 'ВЫХОД НАПРАВО', a / 2 - 42, b / 2 + 4, '46px "Dela Gothic One"', '#fff3d8'); c.strokeStyle = c.fillStyle = '#fff3d8'; c.lineWidth = 13; c.beginPath(); c.moveTo(a - 82, b / 2); c.lineTo(a - 44, b / 2); c.stroke(); c.beginPath(); c.moveTo(a - 52, b / 2 - 25); c.lineTo(a - 16, b / 2); c.lineTo(a - 52, b / 2 + 25); c.fill();
  }, 0.85);
  box(0.84, 0.215, 0.09, mat('metal_dark'), { pos: [sx, 2.38, zf + 0.047], r: 0.022, parent: g }); card(0.79, 0.17, sign, { pos: [sx, 2.38, zf + 0.0935], receive: false, parent: g });
  for (const s of [-1, 1]) cyl(0.008, 0.008, 0.06, mat('brass'), { pos: [sx + s * 0.3, 2.51, zf + 0.04], seg: 8, parent: g });

  g.traverse(o => { if (o.isMesh && !leaf.getObjectById(o.id)) o.castShadow = false; });
  let move = null, angle = 0, shiver = 0; const OPEN = -1.52;
  function swing(a, s, e) { move?.cancel(); const from = angle; ctx.stage.wake(s + 0.2); return (move = ctx.tween(s, k => { angle = from + (a - from) * k; leaf.rotation.y = angle; }, e)); }
  const door = {
    object: leaf, get isOpen() { return angle < -0.05; }, angleIs: a => Math.abs(angle - a) < 1e-3,
    open(s = 0.6) { ctx.audio.play('doorOpen', { pan: 0.3 }); return swing(OPEN, s, ctx.ease.out); },
    async close(s = 0.5) { const ok = await swing(0, s, ctx.ease.in); if (ok !== false) { ctx.audio.play('doorClose', { pan: 0.3 }); shiver = 0.5; } return ok; },
    ajar: (s = 0.5) => swing(-0.5, s, ctx.ease.out),
    knock() { ctx.audio.play('knock', { pan: 0.3 }); shiver = 1; ctx.stage.wake(1); },
    update(dt, t) { if (shiver > 0) { shiver = Math.max(0, shiver - dt * 1.5); const k = shiver > 0.02 ? Math.abs(Math.sin(t * 38)) * shiver * 0.02 : 0; leaf.rotation.y = angle - k; leaf.position.z = -4.262 - k * 0.25; } },
  };
  return { group: g, door };
}

export function buildCorridor() {
  const g = group({ name: 'corridor' }), X0 = 0.62, X1 = 3.3, Z0 = -6.9, Z1 = ROOM.zBack - ROOM.wall, H = 2.62, q = { cast: false }, add = m => g.add(m);
  add(wbox(X0, X1, -0.06, 0, Z0, Z1, mat('tile_factory'), q)); add(wbox(X0, X1, H, H + 0.05, Z0, Z1, mat('ceiling'), q));
  for (const [a, b, c, d] of [[X0, X1, Z0 - 0.08, Z0], [X0 - 0.06, X0, Z0, Z1], [X1, X1 + 0.08, Z0, Z1]]) { add(wbox(a, b, 0, 1.2, c, d, mat('enamel_mint'), q)); add(wbox(a, b, 1.2, H, c, d, mat('wall_upper'), q)); }
  add(wbox(X0, X1, 1.19, 1.215, Z0, Z0 + 0.012, mat('wrapper_red'), q)); add(wbox(X1 - 0.012, X1, 1.19, 1.215, Z0, Z1, mat('wrapper_red'), q));
  add(molding(P_SKIRT, 'back', X0, X1, 0, mat('wood_dark'), { at: Z0, cast: false }));
  // Трубы под потолком и стояк
  tube([[X0, 2.42, Z0 + 0.14], [2, 2.42, Z0 + 0.14], [X1, 2.42, Z0 + 0.14]], 0.05, mat('enamel_red'), { ...q, seg: 12, parent: g }); tube([[X0, 2.27, Z0 + 0.1], [2, 2.27, Z0 + 0.1], [X1, 2.27, Z0 + 0.1]], 0.032, mat('brass'), { ...q, seg: 10, parent: g });
  for (const x of [1.25, 2.05, 2.85]) box(0.03, 0.34, 0.2, mat('metal_dark'), { ...q, pos: [x, 2.4, Z0 + 0.1], parent: g });
  // Указатель
  const sm = canvasMat(512, 300, (c, a, b) => {
    c.fillStyle = '#f0dfbd'; c.fillRect(0, 0, a, b); c.strokeStyle = '#35190e'; c.lineWidth = 8; c.strokeRect(10, 10, a - 20, b - 20);
    text(c, 'ЦЕХ  →', a / 2, 70, '54px "Dela Gothic One"', '#c5281f'); text(c, 'БУФЕТ  →', a / 2, 148, '54px "Dela Gothic One"', '#35190e'); text(c, '← налево не ходить', a / 2, 232, '600 40px "Golos Text"', '#35190e');
  }, { roughness: 0.5 }); box(0.76, 0.46, 0.025, mat('wood_dark'), { ...q, pos: [2.0, 1.72, Z0 + 0.013], parent: g }); card(0.72, 0.42, sm, { pos: [2.0, 1.72, Z0 + 0.027], parent: g });
  // Пожарный щиток и скамья ожидания
  box(0.4, 0.55, 0.14, mat('enamel_red'), { ...q, pos: [2.72, 1.5, Z0 + 0.07], r: 0.02, parent: g }); cyl(0.075, 0.075, 0.42, mat('enamel_cream'), { ...q, pos: [2.72, 1.49, Z0 + 0.13], parent: g });
  box(1.3, 0.05, 0.36, mat('wood_light'), { ...q, pos: [2.1, 0.46, Z0 + 0.24], r: 0.02, parent: g }); for (const x of [1.6, 2.6]) box(0.05, 0.44, 0.3, mat('metal_dark'), { ...q, pos: [x, 0.22, Z0 + 0.24], parent: g });
  shade('blob', 1.7, 0.7, { pos: [2.1, 0.004, Z0 + 0.25], rot: [-Math.PI / 2, 0, 0], parent: g }); shade('edge', X1 - X0, 0.5, { pos: [(X0 + X1) / 2, H - 0.25, Z0 + 0.004], rot: [0, 0, Math.PI], parent: g });
  lathe([[0.001, -0.13], [0.07, -0.12], [0.115, -0.07], [0.12, 0], [0.05, 0.04]], new THREE.MeshBasicMaterial({ color: '#ffeccb' }), { ...q, pos: [1.75, H - 0.05, -5.75], parent: g });
  const lamp = new THREE.PointLight('#ffe2b4', 3.2, 3.4, 1.6); lamp.position.set(1.75, 2.1, -5.7); g.add(lamp); return g;
}
