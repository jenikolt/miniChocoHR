// Основа предпросмотра: сцена + ручная прокрутка времени. window.ADVANCE(сек) доступна из --eval.
import * as THREE from 'three'; import { createStage } from '../../src/core/stage.js'; import { loadModels } from '../../src/core/models.js'; import { loadTextures } from '../../src/world/mats.js'; import { createAudio } from '../../src/audio/index.js'; import { makeRng } from '../../src/core/rng.js'; import * as tw from '../../src/core/tween.js';
import '../../src/ui/fonts.css';
export async function preview(build, { lights = true, view = 'main' } = {}) {
  const q = new URLSearchParams(location.search), stage = createStage(document.getElementById('c')); stage.stop();
  await Promise.all(['16px "Dela Gothic One"', '16px "Golos Text"', '600 16px "Golos Text"', '600 16px Caveat'].map(f => document.fonts.load(f, 'Аa')));
  await loadTextures(); await loadModels();
  if (lights) { const s = new THREE.DirectionalLight('#fff0d8', 2.4); s.position.set(1.5, 3, 2); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.02; stage.scene.add(s, new THREE.HemisphereLight('#fff2dc', '#6b4a38', 0.9)); }
  const ctx = { stage, scene: stage.scene, audio: createAudio(), rng: makeRng(7), tween: tw.tween, to: tw.to, wait: tw.wait, ease: tw.ease, say: t => console.info('say:', t), emit: () => {}, arg: q.get('arg') };
  await build(ctx); window.CTX = ctx; window.THREE = THREE;
  const cam = q.get('cam')?.split(',').map(Number); stage.setView(cam?.length === 6 ? { pos: cam.slice(0, 3), target: cam.slice(3), fov: +q.get('fov') || 45, hw: 0.01 } : view, 0);
  // Микрозадачи между шагами нужны, чтобы цепочки await внутри анимаций продвигались.
  window.ADVANCE = async s => { for (let t = 0; t < s; t += 1 / 20) { stage.step(1 / 20); await null; await new Promise(r => setTimeout(r)); } };
  await window.ADVANCE(+q.get('t') || 0.5); window.FRAME = () => stage.step(0.001);
  window.INFO = () => ({ calls: stage.renderer.info.render.calls, tris: stage.renderer.info.render.triangles, geos: stage.renderer.info.memory.geometries, tex: stage.renderer.info.memory.textures }); window.READY = true;
}
