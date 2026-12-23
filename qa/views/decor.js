// Наполнение кабинета. --arg=atlas показывает холсты; --arg=bare — без комнаты архитектора.
import * as THREE from 'three'; import { preview } from './_base.js'; import { card, canvasTex } from '../../src/core/kit.js'; import { createLights } from '../../src/world/lights.js'; import { createRoom } from '../../src/world/room.js'; import { createDecor } from '../../src/world/decor-room.js'; import { drawPosters } from '../../src/world/decor-posters.js'; import { boardState, drawBoard, drawLabels } from '../../src/world/decor-labels.js';
const ATLAS = /arg=atlas/.test(location.search);
preview(ctx => {
  const { scene, arg } = ctx;
  if (arg === 'atlas') { const s = boardState(); s.hires.push({ short: 'ПРЯНИКОВА', job: 'дегустирует', sex: 'f', hair: '#8a4a22' }); [drawPosters, drawLabels, g => drawBoard(g, s)].forEach((d, i) => card(1, 1, new THREE.MeshBasicMaterial({ map: canvasTex(1024, 1024, d), toneMapped: false }), { pos: [i * 1.01, 0, 0], parent: scene })); return; }
  if (arg !== 'bare') for (const p of [createLights(ctx), createRoom(ctx)]) { scene.add(p.group); ctx.stage.updaters.add(p.update); }
  const d = window.DECOR = createDecor(ctx); scene.add(d.group); ctx.stage.updaters.add(d.update); window.USE = id => { d.items.find(i => i.id === id).use(ctx); };
}, ATLAS ? { lights: false, view: { pos: [1.01, 0, 1.3], target: [1.01, 0, 0], fov: 45, hw: 1.52 } } : { lights: false });
