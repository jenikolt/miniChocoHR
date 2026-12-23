// --arg=вакансия:оценка, --t=сек от начала показа. TESTS.run/clear доступны из --eval.
import { box } from '../../src/core/kit.js'; import { mat } from '../../src/world/mats.js'; import { createTests } from '../../src/world/tests.js'; import { preview } from './_base.js';
preview(ctx => {
  box(1.9, 0.04, 0.85, mat('wood_desk'), { r: 0.012, pos: [0, 0.74, -0.475], parent: ctx.scene }); box(6, 3, 0.05, mat('wall_upper'), { r: 0, pos: [0, 1.5, -4.2], parent: ctx.scene }); box(6, 0.05, 6, mat('floor'), { r: 0, pos: [0, 0, -1.5], parent: ctx.scene });
  const t = createTests(ctx); ctx.scene.add(t.group); window.TESTS = t; const [id, s] = (ctx.arg || 'melter:0.9').split(':'); window.RUN = (i, q) => t.run(i, q).then(r => (window.CAPTION = r.caption)); if (id !== 'none') window.RUN(id, +s);
}, { view: { pos: [0.1, 1.2, -0.1], target: [0.13, 0.82, -0.735], fov: 42, hw: 0.26 } });
