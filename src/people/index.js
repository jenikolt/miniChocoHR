// Персонажи: createPerson(ctx, look) собирает человека по описанию из randomLook().
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { Mesher, personMat } from './mesher.js';
import { makeRig, metrics } from './rig.js';
import { buildHead, makeFace, paintFace } from './head.js';
import { makeMouth } from './mouth.js';
import { buildBeard, buildHair } from './hair.js';
import { buildGlasses, buildHat } from './hats.js';
import { buildOutfit } from './outfit.js';
import { MOODS, makeAnimator } from './anim.js';
import { GESTURES } from './gestures.js';
import { makeProp } from './props.js';
export { randomLook, ARCHETYPES } from './look.js';
export { createVideoCall, VIDEO_BGS } from './video.js';
export { MOODS, GESTURES };

let lensMat = null;
export function createPerson(ctx, look) {
  const rng = makeRng(look.seed), rnd = rng.next, group = new THREE.Group(); group.name = 'person'; group.userData.dynamic = true;
  const F = makeFace(look), M = metrics(look, F), rig = makeRig(M);
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024);
  const body = new Mesher(), head = new Mesher(), lens = new Mesher(), jaw = [], sm = []; head.morphs = [{ fn: F.jaw, data: jaw }, { fn: F.smile, data: sm }];
  buildOutfit(body, M, look, g, rnd); buildHead(head, F, look); buildHair(head, F, M, look, rnd); buildBeard(head, F, look, rnd); buildHat(head, F, M, look, rnd); buildGlasses(head, lens, F, look); paintFace(g, F, look, rnd);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const mat = personMat(map), own = [mat];
  const skin = (m, name, material, bindY) => { const s = new THREE.SkinnedMesh(m.build(), material); s.name = name; s.castShadow = s.receiveShadow = true; s.frustumCulled = false; group.add(s); s.bind(rig.skeleton, new THREE.Matrix4().makeTranslation(0, bindY, 0)); return s; };
  group.add(rig.B.hips); const headY = rig.abs.head.y; skin(body, 'body', mat, 0); const headMesh = skin(head, 'head', mat, headY); headMesh.updateMorphTargets();
  if (lens.count) { const dark = look.glasses === 'dark', lm = dark ? new THREE.MeshStandardMaterial({ color: '#0e0a0a', roughness: 0.06, transparent: true, opacity: 0.955 }) : (lensMat ??= new THREE.MeshStandardMaterial({ color: '#eaf6f4', roughness: 0.04, transparent: true, opacity: 0.13, depthWrite: false })); if (dark) own.push(lm); const l = skin(lens, 'lens', lm, headY); l.castShadow = false; }
  const mouth = makeMouth(F, look, mat); rig.B.head.add(mouth.mesh);
  const tall = { chef: 0.13, tophat: 0.15, barhood: 0.1, helmet: 0.03, fedora: 0.06, nightcap: 0.05 }[look.hat] ?? 0.02, headAnchor = new THREE.Object3D(); headAnchor.position.set(0, F.top + 0.09 + tall, 0); rig.B.head.add(headAnchor);
  const handAnchor = new THREE.Object3D(), q = M.hand; handAnchor.position.set(0.02 * q, -0.065 * q, 0.004 * q); rig.B.handR.add(handAnchor);

  let prop = null, held = null; const clearProp = () => { if (!prop) return; prop.removeFromParent(); prop.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); prop = null; };
  const setProp = (n, temp) => { const want = n ?? (temp ? held : null); if (prop?.userData.n === want) return; clearProp(); if (want) { prop = makeProp(want); prop.userData.n = want; handAnchor.add(prop); } anim.st.holding = !!held; };
  const anim = makeAnimator({ ctx, group, rig, mouth, headMesh, look, rnd: rng.fork().next, setProp, F }); let dead = false;
  anim.update(0.001);
  return {
    group, look, headAnchor, handAnchor, update: (dt, t) => anim.update(dt, t), walk: anim.walk, sit: anim.sit, stand: anim.stand, turnTo: anim.turnTo, talk: anim.talk, mood: anim.mood, gesture: anim.gesture, lookAt: anim.lookAt, setSeated: anim.setSeated, hold(n) { held = n || null; setProp(held); },
    get seated() { return anim.st.seat > 0.5; }, stats: { body: body.idx.length / 3, head: head.idx.length / 3, verts: body.count + head.count + lens.count, tris: (body.idx.length + head.idx.length + lens.idx.length) / 3 }, face: F, metrics: M,
    dispose() { if (dead) return; dead = true; anim.dispose(); clearProp(); group.removeFromParent(); group.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); rig.skeleton.dispose(); own.forEach(m => m.dispose()); map.dispose(); cv.width = cv.height = 1; },
  };
}
