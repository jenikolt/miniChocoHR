// Материалы сцены. Общие для всех: менять их поля нельзя. UV в метрах, рисунок дерева и прокат металла идут вдоль U.
import * as THREE from 'three';
import { URLS, MEANS } from './textures/images.js';

/**
 * [цвет, шероховатость, опции]. Цвет — итоговый средний тон поверхности: карта нормируется на свой средний цвет.
 * map/nm/rm — [картинка, размер тайла в метрах, поворот]; ns — сила рельефа; metal — металличность;
 * env — своя яркость отражений (общая у сцены 0.35, металлам этого мало); phys — поля MeshPhysicalMaterial (дорого).
 */
const DEFS = {
  wood_desk: ['#6c3b20', 0.42, { map: ['wood_desk', 1.1], nm: ['wood_n', 1.1], ns: 0.3 }],
  wood_light: ['#c48a4f', 0.5, { map: ['wood_light', 0.8], nm: ['wood_n', 0.8], ns: 0.25 }],
  wood_dark: ['#4a2a1a', 0.46, { map: ['wood_dark', 0.8], nm: ['wood_n', 0.8], ns: 0.3 }],
  floor: ['#a3713f', 0.4, { map: ['floor', 2.8, Math.PI / 4], nm: ['floor_n', 2.8, Math.PI / 4], ns: 1 }],
  wall_upper: ['#efd7a8', 0.88, { map: ['wall_upper', 0.48], nm: ['plaster_n', 0.7], ns: 0.5 }],
  wall_panel: ['#7fae9b', 0.5, { map: ['wall_panel', 0.4], nm: ['wall_panel_n', 0.4], ns: 0.7 }],
  ceiling: ['#eee0c2', 0.95, { map: ['ceiling', 0.6] }],
  plaster: ['#e6d2ab', 0.92, { nm: ['plaster_n', 0.9], ns: 0.9 }],
  metal: ['#b9b9b4', 0.55, { metal: 0.85, rm: ['metal_r', 0.25], env: 1.1 }],
  metal_dark: ['#5a5754', 0.65, { metal: 0.7, rm: ['metal_r', 0.25], env: 1 }],
  brass: ['#d6a24a', 0.42, { metal: 0.92, rm: ['metal_r', 0.12], env: 1.25 }],
  chrome: ['#e6e4e0', 0.12, { metal: 1, env: 1.15 }],
  enamel_red: ['#b2281f', 0.24, { env: 0.6 }],
  enamel_cream: ['#ecd5a4', 0.26, { env: 0.5 }],
  enamel_mint: ['#8fc0ac', 0.26, { env: 0.5 }],
  plastic_black: ['#26221f', 0.42, { env: 0.6 }],
  plastic_cream: ['#e6cf9f', 0.46, {}],
  plastic_red: ['#b62b22', 0.4, {}],
  plastic_grey: ['#8d8a84', 0.5, {}],
  rubber: ['#1e1b1a', 0.92, {}],
  choco: ['#54290f', 0.4, { nm: ['choco_n', 0.06], ns: 0.22, env: 0.6 }],
  choco_dark: ['#35190e', 0.34, { nm: ['choco_n', 0.06], ns: 0.2, env: 0.7 }],
  choco_wet: ['#3a1909', 0.38, { nm: ['flow_n', 0.3], ns: 0.5, env: 0.45, phys: { clearcoat: 1, clearcoatRoughness: 0.08 } }],
  caramel: ['#c87a1a', 0.32, { nm: ['flow_n', 0.12], ns: 0.3, env: 0.9, phys: { clearcoat: 0.8, clearcoatRoughness: 0.12 } }],
  wafer: ['#e0b169', 0.85, { map: ['wafer', 0.06], nm: ['wafer_n', 0.06], ns: 0.8 }],
  foil_gold: ['#e2ad48', 0.26, { metal: 0.9, nm: ['foil_n', 0.11], ns: 0.7, env: 1.3 }],
  wrapper_red: ['#b51d15', 0.32, { nm: ['foil_n', 0.16], ns: 0.5, env: 0.6 }],
  paper: ['#f6ebd2', 0.9, { map: ['paper', 0.2] }],
  cardboard: ['#b98d5a', 0.9, { map: ['cardboard', 0.21] }],
  leather: ['#6e3522', 0.42, { nm: ['leather_n', 0.35], ns: 0.8 }],
  fabric_red: ['#8c2822', 0.95, { map: ['fabric', 0.2], nm: ['fabric_n', 0.2], ns: 0.9 }],
  fabric_grey: ['#77736c', 0.95, { map: ['fabric', 0.2], nm: ['fabric_n', 0.2], ns: 0.9 }],
  fabric_mint: ['#7da796', 0.95, { map: ['fabric', 0.2], nm: ['fabric_n', 0.2], ns: 0.9 }],
  carpet: ['#8c3a2c', 1, { map: ['carpet', 0.3], nm: ['carpet_n', 0.3], ns: 0.7 }],
  leaf: ['#4e7a3a', 0.5, {}],
  soil: ['#3a261a', 1, { map: ['soil', 0.3] }],
  ceramic_white: ['#f4efe6', 0.18, { env: 0.5 }],
  tile_factory: ['#dfe5dc', 0.22, { map: ['tile_factory', 0.6], nm: ['tile_factory_n', 0.6], ns: 0.8 }],
  concrete: ['#a39c90', 0.9, { map: ['concrete', 2] }],
  brick: ['#a85f43', 0.92, { map: ['brick', 1.4], nm: ['brick_n', 1.4], ns: 0.9 }],
  glass: ['#7fa79a', 0.06, { env: 1.2, glass: true }],
};
export const MAT_NAMES = Object.keys(DEFS);
export const hasMat = n => Object.prototype.hasOwnProperty.call(DEFS, n);
const cache = new Map(), images = new Map(), textures = new Map();

function image(name) {
  if (!images.has(name)) { const el = new Image(), rec = { el, users: [] }; images.set(name, rec); rec.ready = new Promise(ok => { el.onload = () => { rec.done = true; rec.users.forEach(t => (t.needsUpdate = true)); ok(); }; el.onerror = () => { console.warn('не загрузилась текстура ' + name); ok(); }; }); el.src = URLS[name]; }
  return images.get(name);
}
function texture([name, size, rot = 0], isColor, own = '') {
  const key = [name, size, rot, own].join(); if (textures.has(key)) return textures.get(key);
  const rec = image(name), t = new THREE.Texture(rec.el); t.name = key; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / size); t.rotation = rot; t.anisotropy = 8;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace; rec.users.push(t); if (rec.done) t.needsUpdate = true; textures.set(key, t); return t;
}
// scene.environment игнорирует envMapIntensity материала, поэтому карту окружения надо назначить самому материалу.
function ownEnv(renderer, scene) { if (!this.envMap && scene.environment) this.envMap = scene.environment; }

export function mat(name) {
  if (cache.has(name)) return cache.get(name);
  if (!hasMat(name)) throw new Error('нет материала ' + name);
  const [hex, roughness, o] = DEFS[name], color = new THREE.Color(hex);
  const m = o.phys ? new THREE.MeshPhysicalMaterial(o.phys) : new THREE.MeshStandardMaterial(); m.name = name; m.roughness = roughness; m.metalness = o.metal ?? 0;
  if (o.map) { m.map = texture(o.map, true); const [r, g, b] = MEANS[o.map[0]]; color.r /= r; color.g /= g; color.b /= b; }
  m.color.copy(color);
  if (o.nm) { m.normalMap = texture(o.nm, false, name === 'choco_wet' ? name : ''); m.normalScale.setScalar(o.ns); }
  if (o.rm) m.roughnessMap = texture(o.rm, false);
  if (o.env) { m.envMapIntensity = o.env; m.onBeforeRender = ownEnv; }
  if (o.glass) { m.transparent = true; m.opacity = 0.12; m.depthWrite = false; }
  cache.set(name, m); return m;
}
/** Течение мокрого шоколада: вызывать из update(dt, t) цеха. Двигает рельеф вдоль V. */
export function flowChoco(t, speed = 0.05) { mat('choco_wet').normalMap.offset.y = (t * speed / 0.3) % 1; }
/** Создать все материалы и дождаться декодирования картинок. */
export async function loadTextures() { MAT_NAMES.forEach(mat); await Promise.all([...images.values()].map(r => r.ready)); }
