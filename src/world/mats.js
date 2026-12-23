// ЗАГЛУШКА. Владелец: художник. Интерфейс mat/hasMat/MAT_NAMES менять нельзя.
import * as THREE from 'three';
const FLAT = {
  wood_desk: '#7a4526', wood_light: '#c48a4f', wood_dark: '#4a2a1a', floor: '#b98a5c', wall_upper: '#f0dfbd', wall_panel: '#7fae9b', ceiling: '#efe6d2', plaster: '#e8dcc2',
  metal: '#b9b9b4', metal_dark: '#4b4a48', brass: '#c99a45', chrome: '#dddddd', enamel_red: '#c2342b', enamel_cream: '#efe0bd', enamel_mint: '#8fc0ac', plastic_black: '#26221f', plastic_cream: '#e9d9b8', plastic_red: '#c8372d', plastic_grey: '#8d8a84', rubber: '#1e1b1a',
  choco: '#5a2f1a', choco_dark: '#35190e', choco_wet: '#4a2412', caramel: '#d9902f', wafer: '#e0b169', foil_gold: '#d8a640', wrapper_red: '#c5281f',
  paper: '#f6efdf', cardboard: '#b98d5a', leather: '#6e3522', fabric_red: '#9c2f2a', fabric_grey: '#77736c', fabric_mint: '#7da796', carpet: '#8c3a2c', leaf: '#4e7a3a', soil: '#3a261a', ceramic_white: '#f4efe6', tile_factory: '#dfe5dc', concrete: '#a39c90', brick: '#a85f43', glass: '#dff2ee',
};
export const MAT_NAMES = Object.keys(FLAT);
const cache = new Map();
export const hasMat = n => n in FLAT;
export function mat(name) {
  if (!hasMat(name)) throw new Error('нет материала ' + name);
  if (!cache.has(name)) { const glass = name === 'glass'; const m = new THREE.MeshStandardMaterial({ color: FLAT[name], roughness: 0.7, transparent: glass, opacity: glass ? 0.15 : 1 }); m.name = name; cache.set(name, m); }
  return cache.get(name);
}
export async function loadTextures() {}
