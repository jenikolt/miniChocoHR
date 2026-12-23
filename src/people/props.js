// Предметы в правой кисти. Геометрия и материалы общие на всех людей.
import * as THREE from 'three';
import { canvasMat, wrapText } from '../core/kit.js';
import { SPEC, model } from '../core/models.js';

let paper = null;
const resumeMat = () => (paper ??= canvasMat(256, 362, (g, w, h) => {
  g.fillStyle = '#f8f2e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#35190e'; g.font = '26px "Dela Gothic One"'; g.fillText('РЕЗЮМЕ', 20, 44); g.fillStyle = '#c5281f'; g.fillRect(20, 54, 130, 4);
  g.fillStyle = '#7fae9b'; g.fillRect(172, 20, 64, 78); g.fillStyle = '#f0dfbd'; g.beginPath(); g.arc(204, 50, 15, 0, 7); g.fill(); g.beginPath(); g.arc(204, 98, 26, Math.PI, 0); g.fill();
  g.fillStyle = '#6b5648'; g.font = '600 24px Caveat'; wrapText(g, 'Прошу взять. Палочки держу правой.', 20, 90, 140, 24, 4); g.fillStyle = 'rgba(53,25,14,.45)'; for (let i = 0; i < 15; i++) g.fillRect(20, 176 + i * 11, 216 - ((i * 53) % 90), 3.5);
}, { double: true }));
/** Возвращает Object3D, ориентированный для правой кисти (пальцы −Y, большой палец +Z, ладонь +X). */
export function makeProp(name) {
  const g = new THREE.Group(); g.name = 'prop:' + name;
  if (name === 'resume') { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297, 1, 6), resumeMat()), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.014 * Math.cos(p.getY(i) * 9)); m.geometry.computeVertexNormals(); m.matrixAutoUpdate = false; m.matrix.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(0.012, -0.145, 0); m.castShadow = true; m.userData.own = true; g.add(m); return g; }
  const key = name === 'stick' ? 'twips_stick' : name; if (!SPEC[key]) { console.warn('нет предмета', name); return g; }
  const m = model(key), s = SPEC[key]; if (s[0] > s[1] * 2) { m.rotation.y = Math.PI / 2; m.position.set(0.012, -0.012 - s[1] / 2, key === 'twips_stick' ? 0.058 : 0.03); } else m.position.set(0.045, -0.01 - s[1] / 2, 0.01); g.add(m); return g;
}
