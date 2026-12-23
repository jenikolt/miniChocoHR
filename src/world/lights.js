// Свет кабинета: один теневой источник, полусфера, плафон и настольная лампа.
import * as THREE from 'three';
import { damp } from '../core/tween.js';

// Ключевые часы смены: утро, полдень, вечер.
const KEYS = [
  { key: '#ffe6c4', ki: 2.05, x: -2.1, sky: '#f6ecdc', gnd: '#8a5f45', hi: 0.72, top: 1.6 },
  { key: '#fff1dc', ki: 2.25, x: -1.5, sky: '#fff3e0', gnd: '#94694c', hi: 0.76, top: 1.4 },
  { key: '#ffb67c', ki: 1.2, x: -2.5, sky: '#d9c3bb', gnd: '#7d4a36', hi: 0.43, top: 4.2 },
].map(k => ({ ...k, key: new THREE.Color(k.key), sky: new THREE.Color(k.sky), gnd: new THREE.Color(k.gnd) }));

export function createLights(ctx) {
  const group = new THREE.Group(); group.name = 'lights';
  const key = new THREE.DirectionalLight('#fff', 2.2); key.castShadow = true; key.position.set(-1.5, 4.3, 2.5); key.target.position.set(0.1, 0.8, -2);
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 3.1, bottom: -3.1, near: 0.6, far: 9.5 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.018; key.shadow.radius = 3.5;
  const hemi = new THREE.HemisphereLight('#fff', '#888', 0.8);
  const top = new THREE.PointLight('#ffdfb0', 2, 5.5, 1.7); top.position.set(0, 2.45, -2.1);
  const lamp = new THREE.PointLight('#ffb765', 0, 2.6, 1.8); lamp.position.set(-0.82, 1.1, -0.72);
  group.add(key, key.target, hemi, top, lamp);
  let lampTo = 0;
  function setDayTime(k) {
    k = THREE.MathUtils.clamp(k, 0, 1) * 2; const i = Math.min(1, Math.floor(k)), f = k - i, a = KEYS[i], b = KEYS[i + 1], n = p => a[p] + (b[p] - a[p]) * f;
    key.color.lerpColors(a.key, b.key, f); key.intensity = n('ki'); key.position.x = n('x');
    hemi.color.lerpColors(a.sky, b.sky, f); hemi.groundColor.lerpColors(a.gnd, b.gnd, f); hemi.intensity = n('hi'); top.intensity = n('top');
    ctx.stage?.wake?.();
  }
  setDayTime(0.25);
  return { group, key, setDayTime, lampOn(on) { lampTo = on ? 1.1 : 0; ctx.stage?.wake?.(); }, update(dt) { lamp.intensity = damp(lamp.intensity, lampTo, 14, dt); } };
}
