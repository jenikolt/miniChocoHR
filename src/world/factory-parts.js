// Неподвижное оборудование цеха и фабричные картинки. Цех ниже кабинета; из окна видно от y≈0.8 и выше.
import * as THREE from 'three';
import { box, canvasMat, canvasTex, card, cyl, group, lathe, mesh, sphere, tube } from '../core/kit.js';
import { mat } from './mats.js';
import { wbox } from './room-util.js';

export const F = { floor: -1.2, back: -12.8, x0: -9, x1: 3.4, belt: { y: 1.1, z: -5.75, tilt: 0.62, x0: -6.6, x1: 0.58, w: 0.56 }, robot: [-1.5, 1.02, -6.3], crate: [-2.3, 1.3, -6.3], fall: [-3.35, -8.2], chain: { y: 2.4, z: -7.0 } };
const N = { cast: false };

export function buildHall(g) {
  const a = m => g.add(m); a(wbox(F.x0, F.x1, F.floor - 0.1, F.floor, F.back, -4.4, mat('concrete'), N));
  a(wbox(F.x0, F.x1, F.floor, 1.2, F.back - 0.1, F.back, mat('tile_factory'), N)); a(wbox(F.x0, F.x1, 1.2, 5.4, F.back - 0.1, F.back, mat('brick'), N)); a(wbox(F.x0, F.x1, 1.88, 1.98, F.back, F.back + 0.03, mat('enamel_mint'), N));
  a(wbox(F.x0 - 0.1, F.x0, F.floor, 5.4, F.back, -4.4, mat('enamel_mint'), N)); a(wbox(F.x1, F.x1 + 0.1, F.floor, 5.4, F.back, -4.4, mat('tile_factory'), N)); a(wbox(0.5, 0.55, F.floor, 4.6, -7.1, -4.4, mat('tile_factory'), N));
  a(wbox(F.x0, F.x1, 5.2, 5.3, F.back, -4.4, mat('metal_dark'), N));
  // Фермы и светильники-колокола
  for (const z of [-7.8, -10.2]) { box(12, 0.12, 0.1, mat('enamel_mint'), { ...N, pos: [-2.8, 4.35, z], parent: g }); box(12, 0.08, 0.1, mat('enamel_mint'), { ...N, pos: [-2.8, 3.85 + 0.12, z], parent: g }); for (let i = 0; i < 12; i++) box(0.05, 0.62, 0.05, mat('enamel_mint'), { ...N, pos: [-8 + i, 4.16, z], rot: [0, 0, i % 2 ? 0.9 : -0.9], parent: g }); }
  const bulb = new THREE.MeshBasicMaterial({ color: '#ffe9bd', fog: false });
  for (const [x, z] of [[-5.2, -10], [-2.9, -10], [-0.5, -10]]) { const y = 3.35; cyl(0.012, 0.012, 1, mat('metal_dark'), { ...N, seg: 6, pos: [x, y + 0.7, z], parent: g }); lathe([[0.27, 0], [0.25, 0.06], [0.13, 0.15], [0.06, 0.2], [0.05, 0.26]], mat('enamel_mint'), { ...N, seg: 24, pos: [x, y, z], parent: g }); sphere(0.1, bulb, { ...N, seg: 14, rings: 10, pos: [x, y + 0.015, z], parent: g }); }
  // Высокие окна из стеклоблоков
  const wm = new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fbeecb'); q.addColorStop(1, '#c9cfae'); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { c.fillStyle = `rgba(${(i * 7 + j * 3) % 5 > 2 ? '255,250,225' : '150,165,140'},.28)`; c.fillRect(i * 43 + 6, j * 43 + 6, 31, 31); } c.strokeStyle = '#5f7f70'; c.lineWidth = 5; for (let i = 0; i <= 6; i++) { c.beginPath(); c.moveTo(i * 42.6, 0); c.lineTo(i * 42.6, h); c.moveTo(0, i * 42.6); c.lineTo(w, i * 42.6); c.stroke(); } }) });
  for (const x of [-6.6, -4.4, -2.2, 0]) { card(1.5, 1.15, wm, { pos: [x, 2.65, F.back + 0.02], receive: false, parent: g }); box(1.62, 0.07, 0.12, mat('enamel_mint'), { ...N, pos: [x, 2.05, F.back + 0.06], parent: g }); }
  // Лозунг
  const ban = canvasMat(2048, 180, (c, w, h) => { c.fillStyle = '#c5281f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f0dfbd'; c.lineWidth = 7; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#fff0cf'; c.font = '112px "Dela Gothic One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ВСЯ ЛЕНТА ИДЁТ НАПРАВО!', w / 2, h / 2 + 6, w - 90); }, { roughness: 0.8 });
  ban.emissive.set('#fff'); ban.emissiveMap = ban.map; ban.emissiveIntensity = 0.22; card(3.3, 0.29, ban, { pos: [-1.65, 2.59, -6.9], parent: g }); for (const x of [-3.2, -0.1]) cyl(0.012, 0.012, 1.4, mat('metal_dark'), { ...N, seg: 6, pos: [x, 3.4, -6.92], parent: g });
}

const tank = (g, x, z, r, h, m, y0 = F.floor) => {
  lathe([[r * 0.6, 0], [r, 0.18], [r, h - 0.3], [r * 0.92, h - 0.16], [r * 0.6, h - 0.04], [0.12, h], [0.12, h + 0.14], [0.001, h + 0.14]], mat(m), { ...N, seg: 32, pos: [x, y0, z], parent: g });
  for (const y of [h - 0.42, h * 0.62]) cyl(r + 0.015, r + 0.015, 0.05, mat('metal'), { ...N, seg: 32, open: true, pos: [x, y0 + y, z], parent: g });
};
export function buildMachines(g) {
  tank(g, 0.55, -10.6, 0.8, 4.0, 'enamel_mint'); tank(g, -1.35, -10.9, 0.8, 4.1, 'enamel_mint'); tank(g, -6.1, -10.4, 0.85, 4.2, 'enamel_red');
  // Манометры на цистернах
  const dial = canvasMat(128, 128, (c, w) => { c.fillStyle = '#c99a45'; c.fillRect(0, 0, w, w); c.fillStyle = '#fbf3df'; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.fill(); c.strokeStyle = '#35190e'; c.lineWidth = 5; for (let i = 0; i < 9; i++) { const a = 2.4 + i * 0.58; c.beginPath(); c.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); c.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); c.stroke(); } c.strokeStyle = '#c5281f'; c.lineWidth = 8; c.beginPath(); c.moveTo(64, 64); c.lineTo(98, 44); c.stroke(); });
  for (const [x, y, z] of [[0.3, 2.0, -9.8], [-1.55, 2.1, -10.08], [-5.6, 2.0, -9.68]]) { mesh(new THREE.CircleGeometry(0.19, 24), dial, { ...N, pos: [x, y, z + 0.06], parent: g }); cyl(0.21, 0.21, 0.08, mat('brass'), { ...N, seg: 24, pos: [x, y, z + 0.01], rot: [Math.PI / 2, 0, 0], parent: g }); }
  // Трубы
  const P = (pts, r, m) => tube(pts, r, mat(m), { ...N, seg: 10, steps: pts.length * 8, parent: g });
  P([[0.55, 2.9, -10.6], [0.5, 3.2, -10.6], [0.1, 3.3, -10.6], [-0.9, 3.3, -10.8], [-1.3, 3.2, -10.9], [-1.35, 2.9, -10.9]], 0.07, 'brass');
  P([[-1.9, 1.7, -10.7], [-2.4, 1.7, -10.4], [-2.7, 1.9, -9.8], [-2.8, 2.6, -9.2], [-3.0, 3.05, -8.7], [-3.35, 3.1, -8.6]], 0.1, 'enamel_red');
  P([[-6.1, 3.1, -10.4], [-5.7, 3.3, -9.8], [-4.8, 3.2, -8.9], [-3.35, 3.1, -8.6]], 0.1, 'brass'); P([[-9, 1.4, -12.6], [-4, 1.4, -12.6], [3, 1.4, -12.6]], 0.09, 'enamel_red'); P([[-9, 1.15, -12.6], [-4, 1.15, -12.6], [3, 1.15, -12.6]], 0.06, 'brass');
  // Шоколадная ванна под водопадом и желоб над ней
  const [fx, fz] = F.fall; lathe([[0.7, 0], [0.95, 0.25], [1.05, 1.9], [1.12, 2.3], [1.17, 2.36], [1.17, 2.42], [1.08, 2.42], [1.04, 2.3]], mat('brass'), { ...N, seg: 40, pos: [fx, F.floor, fz], parent: g });
  mesh(new THREE.CircleGeometry(1.06, 40), mat('choco_wet'), { ...N, pos: [fx, F.floor + 2.34, fz], rot: [-Math.PI / 2, 0, 0], parent: g });
  box(1.5, 0.3, 0.5, mat('brass'), { ...N, pos: [fx, 3.02, fz - 0.3], r: 0.1, seg: 4, parent: g }); box(1.42, 0.05, 0.3, mat('brass'), { ...N, pos: [fx, 2.89, fz - 0.05], r: 0.02, parent: g }); for (const s of [-1, 1]) box(0.08, 4.1, 0.08, mat('enamel_mint'), { ...N, pos: [fx + s * 0.8, 0.9, fz - 0.45], parent: g });
  // Мостик технолога
  box(12, 0.06, 0.7, mat('metal_dark'), { ...N, pos: [-3, 1.62, -11.9], parent: g }); for (const y of [2.05, 2.4]) box(12, 0.035, 0.035, mat('brass'), { ...N, pos: [-3, y, -11.56], parent: g }); for (let i = 0; i < 13; i++) box(0.035, 0.78, 0.035, mat('brass'), { ...N, pos: [-9 + i, 2.02, -11.56], parent: g });
  // Ближняя линия: рама под лентой, помост робота, ящик
  const b = F.belt, L = b.x1 - b.x0, cx = (b.x0 + b.x1) / 2, bg = group({ pos: [cx, b.y, b.z], rot: [b.tilt, 0, 0], parent: g });
  for (const s of [-1, 1]) box(L, 0.1, 0.045, mat('enamel_red'), { ...N, pos: [0, -0.02, s * (b.w / 2 + 0.02)], r: 0.015, parent: bg }); box(L, 0.05, b.w, mat('metal_dark'), { ...N, pos: [0, -0.06, 0], parent: bg });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) cyl(0.022, 0.022, 0.02, mat('brass'), { ...N, seg: 10, pos: [-L / 2 + 0.3 + i * 0.82, -0.02, s * (b.w / 2 + 0.048)], rot: [Math.PI / 2, 0, 0], parent: bg });
  const [rx, ry, rz] = F.robot; box(2.1, 0.08, 0.75, mat('metal'), { ...N, pos: [rx - 0.35, ry - 0.04, rz], r: 0.02, parent: g }); cyl(0.1, 0.14, ry - F.floor, mat('metal_dark'), { ...N, pos: [rx, (ry + F.floor) / 2 - 0.05, rz], parent: g });
  const [kx, ky, kz] = F.crate, cw = 0.62, W = mat('wood_light'); box(cw, 0.24, 0.4, mat('wood_dark'), { ...N, pos: [kx, ky - 0.16, kz], parent: g });
  for (const s of [-1, 1]) { box(cw, 0.36, 0.025, W, { ...N, pos: [kx, ky + 0.14, kz + s * 0.21], parent: g }); box(0.025, 0.36, 0.42, W, { ...N, pos: [kx + s * (cw / 2 - 0.012), ky + 0.14, kz], parent: g }); }
  const lab = canvasMat(384, 192, (c, w, h) => { c.fillStyle = '#f0dfbd'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c5281f'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14); c.fillStyle = '#c5281f'; c.font = '76px "Dela Gothic One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ЛЕВЫЕ', w / 2, h / 2 + 4); }); lab.emissive.set('#fff'); lab.emissiveMap = lab.map; lab.emissiveIntensity = 0.2;
  card(0.54, 0.27, lab, { pos: [kx, ky + 0.15, kz + 0.226], parent: g });
  // Рельс подвесного конвейера
  box(11, 0.05, 0.08, mat('metal_dark'), { ...N, pos: [-3.5, F.chain.y, F.chain.z], parent: g }); for (let i = 0; i < 5; i++) box(0.04, 2.6, 0.04, mat('metal_dark'), { ...N, pos: [-7 + i * 1.75, F.chain.y + 1.3, F.chain.z], parent: g });
}

/** Котёл с мешалкой, наклонён к окну, чтобы было видно содержимое. Возвращает вращающуюся часть. */
export function buildKettle(g, x, y, z, r, m, fill) {
  const k = group({ pos: [x, y, z], rot: [0.62, 0, 0], parent: g });
  lathe([[0.001, -r * 0.95], [r * 0.5, -r * 0.86], [r * 0.86, -r * 0.5], [r, 0], [r * 1.07, 0.02], [r * 1.07, 0.07], [r * 0.98, 0.07], [r * 0.95, -0.02]], mat(m), { ...N, seg: 36, parent: k });
  mesh(new THREE.CircleGeometry(r * 0.96, 36), mat(fill), { ...N, pos: [0, -0.05, 0], rot: [-Math.PI / 2, 0, 0], parent: k });
  for (const s of [-1, 1]) { cyl(0.05, 0.07, y - F.floor, mat('metal_dark'), { ...N, seg: 12, pos: [x + s * (r + 0.13), (y + F.floor) / 2, z], parent: g }); cyl(0.09, 0.09, 0.16, mat('brass'), { ...N, seg: 16, pos: [x + s * (r + 0.09), y, z], rot: [0, 0, Math.PI / 2], parent: g }); }
  const rot = group({ pos: [0, 0, 0] }); cyl(0.045, 0.045, 0.4, mat('metal'), { ...N, seg: 12, pos: [0, 0.12, 0], parent: rot }); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; box(r * 0.8, 0.1, 0.05, mat('metal'), { ...N, pos: [Math.cos(a) * r * 0.42, 0, -Math.sin(a) * r * 0.42], rot: [0.4, a, 0], r: 0.02, parent: rot }); }
  return { holder: k, rot };
}
