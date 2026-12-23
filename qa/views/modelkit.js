// Сборка моделей вместе: крышка на петле, трубка на рычагах, поворот узлов робота.
import { model } from '../../src/core/models.js'; import { mat } from '../../src/world/mats.js'; import { box } from '../../src/core/kit.js'; import { preview } from './_base.js';
preview(({ scene }) => {
  box(2.4, 0.02, 1.2, mat('wood_desk'), { pos: [0, -0.01, 0], parent: scene }); const add = (n, x, y, z, ry = 0) => { const m = model(n); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  const b = add('laptop_base', -0.3, 0, 0), l = model('laptop_lid'); l.position.set(0, 0.0175, -0.119); l.rotation.x = -0.3; b.add(l);
  const p = add('desk_phone', 0.1, 0, 0), h = model('phone_handset'); h.position.set(0, 0.076, -0.045); p.add(h); p.getObjectByName('dial').rotateZ(-0.6);
  add('mug', 0.3, 0, 0.1); add('stamp', 0.27, 0, -0.08); add('trophy', 0.42, 0, -0.1); add('twips_stick', 0.42, 0, 0.1); add('desk_lamp', -0.62, 0, -0.12);
  const r = add('sorter_robot', 0.95, 0, -0.1); r.getObjectByName('arm').rotation.x = -0.9; r.getObjectByName('head').rotation.set(0.1, -0.5, 0.15);
}, { view: { pos: [0, 0.45, 0.8], target: [0, 0.08, 0], fov: 45, hw: 0.1 } });
