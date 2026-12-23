// Все материалы: шар, брусок и цилиндр с подписью. --arg=имя1,имя2 — крупно; --arg=room — пол, стены, стол в натуральную величину.
import { mat, MAT_NAMES, flowChoco } from '../../src/world/mats.js'; import { box, sphere, cyl, card, canvasMat } from '../../src/core/kit.js'; import { preview } from './_base.js';
const arg = new URLSearchParams(location.search).get('arg'), room = arg === 'room', list = arg && !room ? arg.split(',') : MAT_NAMES, cols = room ? 1 : Math.min(9, Math.ceil(Math.sqrt(list.length * 1.9))), rows = Math.ceil(list.length / cols);
preview(({ scene }) => {
  if (room) {
    box(5.6, 0.02, 5.6, mat('floor'), { pos: [0, -0.01, -1.4], parent: scene }); box(5.6, 1.1, 0.04, mat('wall_panel'), { pos: [0, 0.55, -4.2], parent: scene }); box(5.6, 1.8, 0.03, mat('wall_upper'), { pos: [0, 2, -4.2], parent: scene }); box(5.6, 0.05, 0.06, mat('wood_dark'), { pos: [0, 1.12, -4.18], parent: scene });
    box(1.9, 0.05, 0.85, mat('wood_desk'), { pos: [0, 0.735, -0.475], r: 0.015, parent: scene }); box(1.8, 0.6, 0.03, mat('wood_desk'), { pos: [0, 0.4, -0.8], parent: scene }); box(5.6, 0.02, 5.6, mat('ceiling'), { pos: [0, 2.9, -1.4], cast: false, parent: scene });
    box(0.9, 1.8, 0.4, mat('wood_light'), { pos: [-2.2, 0.9, -3.9], r: 0.02, parent: scene }); box(0.03, 2.9, 5.6, mat('plaster'), { pos: [-2.8, 1.45, -1.4], cast: false, parent: scene }); box(1.5, 0.02, 1, mat('carpet'), { pos: [0, 0.01, -1.9], parent: scene }); box(0.5, 0.08, 0.5, mat('fabric_red'), { pos: [0, 0.45, -1.7], r: 0.03, parent: scene }); return;
  }
  scene.add(box(cols * 0.5 + 1, rows * 0.5 + 1, 0.02, mat(list.includes('glass') && list.length < 9 ? 'choco_dark' : 'plaster'), { pos: [0, 0, -0.13], parent: scene }));
  flowChoco(3);
  list.forEach((n, i) => { const x = (i % cols - (cols - 1) / 2) * 0.44, y = ((rows - 1) / 2 - Math.floor(i / cols)) * 0.44, m = mat(n);
    sphere(0.095, m, { pos: [x - 0.09, y + 0.05, 0], seg: 48, rings: 32, parent: scene }); box(0.16, 0.16, 0.06, m, { pos: [x + 0.12, y + 0.05, 0], rot: [0.25, -0.45, 0], r: 0.012, seg: 4, parent: scene });
    card(0.38, 0.05, canvasMat(380, 50, (g, w, h) => { g.fillStyle = '#35190e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0dfbd'; g.font = '600 32px "Golos Text"'; g.textAlign = 'center'; g.fillText(n, w / 2, 36); }), { pos: [x, y - 0.12, 0.02], parent: scene }); });
}, { view: room ? { pos: [0, 1.3, 0.42], target: [0, 0.98, -1.45], fov: 54, hw: 0.62 } : { pos: [0, 0, Math.max(rows * 0.6, cols * 0.34) + 0.15], target: [0, 0, 0], fov: 45, hw: cols * 0.22 } });
