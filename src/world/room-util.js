// Помощники архитектора: бруски в мировых координатах, плиты, погонаж, контактные затемнения.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, mesh, uvMeters } from '../core/kit.js';

export const ROOM = { x: 2.8, zBack: -4.2, zFront: 1.4, h: 2.9, wall: 0.15, dado: 0.95, win: { x0: -2.2, x1: 0.35, y0: 1.0, y1: 2.35 }, door: { x0: 1.0, x1: 1.9, h: 2.1 }, street: { z0: -2.62, z1: -1.42, y0: 1.08, y1: 2.32 } };

/** Брусок по границам. UV берутся из мировых координат, поэтому рисунок не рвётся между соседними кусками стены. */
export function wbox(x0, x1, y0, y1, z0, z1, m, o = {}) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return mesh(uvMeters(g), m, o);
}
/** Повернуть волокна дерева вдоль высоких деталей: рисунок материалов идёт по U. */
export function grain(root) {
  root.traverse(o => {
    if (!o.isMesh || !/^wood/.test(o.material.name) || o.userData.grained) return; o.userData.grained = true;
    o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(new THREE.Vector3()); if (s.y < 1.5 * Math.max(s.x, s.z)) return;
    const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  }); return root;
}
export function rrect(w, h, r, S = THREE.Shape) {
  const s = new S(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}
/** Горизонтальная плита со скруглёнными углами; начало координат — центр верхней грани. */
export function slab(w, h, d, r, m, o = {}) {
  const b = o.bevel ?? 0.008, g = new THREE.ExtrudeGeometry(rrect(w - 2 * b, d - 2 * b, r - b), { depth: h - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, b - h, 0); return mesh(toCreasedNormals(uvMeters(g), 0.6), m, o);
}
/** Погонаж: профиль [[вылет от стены, высота], ...], тянется вдоль стены side на участке from..to. */
export function molding(profile, side, from, to, y, m, o = {}) {
  const s = new THREE.Shape(profile.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: to - from, bevelEnabled: false, curveSegments: 1 });
  const at = { back: [[to, y, o.at ?? ROOM.zBack], -Math.PI / 2], left: [[-ROOM.x, y, from], 0], right: [[ROOM.x, y, to], Math.PI], front: [[from, y, ROOM.zFront], Math.PI / 2] }[side];
  g.rotateY(at[1]); g.translate(...at[0]); return mesh(toCreasedNormals(uvMeters(g), 0.7), m, o);
}
export const P_CORNICE = [[0, 0], [0.02, 0], [0.022, 0.018], [0.03, 0.03], [0.034, 0.05], [0.045, 0.074], [0.066, 0.093], [0.09, 0.103], [0.094, 0.125], [0.11, 0.128], [0.11, 0.15], [0, 0.15]];
export const P_SKIRT = [[0, 0], [0.024, 0], [0.024, 0.085], [0.019, 0.1], [0.01, 0.108], [0.008, 0.12], [0, 0.12]];
export const P_RAIL = [[0, 0], [0.01, 0], [0.014, 0.012], [0.026, 0.018], [0.032, 0.03], [0.032, 0.044], [0.022, 0.054], [0, 0.056]];

let shadeMats;
/** Мягкая тень-градиент без освещения: kind 'blob' — пятно, 'edge' — от нижнего края вверх. */
export function shade(kind, w, h, o = {}) {
  if (!shadeMats) {
    const draw = blob => (g, W, H) => {
      const im = g.createImageData(W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = Math.abs(x / (W - 1) * 2 - 1), v = y / (H - 1), e = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
        const a = blob ? e((1 - u) * 1.6) * e((1 - Math.abs(v * 2 - 1)) * 1.6) : v ** 2.6 * 0.75;
        im.data[(y * W + x) * 4 + 3] = a * 255;
      } g.putImageData(im, 0, 0);
    };
    const mk = (blob, op) => Object.assign(new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, draw(blob)), color: '#1d0d06', transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { name: 'shade' });
    shadeMats = { blob: mk(true, 0.55), edge: mk(false, 0.42) };
  }
  return mesh(new THREE.PlaneGeometry(w, h), shadeMats[kind], { cast: false, receive: false, ...o });
}
