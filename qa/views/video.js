// Все фоны видеосвязи разом, как на экране ноутбука (материал с тон-маппингом).
import * as THREE from 'three'; import { makeRng } from '../../src/core/rng.js'; import { ARCHETYPES, VIDEO_BGS, createPerson, createVideoCall, randomLook } from '../../src/people/index.js'; import { preview } from './_base.js';
preview(ctx => {
  const rng = makeRng(+ctx.arg || 3), calls = []; VIDEO_BGS.forEach((bg, i) => {
    const look = randomLook(rng, { archetype: bg === 'leftFactory' ? 'spy' : ARCHETYPES[(i * 5) % ARCHETYPES.length], sex: i % 2 ? 'm' : 'f' }), p = createPerson(ctx, look); if (i % 3 !== 1) p.talk(true); p.mood(['happy', 'neutral', 'nervous', 'proud'][i % 4]); const c = createVideoCall(ctx, p, { bg, name: 'Кандидат № ' + (i + 1), glitch: i === 3 ? 1 : 0 }); c.start(); calls.push(c); if (i === 5) p.gesture('wave');
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: c.texture })); m.position.set((i % 3 - 1) * 1.65, 1.05 - Math.floor(i / 3) * 1.05, 0); ctx.scene.add(m);
  }); ctx.stage.updaters.add(dt => calls.forEach(c => c.update(dt)));
}, { view: { pos: [0, 0, 4.4], target: [0, 0, 0], fov: 40, hw: 0.1 } });
