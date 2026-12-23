// Общие мелочи стола: реплики без повторов, зоны щелчка, инстансы моделей, частицы.
import * as THREE from 'three';
import { dynamic, mesh } from '../core/kit.js';
import { model } from '../core/models.js';
import { bake } from './desk-bake.js';

/** Случайная реплика, никогда не та же, что в прошлый раз. */
export function picker(rng, arr) { let last = -1; return () => { let i = rng.int(0, arr.length - 1); if (i === last) i = (i + 1) % arr.length; last = i; return arr[i]; }; }

/** Склеить внутренности и пометить группу подвижной. */
export const dyn = (g, cast = true) => { bake(g); if (!cast) g.traverse(o => { o.castShadow = false; }); return dynamic(g); };

// material.visible=false: рендерер пропускает меш (0 вызовов), а Raycaster его видит.
const HIT = new THREE.MeshBasicMaterial({ name: 'hit' }); HIT.visible = false;
/** add(id, label, [w,h,d], центр основания [x,y,z], use, parent?) — предмет с зоной щелчка не меньше 6 см и защитой от повторов. */
export function itemMaker(items, parent) {
  return (id, label, [w, h, d], [x, y, z], use, par = parent) => {
    const H = Math.max(h, 0.06), m = dynamic(mesh(new THREE.BoxGeometry(Math.max(w, 0.06), H, Math.max(d, 0.06)), HIT, { pos: [x, y + H / 2, z], parent: par, cast: false, receive: false, name: 'hit:' + id }));
    let busy = false; const it = { id, object: m, label, async use(ctx) { if (busy) return; busy = true; try { await use(ctx); } finally { busy = false; } } };
    items.push(it); return it;
  };
}

/** Много копий одной модели одним InstancedMesh: begin(), add(matrix)…, end(). */
export function instanced(name, count, parent, cast = false) {
  const src = bake(model(name)), one = src.children.find(m => m.isMesh), im = dynamic(new THREE.InstancedMesh(one.geometry, one.material, count)); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; parent.add(im);
  return { begin() { im.count = 0; }, add(mx) { im.setMatrixAt(im.count++, mx); }, end() { im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; } };
}

let softTex = null;
function soft() {
  if (softTex) return softTex; const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = r; g.fillRect(0, 0, n, n);
  softTex = new THREE.CanvasTexture(c); softTex.colorSpace = THREE.SRGBColorSpace; return softTex;
}
export const softTexture = soft;

/**
 * Частицы без выделений памяти: puff — светящиеся билборды (пар, искры, пламя), bit — твёрдые крошки с падением.
 * У родителя не должно быть поворота. Пустые пулы не рисуются.
 */
export function createFx(ctx, parent, { puffs = 0, bits = 0, floor = 0 } = {}) {
  const mk = (n, geo, material) => { const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; m.visible = false; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(m); dynamic(m); return m; };
  const N = 13, P = puffs ? { m: mk(puffs, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })), d: new Float32Array(puffs * N), n: 0, max: puffs } : null;
  const B = bits ? { m: mk(bits, new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 })), d: new Float32Array(bits * N), n: 0, max: bits } : null;
  if (P) P.m.renderOrder = 5;
  const col = new THREE.Color(), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  const put = (S, x, y, z, vx, vy, vz, a, b, ttl, color) => { if (!S || S.n >= S.max) return; const o = S.n++ * N, d = S.d; col.set(color); d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = 0; d[o + 7] = ttl; d[o + 8] = a; d[o + 9] = b; d[o + 10] = col.r; d[o + 11] = col.g; d[o + 12] = col.b; };
  function run(S, dt, solid) {
    if (!S) return; const d = S.d;
    for (let i = 0; i < S.n; i++) {
      const o = i * N; if ((d[o + 6] += dt) >= d[o + 7]) { S.n--; d.copyWithin(o, S.n * N, S.n * N + N); i--; continue; }
      if (solid) d[o + 4] -= 2.6 * dt; // тяжесть мультяшная, медленнее настоящей
      d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      const k = d[o + 6] / d[o + 7]; let sz;
      if (solid) { sz = d[o + 8] * Math.min(1, (1 - k) * 5); const f = floor + d[o + 8] * 0.6; if (d[o + 1] < f) { d[o + 1] = f; d[o + 4] *= -0.3; d[o + 3] *= 0.5; d[o + 5] *= 0.5; } e.set(d[o + 9] * 9 + d[o] * 60, d[o + 9] * 5, d[o + 2] * 60); q.setFromEuler(e); s.set(sz, sz * 0.7, sz * 0.9); col.setRGB(d[o + 10], d[o + 11], d[o + 12]); }
      else { sz = d[o + 8] + (d[o + 9] - d[o + 8]) * k; q.copy(ctx.stage.camera.quaternion); s.setScalar(sz); const a = Math.min(1, k * 6) * (1 - k); col.setRGB(d[o + 10] * a, d[o + 11] * a, d[o + 12] * a); }
      S.m.setMatrixAt(i, mx.compose(v.set(d[o], d[o + 1], d[o + 2]), q, s)); S.m.setColorAt(i, col);
    }
    S.m.count = S.n; if ((S.m.visible = S.n > 0)) { S.m.instanceMatrix.needsUpdate = true; S.m.instanceColor.needsUpdate = true; }
  }
  return {
    /** puff(x,y,z, vx,vy,vz, размерОт, размерДо, жизнь, цвет) */
    puff: (...a) => put(P, ...a),
    /** bit(x,y,z, vx,vy,vz, размер, случайность, жизнь, цвет) */
    bit: (...a) => put(B, ...a),
    update(dt) { run(P, dt, false); run(B, dt, true); },
    clear() { for (const S of [P, B]) if (S) { S.n = 0; S.m.count = 0; S.m.visible = false; } },
  };
}
