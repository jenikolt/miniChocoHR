// Проверка кисти: --arg=rest|fist|point|curl. Материалы кожи временные.
import * as THREE from 'three'; import { model } from '../../src/core/models.js'; import { mat } from '../../src/world/mats.js'; import { box } from '../../src/core/kit.js'; import { preview } from './_base.js';
export const POSES = { rest: {}, fist: { index: [70, 80, 50], middle: [70, 80, 50], ring: [68, 80, 50], pinky: [66, 78, 50], thumb: [25, 35, 45] }, point: { index: [-8, -14, -6], middle: [70, 80, 50], ring: [68, 80, 50], pinky: [66, 78, 50], thumb: [25, 35, 45] }, curl: { index: [30, 40, 25], middle: [30, 40, 25], ring: [30, 40, 25], pinky: [30, 40, 25], thumb: [10, 15, 15] }, flat: { index: [-10, -20, -11], middle: [-13, -23, -12], ring: [-16, -26, -13], pinky: [-17, -26, -13] } };
preview(({ scene, arg }) => {
  box(2, 0.02, 2, mat('wood_desk'), { pos: [0, -0.06, 0], parent: scene });
  const h = model('hand_r'); scene.add(h); window.HAND = h;
  h.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material = new THREE.MeshStandardMaterial(o.material.name.startsWith('nail') ? { color: '#efb7a4', roughness: 0.3 } : { color: '#dd9c78', roughness: 0.55 }); } });
  const p = POSES[arg] ?? {}; for (const n in p) p[n].forEach((d, i) => h.getObjectByName(n + (i + 1)).rotateX(d * Math.PI / 180));
}, { view: { pos: [-0.12, 0.28, 0.12], target: [-0.005, -0.01, -0.07], fov: 38, hw: 0.01 } });
