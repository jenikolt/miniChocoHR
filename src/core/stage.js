// Рендерер, камера с видами и осмотром, частота кадров и качество.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { damp, ease, tween, tweensActive, updateTweens } from './tween.js';

/** Виды камеры: hw — половина ширины (м), которая обязана попасть в кадр на расстоянии до target (спасает вертикальный телефон). */
export const VIEWS = {
  title: { pos: [0.75, 1.5, 0.75], target: [-0.25, 1.05, -2.2], fov: 50, hw: 0.9 },
  main: { pos: [0, 1.42, 0.44], target: [0, 0.88, -1.45], fov: 60, hw: 0.6 },
  door: { pos: [0, 1.42, 0.44], target: [0.8, 1.05, -3.2], fov: 54, hw: 0.85 },
  laptop: { pos: [-0.36, 1.1, 0.12], target: [-0.45, 0.875, -0.5], fov: 40, hw: 0.2 },
  tray: { pos: [0.1, 1.2, -0.1], target: [0.13, 0.82, -0.735], fov: 42, hw: 0.26 },
  desk: { pos: [0.12, 1.36, 0.02], target: [0.12, 0.76, -0.56], fov: 52, hw: 0.42 },
};
export function createStage(canvas, { fpsMax = 60, fpsIdle = 30 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a1a14');
  const pm = new THREE.PMREMGenerator(renderer), env = new RoomEnvironment(); scene.environment = pm.fromScene(env, 0.04).texture; scene.environmentIntensity = 0.35; pm.dispose();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.03, 40);
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), q = new THREE.Vector3(); let fov = 50, hw = 0.6, move = null, viewName = '';
  const look = { x: 0, y: 0, tx: 0, ty: 0, limX: 0.75, limY: 0.4 }; let shake = 0, time = 0;
  let shadowTick = 0, speed = 1; let dpr = Math.min(devicePixelRatio || 1, 2), slow = 0, activeUntil = 0;
  const updaters = new Set(), beforeRender = new Set();

  function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; wake(); }
  function wake(s = 0.5) { activeUntil = Math.max(activeUntil, time + s); }
  function setView(name, dur = 0.9) {
    const v = typeof name === 'string' ? VIEWS[name] : name; viewName = typeof name === 'string' ? name : 'custom'; move?.cancel();
    const low = name === 'laptop' && innerHeight < 480; const p0 = pos.clone(), t0 = tgt.clone(), f0 = fov, h0 = hw, p1 = new THREE.Vector3(...v.pos), t1 = new THREE.Vector3(...v.target); if (low) t1.y -= 0.075; // низкий экран: поднимаем ноутбук над кнопками
    const set = k => { pos.lerpVectors(p0, p1, k); tgt.lerpVectors(t0, t1, k); fov = f0 + (v.fov - f0) * k; hw = h0 + (v.hw - h0) * k; };
    look.tx = look.ty = 0; if (!dur) { set(1); return Promise.resolve(true); } return (move = tween(dur, set, ease.inOut));
  }
  function applyCamera(dt) {
    look.x = damp(look.x, look.tx, 9, dt); look.y = damp(look.y, look.ty, 9, dt); shake = damp(shake, 0, 7, dt);
    camera.position.copy(pos); q.copy(tgt).sub(pos); const dist = q.length();
    const sph = new THREE.Spherical().setFromVector3(q); sph.theta -= look.x; sph.phi = THREE.MathUtils.clamp(sph.phi + look.y, 0.25, 2.9); q.setFromSpherical(sph).add(pos);
    if (shake > 0.0005) { camera.position.x += Math.sin(time * 71) * shake; camera.position.y += Math.sin(time * 93) * shake; }
    camera.lookAt(q); const need = 2 * Math.atan(hw / dist / camera.aspect) * 180 / Math.PI;
    camera.fov = Math.min(Math.max(fov, need), 88); camera.updateProjectionMatrix();
  }
  let last = performance.now(), acc = 0, raf = 0, running = false;
  function step(dt, draw = true) { time += dt; updateTweens(dt); for (const f of updaters) f(dt, time); applyCamera(dt); if (!draw) return; for (const f of beforeRender) f(renderer, dt);
    // Тени: при движении через кадр, в покое раз в 6 кадров — это почти половина вызовов отрисовки
    if (shadowTick++ % (tweensActive() || time < activeUntil ? 2 : 6) === 0) renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); }
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = (now - last) / 1000; last = now; acc += dt;
    const cap = tweensActive() || time < activeUntil ? fpsMax : fpsIdle; if (acc < 1 / cap - 0.003) return;
    const d = Math.min(acc, 0.1); if (cap === fpsMax && acc < 0.3) adapt(acc); acc = 0; for (let i = 0; i < speed; i++) step(d, i === speed - 1);
  }
  // Кадр стабильно дольше 28 мс — снижаем разрешение ступенями.
  function adapt(d) { slow = d > 0.028 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && dpr > 0.9) { dpr = Math.max(0.85, dpr * 0.82); slow = 0; resize(); } }
  const start = () => { if (!running) { running = true; last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  addEventListener('resize', resize); resize(); setView('title', 0);
  return {
    renderer, scene, camera, updaters, beforeRender, look, setView, wake, start, stop, step,
    drag(dx, dy) { look.tx = THREE.MathUtils.clamp(look.tx - dx * 0.0024, -look.limX, look.limX); look.ty = THREE.MathUtils.clamp(look.ty - dy * 0.0024, -look.limY, look.limY); wake(); },
    recenter() { look.tx = look.ty = 0; wake(1); }, shake: s => { shake = Math.max(shake, s); wake(); },
    /** Мировая точка → пиксели экрана {x, y, behind} */
    project(v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, behind: p.z > 1 }; },
    get view() { return viewName; }, get time() { return time; }, get dpr() { return dpr; }, get fps() { return { fpsMax, fpsIdle }; }, setSpeed(n) { speed = n; }, setCaps(a, b) { fpsMax = a; fpsIdle = b; },
  };
}
