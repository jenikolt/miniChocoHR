// Модели из Blender (assets/models/*.glb), вшиты в сборку. Нет файла — вернётся коробка-заглушка тех же габаритов.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skinClone } from 'three/addons/utils/SkeletonUtils.js';
import glbs from 'virtual:models';
import { hasMat, mat } from '../world/mats.js';
import { box, group } from './kit.js';

/** Габариты [ширина X, высота Y, глубина Z] в метрах. Начало координат — центр основания, лицо в +Z (к игроку). */
export const SPEC = {
  laptop_base: [0.36, 0.02, 0.25], laptop_lid: [0.36, 0.235, 0.012], // крышка: начало координат на петле, стоит вертикально, экран смотрит в +Z
  desk_phone: [0.2, 0.12, 0.2], phone_handset: [0.21, 0.05, 0.055], mug: [0.12, 0.1, 0.085], stamp: [0.055, 0.11, 0.055],
  twips_wrapped: [0.17, 0.028, 0.05], twips_stick: [0.12, 0.018, 0.02], twips_bitten: [0.085, 0.018, 0.02],
  desk_lamp: [0.2, 0.42, 0.2], plant: [0.55, 1.15, 0.55], visitor_chair: [0.5, 0.88, 0.52], trophy: [0.12, 0.26, 0.12],
  sorter_robot: [0.6, 1.1, 0.5], hand_r: [0.1, 0.1, 0.45],
};
const cache = new Map();
export async function loadModels() {
  const loader = new GLTFLoader();
  await Promise.all(Object.entries(glbs).map(async ([name, bytes]) => {
    const g = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const n = o.material.name.replace(/\.\d+$/, ''); if (hasMat(n)) o.material = mat(n); });
    cache.set(name, g);
  }));
}
/** Копия модели (Group). Именованные узлы ищите через getObjectByName. */
export function model(name) {
  const g = cache.get(name); if (g) { const c = skinClone(g.scene); c.name = name; return c; }
  const s = SPEC[name]; if (!s) throw new Error('нет модели ' + name);
  return group({ name }, box(...s, mat('caramel'), { pos: [0, s[1] / 2, 0] }));
}
export const hasModel = name => cache.has(name);
