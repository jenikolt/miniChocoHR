// Запекание цвета, шероховатости и металличности в вершины: предмет из пяти материалов рисуется одним вызовом.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeStatic, mesh } from '../core/kit.js';
import { hasMat } from './mats.js';
import { MEANS } from './textures/images.js';

let material = null;
function bakedMat() {
  if (material) return material; material = new THREE.MeshStandardMaterial({ vertexColors: true, name: 'desk-baked' });
  material.onBeforeRender = function (r, scene) { if (!this.envMap && scene.environment) this.envMap = scene.environment; };
  material.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rme; varying vec3 vRme;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRme = rme;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRme;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRme.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRme.y;')
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/\* envMapIntensity/g, '* vRme.z'));
  };
  return material;
}
/** Общие материалы из mat() → один меш с цветом в вершинах. keep — имена, которым важна текстура. Подвижные поддеревья не трогает. */
export function bake(root, keep = []) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), geos = [], dead = [], mx = new THREE.Matrix4(); let cast = false, receive = false;
  (function walk(o) {
    if ((o.userData.dynamic && o !== root) || !o.visible) return; o.children.forEach(walk); const m = o.material;
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || !m.name || !hasMat(m.name) || m.transparent || keep.includes(m.name)) return;
    const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, n = src.attributes.position.count, g = new THREE.BufferGeometry(), c = m.color.clone(), mean = m.map && MEANS[m.map.name.split(',')[0]]; if (mean) { c.r *= mean[0]; c.g *= mean[1]; c.b *= mean[2]; }
    const fill = (...v) => { const a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = v[i % 3]; return new THREE.BufferAttribute(a, 3); }, copy = a => { const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = a.getComponent(i, k); return new THREE.BufferAttribute(out, 3); };
    g.setAttribute('position', copy(src.attributes.position)); g.setAttribute('normal', copy(src.attributes.normal)); g.setAttribute('color', fill(c.r, c.g, c.b)); g.setAttribute('rme', fill(m.roughness, m.metalness, m.onBeforeRender.length ? m.envMapIntensity : 0.35)); g.applyMatrix4(mx.multiplyMatrices(inv, o.matrixWorld));
    if (mx.determinant() < 0) for (const a of Object.values(g.attributes)) for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const q = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, q); }
    geos.push(g); dead.push(o); cast ||= o.castShadow; receive ||= o.receiveShadow;
  })(root);
  if (geos.length) { dead.forEach(o => o.removeFromParent()); root.add(mesh(mergeVertices(mergeGeometries(geos), 1e-5), bakedMat(), { cast, receive, name: 'baked' })); }
  return mergeStatic(root);
}
