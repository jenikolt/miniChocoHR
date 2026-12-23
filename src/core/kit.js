// Строительный набор: примитивы с UV в метрах, холсты-текстуры, склейка статики.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Проекция UV по осям: 1 единица UV = 1 метр / scale. Все материалы из mats.js рассчитаны на UV в метрах. */
export function uvMeters(geo, scale = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.copy(b).sub(a).cross(c.clone().sub(a)); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    [a, b, c].forEach((v, k) => { const [s, t] = y >= x && y >= z ? [v.x, -v.z] : x >= z ? [v.z, v.y] : [v.x, v.y]; uv[(i + k) * 2] = s * scale; uv[(i + k) * 2 + 1] = t * scale; });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/** mesh(geo, mat, {pos:[x,y,z], rot:[x,y,z], scale, parent, cast=true, receive=true, name}) */
export function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat); place(m, o);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; return m;
}
export function place(obj, o = {}) {
  if (o.pos) obj.position.set(...o.pos); if (o.rot) obj.rotation.set(...o.rot);
  if (o.scale != null) typeof o.scale === 'number' ? obj.scale.setScalar(o.scale) : obj.scale.set(...o.scale);
  if (o.name) obj.name = o.name; if (o.parent) o.parent.add(obj); return obj;
}
export const group = (o = {}, ...kids) => { const g = place(new THREE.Group(), o); if (kids.length) g.add(...kids); return g; };
/** Брусок со скруглением r (м). UV в метрах. */
export const box = (w, h, d, mat, o = {}) => mesh(uvMeters(o.r === 0 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, o.seg ?? 2, Math.min(o.r ?? 0.006, w / 2.01, h / 2.01, d / 2.01))), mat, o);
export const cyl = (rTop, rBottom, h, mat, o = {}) => mesh(new THREE.CylinderGeometry(rTop, rBottom, h, o.seg ?? 24, 1, o.open ?? false), mat, o);
export const sphere = (r, mat, o = {}) => mesh(new THREE.SphereGeometry(r, o.seg ?? 24, o.rings ?? 16), mat, o);
/** Тело вращения. pts: [[радиус, высота], ...] снизу вверх; smooth — сгладить сплайном. */
export function lathe(pts, mat, o = {}) {
  let v = pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y));
  if (o.smooth) v = new THREE.SplineCurve(v).getPoints(o.smooth === true ? pts.length * 5 : o.smooth).map(q => new THREE.Vector2(Math.max(q.x, 0.0001), q.y));
  return mesh(new THREE.LatheGeometry(v, o.seg ?? 28), mat, o);
}
/** Трубка по точкам [[x,y,z],...] */
export const tube = (pts, r, mat, o = {}) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), o.closed ?? false), o.steps ?? pts.length * 6, r, o.seg ?? 8, o.closed ?? false), mat, o);
/** Прямоугольник лицом в +Z, UV 0..1 — для картинок и холстов. */
export const card = (w, h, mat, o = {}) => mesh(new THREE.PlaneGeometry(w, h), mat, { cast: false, ...o });

/** canvasTex(w, h, (ctx, w, h) => {...}) → CanvasTexture (sRGB). tex.redraw(fn?) перерисовывает. */
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...[].concat(o.repeat, o.repeat).slice(0, 2)); }
  t.redraw = (fn = draw) => { g.setTransform(1, 0, 0, 1, 0, 0); fn(g, w, h); t.needsUpdate = true; return t; };
  t.redraw(); return t;
}
export const canvasMat = (w, h, draw, o = {}) => new THREE.MeshStandardMaterial({ map: canvasTex(w, h, draw, o), roughness: o.roughness ?? 0.85, transparent: !!o.transparent, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
/** Перенос текста по словам; возвращает y после последней строки. */
export function wrapText(g, text, x, y, maxW, lineH, maxLines = 99) {
  let line = '', n = 0;
  for (const para of String(text).split('\n')) { for (const w of para.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lineH; line = w; if (++n >= maxLines) return y; } else line = t; } g.fillText(line, x, y); y += lineH; line = ''; if (++n >= maxLines) return y; }
  return y;
}

/** Пометить поддерево как подвижное: не склеивается и пересчитывает матрицы. */
export const dynamic = obj => { obj.userData.dynamic = true; return obj; };
/** Склеить всю неподвижную геометрию группы по материалам. Поддеревья с userData.dynamic, скины, инстансы не трогает. */
export function mergeStatic(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), bins = new Map(), dead = [];
  (function walk(o) {
    if (o.userData.dynamic || !o.visible) return;
    if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.children.length) {
      const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join();
      if (!bins.has(key)) bins.set(key, []); bins.get(key).push(o);
    }
    o.children.forEach(walk);
  })(root);
  for (const list of bins.values()) {
    if (list.length < 2) continue; const src = list[0], needColor = src.material.vertexColors;
    const geos = list.map(m => {
      const g0 = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, g = new THREE.BufferGeometry(), n = g0.attributes.position.count;
      const f32 = (a, size, def) => { const out = new Float32Array(n * size).fill(def); if (a) for (let i = 0; i < n; i++) for (let k = 0; k < Math.min(size, a.itemSize); k++) out[i * size + k] = a.getComponent(i, k); return new THREE.BufferAttribute(out, size); };
      g.setAttribute('position', f32(g0.attributes.position, 3, 0)); g.setAttribute('normal', f32(g0.attributes.normal, 3, 0)); g.setAttribute('uv', f32(g0.attributes.uv, 2, 0));
      if (needColor) g.setAttribute('color', f32(g0.attributes.color, 3, 1));
      const mx = inv.clone().multiply(m.matrixWorld); g.applyMatrix4(mx);
      if (mx.determinant() < 0) for (const a of Object.values(g.attributes)) for (let i = 0; i < n; i += 3) for (let k = 0; k < a.itemSize; k++) { const q = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, q); }
      return g;
    });
    const m = mesh(mergeVertices(mergeGeometries(geos), 1e-5), src.material, { cast: src.castShadow, receive: src.receiveShadow, name: 'merged:' + (src.material.name || '?') });
    m.renderOrder = src.renderOrder; root.add(m); dead.push(...list);
  }
  dead.forEach(m => m.removeFromParent()); return root;
}
export function dispose(root) { root.removeFromParent(); root.traverse(o => { if (o.isMesh && !o.userData.sharedGeo) o.geometry.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
