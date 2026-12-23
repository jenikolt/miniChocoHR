// Толпа. --arg='{"list":["ordinary","spy",...],"cols":6,"sit":0,"seed":1,"gestures":["wave",...],"moods":[...],"same":1}'
import { mat } from '../../src/world/mats.js'; import { box } from '../../src/core/kit.js'; import { makeRng } from '../../src/core/rng.js'; import { model } from '../../src/core/models.js'; import { ARCHETYPES, createPerson, randomLook } from '../../src/people/index.js'; import { V } from '../../src/people/mesher.js'; import { preview } from './_base.js';
preview(ctx => {
  const { scene, stage } = ctx, a = ctx.arg ? JSON.parse(ctx.arg) : {}, items = a.gestures ?? a.moods ?? a.list ?? Array(12).fill('ordinary'), cols = a.cols ?? 6, rng = makeRng(a.seed ?? 1), dx = a.dx ?? 0.95, ms = []; box(14, 0.02, 14, mat('floor'), { pos: [0, -0.011, 0], parent: scene }); box(14, 5, 0.02, mat('wall_panel'), { pos: [0, 2.5, -3.6], parent: scene }); window.G = []; window.PEOPLE = [];
  items.forEach((n, i) => {
    const type = a.gestures || a.moods ? a.type ?? 'ordinary' : n, sex = a.sex ?? (i % 2 ? 'm' : 'f'), look = randomLook(a.same ? makeRng(a.seed ?? 1) : rng, { sex, archetype: ARCHETYPES.includes(type) ? type : 'ordinary' }), t0 = performance.now(), p = createPerson(ctx, look); ms.push(Math.round(performance.now() - t0));
    const x = (i % cols - (cols - 1) / 2) * dx, row = Math.floor(i / cols), y = row ? 0 : a.rise ?? 1.0; p.group.position.set(x, 0, 0); const holder = box(cols * dx + 0.3, y || 0.01, 0.9, mat('wood_light'), { pos: [0, y / 2 - 0.005, row ? 0.3 : (a.z ?? -1.6)] }); if (i % cols === 0 && y) scene.add(holder); p.group.position.set(x, y, row ? 0.3 : (a.z ?? -1.6)); scene.add(p.group);
    if (a.sit) { const c = model('visitor_chair'); c.position.copy(p.group.position); scene.add(c); const z = 0.17 + p.metrics.thigh * 0.5; p.group.position.z += z; p.setSeated(-z); }
    if (a.talk) p.talk(true); if (a.gestures) window.G.push(n); if (a.moods) p.mood(n); const eye = V(x * 0.8, y + 1.3, 4); stage.updaters.add((dt, t) => { p.lookAt(eye); p.update(dt, t); }); if (a.gestures) p.gesture(n); window.PEOPLE.push(p);
  });
  console.warn('сборка мс', ms.join(' '), 'треугольники', window.PEOPLE.map(p => p.stats.body + '+' + p.stats.head).join(' '));
}, { view: { pos: [0, 1.9, 6.2], target: [0, 1.36, 0], fov: 36, hw: 0.1 } });
