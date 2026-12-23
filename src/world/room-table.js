// Письменный стол кадровика: столешница, кожаная вставка, две тумбы.
import * as THREE from 'three';
import { box, cyl, group, lathe, mesh, uvMeters } from '../core/kit.js';
import { mat } from './mats.js';
import { rrect, shade, slab } from './room-util.js';

export function buildTable() {
  const g = group({ name: 'table' }), W = mat('wood_desk'), D = mat('wood_dark'), B = mat('brass'), cz = -0.475;
  slab(1.9, 0.042, 0.85, 0.07, W, { pos: [0, 0.7588, cz], bevel: 0.012, parent: g });
  slab(1.8, 0.03, 0.75, 0.05, D, { pos: [0, 0.717, cz], parent: g });
  // Кожа почти вровень со столешницей, латунная нить по краю
  const lw = 1.36, ld = 0.56, lz = -0.38;
  mesh(uvMeters(new THREE.ShapeGeometry(rrect(lw, ld, 0.035), 6)), mat('leather'), { pos: [-0.03, 0.76, lz], rot: [-Math.PI / 2, 0, 0], cast: false, parent: g });
  const line = rrect(lw - 0.03, ld - 0.03, 0.026); line.holes.push(rrect(lw - 0.037, ld - 0.037, 0.0225, THREE.Path));
  mesh(uvMeters(new THREE.ShapeGeometry(line, 6)), B, { pos: [-0.03, 0.7604, lz], rot: [-Math.PI / 2, 0, 0], cast: false, parent: g });
  for (const s of [-1, 1]) {
    const x = s * 0.67; box(0.42, 0.6, 0.7, W, { pos: [x, 0.39, cz], r: 0.012, parent: g });
    box(0.44, 0.03, 0.72, D, { pos: [x, 0.09, cz], r: 0.008, parent: g });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lathe([[0.018, 0], [0.026, 0.03], [0.03, 0.08]], D, { pos: [x + a * 0.17, 0, cz + b * 0.3], seg: 14, parent: g });
    [[0.585, 0.15], [0.405, 0.17], [0.215, 0.17]].forEach(([y, h]) => {
      box(0.375, h, 0.018, W, { pos: [x, y, -0.121], r: 0.008, parent: g });
      box(0.13, 0.014, 0.012, B, { pos: [x, y + 0.02, -0.092], r: 0.005, parent: g });
      for (const k of [-0.05, 0.05]) cyl(0.004, 0.004, 0.022, B, { pos: [x + k, y + 0.02, -0.104], rot: [Math.PI / 2, 0, 0], seg: 8, parent: g });
    });
    cyl(0.007, 0.007, 0.006, B, { pos: [x + s * 0.15, 0.62, -0.111], rot: [Math.PI / 2, 0, 0], seg: 12, parent: g });
  }
  box(0.94, 0.42, 0.022, W, { pos: [0, 0.48, -0.78], r: 0.006, parent: g });
  // Рейки на стороне посетителя: видно с порога
  for (let i = 0; i < 15; i++) cyl(0.022, 0.022, 0.4, W, { pos: [-0.427 + i * 0.061, 0.48, -0.79], seg: 10, open: true, parent: g });
  shade('blob', 2.5, 1.5, { pos: [0, 0.004, cz], rot: [-Math.PI / 2, 0, 0], parent: g }); return g;
}
