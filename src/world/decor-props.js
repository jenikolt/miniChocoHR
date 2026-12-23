// Предметы обстановки. Каждый строитель возвращает группу и подвижные части; лицо предмета — в +Z, начало — на полу или на стене.
import * as THREE from 'three';
import { model } from '../core/models.js';
import { box, card, cyl, dynamic, group, lathe, mergeStatic, mesh, sphere, tube } from '../core/kit.js';
import { mat } from './mats.js';
import { LABEL } from './decor-labels.js';
import { POSTER } from './decor-posters.js';

const PX = 1024;
/** Склеить внутренности и пометить подвижным. */
export const moving = g => dynamic(mergeStatic(g));
/** Зона щелчка: не рисуется совсем (material.visible=false), но луч её находит. */
const HIT = new THREE.MeshBasicMaterial({ visible: false });
export const hit = (w, h, d, o) => dynamic(mesh(new THREE.BoxGeometry(w, h, d), HIT, { cast: false, receive: false, ...o }));
/** Прямоугольник с куском атласа. */
export function atlasCard(w, h, material, [x, y, pw, ph], o = {}) {
  const m = card(w, h, material, o), uv = m.geometry.attributes.uv, e = 0.6;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + e + uv.getX(i) * (pw - 2 * e)) / PX, 1 - (y + ph - e - uv.getY(i) * (ph - 2 * e)) / PX); return m;
}
/** Мелочь одного цвета красим образцом из атласа ярлыков: все такие детали склеиваются в один вызов. */
export function tint(m, matB, i) {
  const [x, y, w, h] = LABEL.swatch(i); m.traverse(o => { if (!o.isMesh) return; const uv = o.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (x + w / 2) / PX, 1 - (y + h / 2) / PX); o.material = matB; o.castShadow = false; }); return m;
}

/** Плакат на двух рейках: на обороте секрет. Начало — центр плаката. */
export function flipPoster(w, h, A, front, B, back, o) {
  const g = group(o); atlasCard(w, h, A, front, { pos: [0, 0, 0.004], parent: g }); atlasCard(w, h, B, back, { pos: [0, 0, -0.004], rot: [0, Math.PI, 0], parent: g });
  for (const y of [h / 2, -h / 2]) { tint(cyl(0.012, 0.012, w + 0.05, B, { rot: [0, 0, Math.PI / 2], pos: [0, y, 0], seg: 10, parent: g }), B, 6); for (const s of [-1, 1]) tint(sphere(0.017, B, { pos: [s * (w / 2 + 0.025), y, 0], seg: 10, rings: 6, parent: g }), B, 5); }
  tint(tube([[-w * 0.36, h / 2, 0], [0, h / 2 + 0.07, -0.01], [w * 0.36, h / 2, 0]], 0.0035, B, { steps: 10, seg: 5, parent: g }), B, 0);
  return moving(g);
}
export function framed(w, h, material, rect, o, frame = 'wood_light', t = 0.03) {
  const g = group(o); atlasCard(w, h, material, rect, { pos: [0, 0, 0.014], parent: g });
  for (const s of [-1, 1]) { box(w + t * 2, t, 0.03, mat(frame), { pos: [0, s * (h + t) / 2, 0.015], parent: g }); box(t, h, 0.03, mat(frame), { pos: [s * (w + t) / 2, 0, 0.015], parent: g }); } return g;
}

/** Картотека: три шкафа по четыре ящика. hot — выдвижной ящик «СЛИШКОМ ЛЕВЫЕ». */
export function cabinets(B, o) {
  const g = group(o), W = 0.46, D = 0.46, H = 1.28, fh = 0.285; let hot;
  for (let c = 0; c < 3; c++) {
    const x = (c - 1) * (W + 0.012); box(W, H, D, mat('enamel_mint'), { pos: [x, H / 2 + 0.03, D / 2], r: 0.018, parent: g }); tint(box(W - 0.05, 0.05, D - 0.05, B, { pos: [x, 0.025, D / 2], r: 0, parent: g }), B, 0);
    for (let r = 0; r < 4; r++) {
      const id = r * 3 + c === 3 ? 1 : r * 3 + c === 1 ? 3 : r * 3 + c, y = H - 0.115 - r * (fh + 0.018), isHot = id === 1, f = group({ pos: [x, y, D + 0.008], parent: g });
      box(W - 0.05, fh, 0.03, mat('enamel_mint'), { r: 0.012, parent: f });
      atlasCard(0.29, 0.29 * 58 / 250, B, LABEL.drawer(id), { pos: [0, 0.055, 0.0165], parent: f });
      tube([[-0.07, -0.05, 0.012], [-0.066, -0.05, 0.036], [0.066, -0.05, 0.036], [0.07, -0.05, 0.012]], 0.008, mat('brass'), { steps: 14, seg: 6, parent: f });
      if (isHot) {
        hot = f; const inn = group({ parent: f }); for (const s of [-1, 1]) tint(box(0.008, 0.2, 0.36, B, { pos: [s * 0.19, -0.02, -0.19], r: 0, parent: inn }), B, 9); tint(box(0.38, 0.008, 0.36, B, { pos: [0, -0.12, -0.19], r: 0, parent: inn }), B, 6);
        for (let i = 0; i < 6; i++) { const s = model('twips_stick'); s.scale.setScalar(1.5); s.rotation.set(0.12 * (i % 3 - 1), i * 0.25, 1.95 + (i % 4) * 0.08); s.position.set(0.12 - (i % 3) * 0.09, 0.06 + (i % 2) * 0.02, -0.07 - (i / 3 | 0) * 0.1); inn.add(s); }
        f.userData.inner = moving(inn); inn.visible = false; tint(box(W - 0.07, fh - 0.02, 0.012, B, { pos: [x, y, D + 0.001], r: 0, parent: g }), B, 0);
      }
    }
  }
  moving(hot);
  // Наверху — стопка дел и коробка образцов
  for (let i = 0; i < 4; i++) tint(box(0.24, 0.026, 0.31, B, { pos: [-0.46, H + 0.045 + i * 0.027, 0.23], rot: [0, 0.12 * (i % 3 - 1), 0], r: 0.004, parent: g }), B, [3, 7, 10, 4][i]);
  for (let i = 0; i < 3; i++) { const s = model('twips_wrapped'); s.position.set(0.44 + (i % 2) * 0.03, H + 0.03 + (i / 2 | 0) * 0.026, 0.14 + (i % 2) * 0.07 + (i / 2 | 0) * 0.02); s.rotation.y = 0.2 * (i % 3 - 1); g.add(s); }
  return { group: g, hot };
}

/** Часы-домик. Начало — центр циферблата. */
export function clock(B, o) {
  const g = group(o), w = mat('wood_dark'); box(0.3, 0.3, 0.12, w, { pos: [0, 0, 0.06], r: 0.02, parent: g });
  for (const s of [-1, 1]) box(0.25, 0.026, 0.17, w, { pos: [s * 0.09, 0.2, 0.08], rot: [0, 0, -s * 0.62], r: 0.01, parent: g }); box(0.17, 0.13, 0.11, w, { pos: [0, 0.18, 0.055], r: 0.01, parent: g });
  const face = mesh(new THREE.CircleGeometry(0.135, 40), B, { pos: [0, -0.005, 0.1215], cast: false, parent: g }), uv = face.geometry.attributes.uv, [x, y, s] = LABEL.clock;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + (0.5 + (uv.getX(i) - 0.5) * 0.95) * s) / PX, 1 - (y + (0.5 - (uv.getY(i) - 0.5) * 0.95) * s) / PX);
  const hand = (len, wd, z) => { const h = group({ pos: [0, -0.005, z], parent: g }); tint(box(wd, len, 0.004, B, { pos: [0, len / 2 - 0.018, 0], r: 0, parent: h }), B, 0); return moving(h); };
  const hour = hand(0.082, 0.015, 0.127), minute = hand(0.118, 0.009, 0.133); tint(cyl(0.01, 0.01, 0.012, B, { rot: [Math.PI / 2, 0, 0], pos: [0, -0.005, 0.135], seg: 12, parent: g }), B, 2);
  const door = group({ pos: [-0.034, 0.19, 0.112], parent: g }); tint(box(0.068, 0.085, 0.006, B, { pos: [0.034, 0, 0], r: 0, parent: door }), B, 2); moving(door);
  const bird = group({ pos: [0, 0.19, 0.03], parent: g }), st = model('twips_stick'); st.rotation.z = Math.PI / 2; st.position.set(0.009, -0.045, 0.02); st.scale.setScalar(0.75); bird.add(st);
  for (const k of [-1, 1]) tint(sphere(0.0075, B, { pos: [k * 0.009, 0.022, 0.032], seg: 8, rings: 6, parent: bird }), B, 7); tint(mesh(new THREE.ConeGeometry(0.008, 0.026, 8), B, { pos: [0, 0.008, 0.042], rot: [Math.PI / 2, 0, 0], parent: bird }), B, 3); moving(bird); bird.visible = false;
  const pend = group({ pos: [0, -0.14, 0.04], parent: g }); tint(box(0.008, 0.15, 0.006, B, { pos: [0, -0.07, 0], r: 0, parent: pend }), B, 5); tint(cyl(0.03, 0.03, 0.01, B, { rot: [Math.PI / 2, 0, 0], pos: [0, -0.15, 0], seg: 20, parent: pend }), B, 5); moving(pend);
  return { group: g, hour, minute, door, bird, pend };
}

/** Эталон под колпаком и сигнальный маячок. */
export function etalon(B, o) {
  const g = group(o); lathe([[0, 0], [0.2, 0], [0.2, 0.05], [0.165, 0.075], [0.15, 0.12], [0.15, 0.78], [0.165, 0.82], [0.2, 0.85], [0.2, 0.885], [0, 0.885]], mat('wood_dark'), { parent: g });
  lathe([[0, 0.885], [0.15, 0.885], [0.155, 0.91], [0.12, 0.93], [0, 0.93]], mat('fabric_red'), { parent: g }); atlasCard(0.27, 0.1097, B, LABEL.plaque, { pos: [0, 0.6, 0.158], parent: g });
  const st = group({ pos: [0, 1.055, 0], parent: g }), m = model('twips_stick'); m.scale.setScalar(1.9); m.rotation.z = Math.PI / 2; m.position.x = 0.017; st.add(m); lathe([[0, 0.92], [0.05, 0.92], [0.05, 0.945], [0.028, 0.955], [0.028, 0.975]], mat('brass'), { parent: g }); moving(st);
  const dome = group({ pos: [0, 0.905, 0], parent: g }); lathe([[0.135, 0], [0.135, 0.22], [0.122, 0.29], [0.08, 0.335], [0, 0.35]], mat('glass'), { cast: false, smooth: 24, parent: dome });
  tint(lathe([[0.128, 0], [0.142, 0], [0.142, 0.014], [0.128, 0.014]], B, { parent: dome }), B, 5); tint(sphere(0.02, B, { pos: [0, 0.365, 0], seg: 12, rings: 8, parent: dome }), B, 5);
  for (const a of [0.3, 0.3 + Math.PI / 2]) tint(tube([[-0.137, 0.01, 0], [-0.137, 0.2, 0], [-0.122, 0.29, 0], [-0.07, 0.341, 0], [0, 0.352, 0], [0.07, 0.341, 0], [0.122, 0.29, 0], [0.137, 0.2, 0], [0.137, 0.01, 0]], 0.0032, B, { rot: [0, a, 0], steps: 36, seg: 5, parent: dome }), B, 5); moving(dome);
  return { group: g, dome, stick: st };
}
export function beacon(B, o) {
  const g = group(o); tint(cyl(0.05, 0.055, 0.03, B, { rot: [Math.PI / 2, 0, 0], pos: [0, 0, 0.015], parent: g }), B, 0);
  const glow = new THREE.MeshStandardMaterial({ color: '#c5281f', emissive: '#ff3a1c', emissiveIntensity: 0.15, roughness: 0.3 });
  dynamic(lathe([[0.042, 0], [0.042, 0.03], [0.034, 0.055], [0, 0.066]], glow, { rot: [Math.PI / 2, 0, 0], pos: [0, 0, 0.03], cast: false, seg: 18, parent: g })); return { group: g, glow };
}

/** Кулер с какао: бутыль, краник, стаканчик. */
export function cooler(B, o) {
  const g = group(o); box(0.34, 0.92, 0.34, mat('enamel_cream'), { pos: [0, 0.48, 0], r: 0.04, seg: 3, parent: g }); tint(box(0.24, 0.2, 0.01, B, { pos: [0, 0.68, 0.168], r: 0.004, parent: g }), B, 0); atlasCard(0.24, 0.18, B, LABEL.cocoa, { pos: [0, 0.4, 0.1715], parent: g });
  tint(box(0.2, 0.015, 0.09, B, { pos: [0, 0.585, 0.2], r: 0.004, parent: g }), B, 11); tint(cyl(0.014, 0.014, 0.06, B, { rot: [Math.PI / 2, 0, 0], pos: [0, 0.745, 0.19], seg: 12, parent: g }), B, 2); tint(cyl(0.01, 0.012, 0.035, B, { pos: [0, 0.728, 0.212], seg: 12, parent: g }), B, 2);
  lathe([[0.05, 0.94], [0.06, 0.985], [0.125, 1.03], [0.128, 1.2], [0.128, 1.235], [0, 1.24]], mat('choco'), { parent: g }); lathe([[0.056, 0.94], [0.066, 0.985], [0.136, 1.03], [0.136, 1.12], [0.13, 1.13], [0.136, 1.14], [0.136, 1.31], [0.11, 1.345], [0, 1.35]], mat('glass'), { cast: false, parent: g });
  const cup = group({ pos: [0, 0.593, 0.212], parent: g }); tint(cyl(0.03, 0.022, 0.07, B, { pos: [0, 0.035, 0], seg: 16, parent: cup }), B, 7); tint(cyl(0.0265, 0.0265, 0.002, B, { pos: [0, 0.0705, 0], seg: 16, parent: cup }), B, 8); moving(cup);
  for (let i = 0; i < 4; i++) tint(cyl(0.03, 0.022, 0.07, B, { pos: [0.205, 0.72 + i * 0.022, 0.06], seg: 14, parent: g }), B, 7); return { group: g, cup };
}

/** Низкий стеллаж под окном: папки внутри, кубки и радиоточка сверху. */
export function shelf(B, o, rng) {
  const g = group(o), W = 1.3, D = 0.36, H = 1.0, w = mat('wood_light'); for (const s of [-1, 0, 1]) box(0.032, H, D, w, { pos: [s * (W / 2 - 0.016), H / 2, D / 2 + 0.03], r: 0.008, parent: g });
  const ys = [0.09, 0.54, H]; for (const y of ys) box(W + (y === H ? 0.05 : 0), 0.032, D, w, { pos: [0, y, D / 2 + 0.035], r: 0.01, parent: g }); tint(box(W, H - 0.04, 0.01, B, { pos: [0, H / 2, 0.035], r: 0, parent: g }), B, 6);
  const run = (x0, x1, y, k) => { let x = x0; while (x < x1 - 0.05) { const i = k++ % 10, h = 0.29 + (i % 3) * 0.025, lean = rng.chance(0.13) ? -0.12 : 0, f = group({ pos: [x + 0.026 + (lean ? 0.022 : 0), y + 0.016 + h / 2, 0.24], rot: [0, 0, lean], parent: g }); tint(box(0.049, h, 0.24, B, { r: 0.004, parent: f }), B, [2, 3, 4, 0, 10, 9, 3, 2, 6, 4][i]); atlasCard(0.047, h - 0.01, B, LABEL.spine(i), { pos: [0, 0, 0.1212], parent: f }); x += 0.053 + (lean ? 0.05 : 0); } };
  run(-0.61, -0.04, ys[0], 0); run(0.03, 0.42, ys[0], 4); run(0.03, 0.6, ys[1], 7);
  tint(box(0.42, 0.26, 0.27, B, { pos: [-0.36, ys[1] + 0.146, 0.22], r: 0.008, parent: g }), B, 5); atlasCard(0.32, 0.0742, B, LABEL.drawer(6), { pos: [-0.36, ys[1] + 0.15, 0.3565], parent: g });
  [0, 1, 2].forEach(i => tint(cyl(0.035, 0.035, 0.3, B, { rot: [Math.PI / 2, 0, 0], pos: [0.49 + (i % 2) * 0.072 + (i > 1 ? 0.036 : 0), ys[0] + 0.052 + (i > 1 ? 0.062 : 0), 0.22], seg: 12, parent: g }), B, 7));
  for (const [x, s] of [[0.52, 1.0]]) { const t = model('trophy'); t.scale.setScalar(s); t.position.set(x, H + 0.016, 0.26); g.add(t); }
  const cup = group({ pos: [0.31, H + 0.016, 0.24], parent: g }), t = model('trophy'); t.scale.setScalar(1.45); cup.add(t); moving(cup);
  const radio = group({ pos: [-0.33, H + 0.016, 0.24], parent: g }); box(0.44, 0.264, 0.2, mat('wood_dark'), { pos: [0, 0.14, 0], r: 0.035, seg: 3, parent: radio }); atlasCard(0.374, 0.2244, B, LABEL.radio, { pos: [0, 0.14, 0.1015], parent: radio }); tint(tube([[-0.14, 0.27, -0.02], [-0.14, 0.33, -0.02], [0.14, 0.33, -0.02], [0.14, 0.27, -0.02]], 0.008, B, { steps: 18, seg: 6, parent: radio }), B, 5); moving(radio);
  return { group: g, radio, cup };
}

const helmetGeo = [[0.158, 0], [0.162, 0.006], [0.128, 0.014], [0.12, 0.05], [0.1, 0.095], [0.06, 0.125], [0, 0.136]];
/** Вешалка с касками. fall — та, что падает. */
export function hats(B, o) {
  const g = group(o); box(0.94, 0.125, 0.025, mat('wood_light'), { pos: [0, 0, 0.0125], parent: g }); atlasCard(0.8, 0.106, B, LABEL.luck, { pos: [0, 0, 0.0262], parent: g }); let fall;
  ['enamel_red', 'caramel', 'enamel_cream'].forEach((n, i) => {
    const x = (i - 1) * 0.35; tint(tube([[x, -0.052, 0.01], [x, -0.075, 0.08], [x, -0.03, 0.1]], 0.008, B, { steps: 10, seg: 6, parent: g }), B, 5);
    const h = group({ pos: [x, -0.225, 0.05], rot: [1.25, 0, 0], parent: g }); const a = lathe(helmetGeo, mat(n), { seg: 30, parent: h }), b = box(0.028, 0.012, 0.2, mat(n), { pos: [0, 0.128, 0], r: 0.005, parent: h }); if (i === 1) [a, b].forEach(q => tint(q, B, 3)); if (i === 1) fall = moving(h);
  });
  return { group: g, fall };
}
export function extinguisher(B, o) {
  const g = group(o); lathe([[0, 0], [0.066, 0], [0.072, 0.015], [0.072, 0.36], [0.05, 0.42], [0.022, 0.44], [0.022, 0.47], [0, 0.47]], mat('enamel_red'), { parent: g }); atlasCard(0.085, 0.1225, B, LABEL.cream, { pos: [0, 0.2, 0.0735], parent: g });
  tint(box(0.03, 0.02, 0.12, B, { pos: [0, 0.48, 0.03], r: 0.005, parent: g }), B, 0); tint(tube([[0.02, 0.45, 0], [0.09, 0.44, 0.01], [0.11, 0.3, 0.02], [0.1, 0.16, 0.04]], 0.009, B, { steps: 16, seg: 6, parent: g }), B, 0); tint(mesh(new THREE.ConeGeometry(0.022, 0.07, 12, 1, true), B, { pos: [0.099, 0.13, 0.045], parent: g }), B, 0); return moving(g);
}
export function wateringCan(B, o) {
  const g = group(o); tint(lathe([[0, 0], [0.075, 0], [0.08, 0.01], [0.065, 0.15], [0.058, 0.155], [0.058, 0.13], [0, 0.13]], B, { parent: g }), B, 2);
  tint(tube([[-0.065, 0.04, 0], [-0.12, 0.09, 0], [-0.17, 0.17, 0]], 0.013, B, { steps: 10, seg: 8, parent: g }), B, 2); tint(cyl(0.032, 0.014, 0.03, B, { pos: [-0.178, 0.183, 0], rot: [0, 0, 0.75], seg: 14, parent: g }), B, 5); tint(tube([[0.06, 0.14, 0], [0.13, 0.14, 0], [0.13, 0.05, 0], [0.074, 0.03, 0]], 0.008, B, { steps: 16, seg: 6, parent: g }), B, 5); return moving(g);
}
export { POSTER, LABEL };
