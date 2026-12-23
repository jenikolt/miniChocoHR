// Живой цех за стеклом: лента, робот, водопад, мешалки, пар и настроения смены.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, card, cyl, dynamic, group, lathe, mergeStatic, mesh, sphere, box } from '../core/kit.js';
import { model } from '../core/models.js';
import { damp } from '../core/tween.js';
import { flowChoco, mat } from './mats.js';
import { buildHall, buildKettle, buildMachines, F } from './factory-parts.js';
import { ROOM } from './room-util.js';

const STICKS = 17, STEP = 0.44, BARS = 13, PUFFS = 12, HIT = -1.5;
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const flat = g => (g.index ? g.toNonIndexed() : g);

function stickGeo() { // вафельная палочка, окунутая в шоколад
  const w = new RoundedBoxGeometry(0.075, 0.05, 0.4, 1, 0.012), c = new RoundedBoxGeometry(0.105, 0.075, 0.29, 3, 0.034); c.translate(0, 0.006, -0.05);
  return mergeGeometries([tint(flat(w), '#e8b565'), tint(flat(c), '#5a2a14')]);
}
function barGeo() { // батончик в обёртке на крючке
  const b = new RoundedBoxGeometry(0.17, 0.42, 0.08, 2, 0.03), e = [1, -1].map(s => { const g = new THREE.BoxGeometry(0.19, 0.06, 0.012); g.translate(0, s * 0.235, 0); return tint(flat(g), '#d8a640'); }), s = new THREE.BoxGeometry(0.174, 0.11, 0.084), h = new THREE.BoxGeometry(0.014, 0.2, 0.014); h.translate(0, 0.36, 0);
  const all = mergeGeometries([tint(flat(b), '#c5281f'), ...e, tint(flat(s), '#fff0cf'), tint(flat(h), '#777777')]); all.translate(0, -0.46, 0); all.scale(0.86, 0.86, 0.86); return all;
}
function worker() { // технолог с образцовой палочкой
  const g = group({ name: 'worker' }), n = { cast: false };
  lathe([[0.2, 0], [0.21, 0.3], [0.17, 0.75], [0.19, 0.95], [0.12, 1.08], [0.06, 1.12]], mat('ceramic_white'), { ...n, seg: 18, pos: [0, 0.25, 0], parent: g }); for (const s of [-1, 1]) cyl(0.06, 0.07, 0.28, mat('choco_dark'), { ...n, seg: 10, pos: [s * 0.09, 0.14, 0], parent: g });
  sphere(0.14, mat('caramel'), { ...n, seg: 16, rings: 12, pos: [0, 1.5, 0], parent: g }); lathe([[0.14, 0], [0.145, 0.09], [0.19, 0.16], [0.17, 0.26], [0.001, 0.29]], mat('ceramic_white'), { ...n, seg: 18, pos: [0, 1.57, 0], parent: g });
  box(1.1, 0.12, 0.12, mat('wafer'), { ...n, pos: [0.1, 1.22, 0.2], r: 0.03, parent: g }); box(0.8, 0.15, 0.15, mat('choco'), { ...n, pos: [0.2, 1.22, 0.2], r: 0.05, parent: g }); return mergeStatic(g);
}

/** Склеить узел с детьми (кроме уже склеенных) в один меш с цветом вершин. */
function flatten(part, material) {
  const inv = part.matrixWorld.clone().invert(), geos = [], dead = [];
  (function walk(o) { if (o.userData.flat) return; if (o.isMesh) { const g = new THREE.BufferGeometry(), src = flat(o.geometry.clone()); for (const n of ['position', 'normal']) g.setAttribute(n, src.attributes[n]); geos.push(tint(g.applyMatrix4(inv.clone().multiply(o.matrixWorld)), o.material.map ? '#efe0bd' : o.material.color)); dead.push(o); } o.children.forEach(walk); })(part);
  dead.forEach(o => o.removeFromParent()); if (geos.length) part.add(mesh(mergeGeometries(geos), material, { cast: false })); part.userData.flat = true;
}

export function createFactory(ctx) {
  const root = group({ name: 'factory' }), st = group({ parent: root }), rng = ctx.rng.fork(); buildHall(st); buildMachines(st);
  const k1 = buildKettle(st, -0.62, 1.5, -8.5, 0.62, 'brass', 'choco_wet'), k2 = buildKettle(st, -5.7, 1.5, -8.6, 0.62, 'brass', 'choco_wet'); mergeStatic(st);
  for (const k of [k1, k2]) { mergeStatic(k.rot); dynamic(k.rot); k.holder.add(k.rot); }
  if (ctx.scene && !ctx.scene.fog) ctx.scene.fog = new THREE.Fog('#a9764c', 7, 25);
  // Лента
  const B = F.belt, L = B.x1 - B.x0, beltTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#e9ddc2'; c.fillRect(0, 0, w, h); c.fillStyle = '#cdbd9c'; for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 5, h); c.fillStyle = 'rgba(197,40,31,.75)'; c.fillRect(0, 58, w, 3); c.fillStyle = 'rgba(90,42,20,.18)'; for (let i = 0; i < 26; i++) c.fillRect((i * 83) % w, (i * 37) % h, 9, 3); }, { repeat: [L / 0.88, 1] });
  mesh(new THREE.PlaneGeometry(L, B.w), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.6 }), { cast: false, receive: false, pos: [(B.x0 + B.x1) / 2, B.y - 0.02, B.z], rot: [B.tilt - Math.PI / 2, 0, 0], parent: root });
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), im = (geo, m, n) => { const q = new THREE.InstancedMesh(geo, m, n); q.frustumCulled = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(q); return q; };
  const sticks = im(stickGeo(), paint, STICKS), data = Array.from({ length: STICKS }, (_, i) => ({ x: B.x0 + i * STEP, lean: 0, fly: -1, gone: false })), roll = s => { s.lean = rng.chance(0.2) ? rng.float(0.55, 0.8) : rng.float(-0.03, 0.03); s.fly = -1; s.gone = false; }; data.forEach(roll);
  data.forEach((s, i) => { if (i % 6 === 3 && s.x < HIT - 0.5) s.lean = 0.65; else if (s.lean > 0.3) s.lean = 0; });
  const bars = im(barGeo(), paint, BARS);
  // Водопад: полотно с перегибом через край желоба
  const [fx, fz] = F.fall, fallTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4f2411'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = (i * 97) % w, d = 3 + i % 7, l = i % 3; const q = c.createLinearGradient(x, 0, x + d, 0), col = l ? '122,66,34' : '38,15,6'; q.addColorStop(0, `rgba(${col},0)`); q.addColorStop(0.5, `rgba(${col},.75)`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; const y = (i * 53) % h, len = 90 + (i * 31) % 120; c.fillRect(x, y, d, len); c.fillRect(x, y - h, d, len); } }, { repeat: [1, 1] });
  const fg = new THREE.PlaneGeometry(1.3, 1.95, 26, 18); { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = Math.max(0, 0.5 - p.getY(i) / 1.95), w = 1 - 0.16 * v; p.setXYZ(i, x * w, 2.94 - v * 1.85, fz + 0.06 + Math.sqrt(v) * 0.26 + Math.sin(x * 17) * 0.028 + Math.sin(x * 41 + 1) * 0.012); } fg.computeVertexNormals(); }
  mesh(fg, new THREE.MeshStandardMaterial({ map: fallTex, roughness: 0.5, side: THREE.DoubleSide }), { cast: false, receive: false, pos: [fx, 0, 0], parent: root });
  // Робот-отбраковщик
  const robot = dynamic(group({ name: 'robot', pos: F.robot, scale: 1.05, parent: root })), body = model('sorter_robot'); robot.add(body); body.traverse(o => { if (o.isMesh) o.castShadow = false; });
  // Издалека хватает цвета вершин: 21 вызов отрисовки превращается в три
  const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.2 }), arm = body.getObjectByName('arm'), head = body.getObjectByName('head'); body.updateMatrixWorld(true);
  for (const part of [arm, head, body]) if (part) flatten(part, rm);
  const arm0 = arm?.rotation.clone(), head0 = head?.rotation.clone();
  // Технолог, диско-шар, маячок
  const man = dynamic(worker()); man.position.set(-5, 1.66, -11.9); root.add(man);
  const ball = dynamic(mesh(new THREE.IcosahedronGeometry(0.27, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.12, flatShading: true, envMap: ctx.scene?.environment ?? null, envMapIntensity: 2.2 }), { cast: false, pos: [-0.5, 4.6, -6.75], parent: root })); ball.visible = false;
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#5a1410' }), beacon = group({ pos: [-2.76, 1.86, -6.45], parent: root }); lathe([[0.09, 0], [0.09, 0.1], [0.06, 0.16], [0.001, 0.18]], beaconMat, { cast: false, parent: beacon }); cyl(0.11, 0.11, 0.04, mat('metal_dark'), { cast: false, parent: beacon });
  cyl(0.03, 0.03, 1.1, mat('metal_dark'), { cast: false, pos: [0, -0.56, 0], parent: beacon }); mergeStatic(beacon);
  const beamTex = canvasTex(128, 64, (c, w, h) => { const im2 = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / w * 2 - 1), v = Math.abs(y / h * 2 - 1), a = Math.max(0, 1 - v / (0.12 + u * 0.75)) * (1 - u) ** 1.4 * 255, i = (y * w + x) * 4; im2.data[i] = im2.data[i + 1] = im2.data[i + 2] = a; im2.data[i + 3] = 255; } c.putImageData(im2, 0, 0); });
  const add = (map, color) => new THREE.MeshBasicMaterial({ map, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const beam = mesh(new THREE.PlaneGeometry(4.4, 1.3), add(beamTex, '#ff3018'), { cast: false, receive: false, pos: [0, 0.09, 0], parent: beacon }); beam.visible = false;
  // Пар и ореолы ламп: сложение цветов, угасание через цвет экземпляра
  const softTex = canvasTex(64, 64, (c, w) => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#8a8a8a'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, w, w); });
  const steam = im(new THREE.PlaneGeometry(1, 1), add(softTex, '#ffffff'), PUFFS + 3), src = [[fx - 0.5, 1.2, fz + 0.5], [-0.62, 1.7, -8.2], [fx + 0.5, 1.2, fz + 0.4], [-5.7, 1.7, -8.3]], halo = [[-5.2, 3.35, -9.9], [-2.9, 3.35, -9.9], [-0.5, 3.35, -9.9]];
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), qa = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), one = new THREE.Vector3(1, 1, 1);
  // Стекло: лёгкая дымка и блики, ими же цех отделён от кабинета по тону
  const W = ROOM.win, gw = W.x1 - W.x0, gh = W.y1 - W.y0, glassTex = canvasTex(512, 272, (c, w, h) => { c.clearRect(0, 0, w, h); const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(60,26,8,.32)'); q.addColorStop(1, 'rgba(70,32,10,.12)'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,232,190,.05)'; for (const [x, d] of [[40, 46], [104, 14], [250, 60], [330, 12], [440, 36]]) { c.beginPath(); c.moveTo(x + 70, 0); c.lineTo(x + 70 + d, 0); c.lineTo(x + d - 40, h); c.lineTo(x - 40, h); c.fill(); } });
  const pane = card(gw, gh, new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, fog: false }), { receive: false, pos: [(W.x0 + W.x1) / 2, (W.y0 + W.y1) / 2, ROOM.zBack - 0.1], parent: root }); pane.renderOrder = 5;
  const light = new THREE.PointLight('#ffc27a', 14, 5.2, 1.4); light.position.set(-1.7, 3.2, -7.5); root.add(light);

  let mood = 'norm', speed = 0.3, dist = 0, chain = 0, spin = 0, sweep = -1, wave = 0, gap = 0; const warm = new THREE.Color('#ffc27a');
  const poseStick = (i, s) => {
    if (s.gone) { m4.makeScale(0, 0, 0); sticks.setMatrixAt(i, m4); return; }
    if (s.fly < 0) { eu.set(B.tilt, s.lean, 0); v3.set(s.x, B.y + 0.018 * Math.cos(B.tilt), B.z + 0.018 * Math.sin(B.tilt)); }
    else { const k = Math.min(s.fly, 1); eu.set(B.tilt + k * 5, s.lean + k * 2, k * 4); v3.set(s.x + (F.crate[0] - s.x) * k, B.y + (F.crate[1] + 0.12 - B.y) * k + Math.sin(k * Math.PI) * 0.55, B.z + (F.crate[2] - B.z) * k); }
    m4.compose(v3, qa.setFromEuler(eu), one); sticks.setMatrixAt(i, m4);
  };
  function update(dt, t) {
    const party = mood === 'party', alarm = mood === 'alarm'; speed = damp(speed, party ? 0.75 : alarm ? 0.03 : 0.3, 2.5, dt); const dx = speed * dt; dist += dx; chain = (chain + dx * 0.7) % 0.85; spin += dt * (party ? 3.2 : alarm ? 0.3 : 1.1);
    beltTex.offset.x = -(dist / 0.88) % 1; fallTex.offset.y = (fallTex.offset.y + dt * (party ? 0.8 : 0.42)) % 1;
    for (let i = 0; i < STICKS; i++) {
      const s = data[i]; if (s.fly >= 0) { s.fly += dt * 1.5; if (s.fly >= 1) s.gone = true; }
      const px = s.x; s.x += dx; if (s.lean > 0.3 && s.fly < 0 && px < HIT && s.x >= HIT) { s.fly = 0; }
      if (s.lean > 0.3 && sweep < 0 && s.fly < 0 && !s.gone && s.x < HIT && s.x > HIT - speed * 0.4) sweep = 0;
      if (s.x > B.x1 - 0.06) { s.x -= STICKS * STEP; roll(s); } poseStick(i, s);
    } sticks.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < BARS; i++) { const x = 0.45 - i * 0.85 - chain + 0.85; eu.set(0, party ? t * 3 + i : 0.25, Math.sin(t * (party ? 6 : 1.7) + i * 1.3) * (party ? 0.3 : 0.07)); v3.set(x, F.chain.y, F.chain.z); m4.compose(v3, qa.setFromEuler(eu), one); bars.setMatrixAt(i, m4); } bars.instanceMatrix.needsUpdate = true;
    flowChoco(t); k1.rot.rotation.y = spin; k2.rot.rotation.y = -spin * 0.8;
    // Робот: замах влево, иначе осматривает ленту
    let a = 0; if (sweep >= 0) { sweep += dt * 1.25; const k = Math.min(sweep, 1); a = k < 0.35 ? -k / 0.35 * 0.35 : k < 0.6 ? -0.35 + (k - 0.35) / 0.25 * 1.35 : 1 - (k - 0.6) / 0.4; if (sweep >= 1) sweep = -1; }
    wave = Math.max(0, wave - dt); const idle = Math.sin(t * 0.9) * 0.1; robot.rotation.y = arm ? a * -0.25 + (party ? Math.sin(t * 6) * 0.3 : 0) : a * -0.8 + idle; robot.position.y = F.robot[1] + (party ? Math.abs(Math.sin(t * 6)) * 0.07 : 0);
    if (arm) { const up = wave > 0 ? Math.min(1, wave * 2, (1.8 - wave) * 4) : 0; arm.rotation.set(arm0.x - Math.abs(a) * 0.75 + up * 0.4, arm0.y - a * 1.1, arm0.z - up * (2.2 + Math.sin(t * 12) * 0.3) - (party ? 1.2 + Math.sin(t * 6) * 0.8 : 0)); } if (head) head.rotation.y = head0.y + (sweep >= 0 ? -a * 0.4 : idle * 3);
    const mw = (t * 0.05) % 1, dir = mw < 0.5; man.position.x = dir ? -7.5 + mw * 2 * 8.5 : 1 - (mw - 0.5) * 2 * 8.5; man.rotation.y = dir ? 0.35 : Math.PI - 0.35; man.position.y = 1.66 + Math.abs(Math.sin(t * (party ? 9 : 5))) * (party ? 0.12 : 0.035);
    for (let i = 0; i < PUFFS; i++) { const p = src[i % 4], k = (t * 0.16 + i * 0.618) % 1, s = 0.5 + k * 1.3; v3.set(p[0] + Math.sin(i * 2.4 + k * 3) * 0.22, p[1] + k * 1.7, p[2] + 0.1 * (i % 3)); m4.compose(v3, q0, sc.set(s, s, 1)); steam.setMatrixAt(i, m4); const f = Math.sin(k * Math.PI) * (alarm ? 0.3 : 0.17); if (party) col.setHSL((i * 0.27 + t * 0.2) % 1, 1, f * 1.7); else col.setRGB(f, f * 0.93, f * 0.82); steam.setColorAt(i, col); }
    for (let i = 0; i < 3; i++) { v3.fromArray(halo[i]); m4.compose(v3, q0, sc.set(1.5, 1.5, 1)); steam.setMatrixAt(PUFFS + i, m4); if (party) col.setHSL((t * 0.4 + i * 0.21) % 1, 1, 0.42); else if (alarm) col.setRGB(0.35, 0.05, 0.02); else col.setRGB(0.42, 0.27, 0.12); steam.setColorAt(PUFFS + i, col); } steam.instanceMatrix.needsUpdate = true; steam.instanceColor.needsUpdate = true;
    if (party) { light.color.setHSL((t * 0.35) % 1, 0.85, 0.55); light.intensity = 60 + Math.sin(t * 12) * 14; } else if (alarm) { light.color.setRGB(1, 0.12, 0.06); light.intensity = 16 + Math.sin(t * 7) * 11; } else { light.color.lerp(warm, Math.min(1, dt * 3)); light.intensity = damp(light.intensity, 14, 3, dt); }
    gap = damp(gap, party ? 1 : 0, 2.5, dt); ball.visible = gap > 0.02; ball.position.y = 4.6 - gap * 2.5; ball.rotation.y = t * 1.3; if (alarm) beam.rotation.y = t * 4.2;
  }
  function setMood(m) { mood = m; beam.visible = m === 'alarm'; beaconMat.color.set(m === 'alarm' ? '#ff4a2a' : '#5a1410'); ctx.stage.wake(1); }
  update(0, 0); let n = 0; const SAY = ['Отбраковщик машет в ответ. Правой. Проверено.', 'Робот принципиальный: влево не смотрит, только сбрасывает.', 'Лента идёт направо. Как и положено.'];
  const items = [{ id: 'factory', object: pane, label: 'Постучать в стекло', use() { if (wave > 0) return; wave = 1.8; ctx.audio.play('robot', { gain: 0.6, pan: -0.3 }); ctx.say(SAY[n++ % 3]); ctx.stage.wake(2); } }];
  return { group: root, items, update, setMood };
}
