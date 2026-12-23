// Частицы: фантики-конфетти и капли/пузыри. Два InstancedMesh, без выделений памяти в update.
import * as THREE from 'three';
import { INK } from './decor-posters.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
export class Particles {
  constructor(geo, mat, n, { spin = 0 } = {}) {
    this.n = n; this.spin = spin; this.next = 0; this.a = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, life: 0, max: 1, g: 0, drag: 0, rx: 0, rz: 0, floor: 0.01 }));
    const m = this.mesh = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.visible = false; m.userData.dynamic = true;
    C.set('#fff'); for (let i = 0; i < n; i++) m.setColorAt(i, C);
  }
  emit(x, y, z, vx, vy, vz, { s = 0.01, life = 1, g = 9.8, drag = 0, color = '#fff', floor = 0.012 } = {}) {
    const i = this.next, p = this.a[i]; this.next = (i + 1) % this.n;
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = s; p.life = p.max = life; p.g = g; p.drag = drag; p.floor = floor; p.rx = Math.random() * 6; p.rz = Math.random() * 6;
    this.mesh.setColorAt(i, C.set(color)); this.mesh.instanceColor.needsUpdate = true; this.mesh.visible = true;
  }
  update(dt) {
    if (!this.mesh.visible) return; let any = false;
    for (let i = 0; i < this.n; i++) {
      const p = this.a[i]; let s = 0;
      if (p.life > 0) {
        any = true; p.life -= dt; const k = Math.exp(-p.drag * dt); p.vy -= p.g * dt; p.vx *= k; p.vy *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < p.floor) { p.y = p.floor; p.vx = p.vy = p.vz = 0; } else { p.rx += this.spin * dt; p.rz += this.spin * 0.7 * dt; }
        s = p.s * Math.min(1, Math.max(p.life, 0) * 5);
      }
      E.set(p.y <= p.floor ? -1.5 : p.rx, this.spin ? p.rz : 0, 0); M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E), S.setScalar(Math.max(s, 1e-5))); this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true; if (!any) this.mesh.visible = false;
  }
}
/** Фантик: середина и два веера-хвостика, размер около 1. */
function wrapperGeo() {
  const v = [-0.5, -0.28, 0, 0.5, -0.28, 0, 0.5, 0.28, 0, -0.5, -0.28, 0, 0.5, 0.28, 0, -0.5, 0.28, 0, 0.5, 0, 0, 1, -0.4, 0.12, 1, 0.4, -0.12, -0.5, 0, 0, -1, 0.4, 0.12, -1, -0.4, -0.12];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
export function createFx() {
  const conf = new Particles(wrapperGeo(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.45 }), 150, { spin: 7 });
  const puff = new Particles(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshStandardMaterial({ roughness: 0.35 }), 70);
  const cols = [INK.red, INK.caramel, INK.cream, INK.mint, '#e9b34f'], r = (a, b) => a + Math.random() * (b - a);
  return {
    meshes: [conf.mesh, puff.mesh], puff,
    confetti(x, y, z, dirX, n = 60) { for (let i = 0; i < n; i++) conf.emit(x, y, z, dirX * r(0.3, 2.6), r(1.2, 4.6), r(-0.6, 1.8), { s: r(0.024, 0.044), life: r(2.4, 4.2), g: 5, drag: 1.9, color: cols[i % 5] }); },
    drip(x, y, z, color = INK.dark, spread = 0.02, floor = 0.012) { puff.emit(x + r(-spread, spread), y, z + r(-spread, spread), 0, -0.2, 0, { s: r(0.007, 0.013), life: 0.7, color, floor }); },
    update(dt) { conf.update(dt); puff.update(dt); },
  };
}
