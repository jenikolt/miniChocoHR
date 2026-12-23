// Видеозвонок: отдельная сцена 512×320 в RenderTarget, не чаще 15 кадров в секунду.
// В текстуре линейный цвет без тон-маппинга: её кладут на обычный MeshBasicMaterial, и кривая ACES применяется один раз — на экране ноутбука.
import * as THREE from 'three';
import { canvasTex } from '../core/kit.js';
import { makeRng } from '../core/rng.js';
import { BACKDROPS } from './backdrops.js';

export const VIDEO_BGS = Object.keys(BACKDROPS);
const W = 512, H = 320, FOV = 36;
/** opt: {bg, name, glitch: 0..1 (частота помех), frame: true}. Пока звонок жив, человека двигает update(dt) звонка, а внешний person.update ничего не делает (иначе время шло бы вдвое быстрее). */
export function createVideoCall(ctx, person, { bg = 'office', name = '', glitch = 0, frame = true } = {}) {
  const def = BACKDROPS[bg] ?? BACKDROPS.office, r = ctx.stage.renderer, rnd = makeRng((person.look?.seed ?? 1) + 77).next, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 10), own = [];
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); rt.texture.name = 'video';
  scene.environment = ctx.stage.scene?.environment ?? null; scene.environmentIntensity = 0.35;
  const key = new THREE.DirectionalLight(def.key, 1.95), rim = new THREE.DirectionalLight(def.fill, 2.2); key.position.set(0.9, 2.6, 2.4); rim.position.set(-1.6, 2.4, -1.4); key.target.position.set(0, 1.4, 0); scene.add(key, key.target, rim, new THREE.HemisphereLight(def.key, def.fill, 0.85));
  const flat = (tex, o = {}) => { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.t, depthWrite: !o.t, depthTest: o.dt ?? true, fog: false, toneMapped: false }); own.push(m, tex); return m; }, quad = (w, h, m) => { const g = new THREE.PlaneGeometry(w, h); own.push(g); return new THREE.Mesh(g, m); };
  const step = person.update, idle = () => {}; person.update = idle;
  const p = person.group; p.removeFromParent(); p.position.set(def.x ?? 0, 0, 0); p.rotation.set(0, 0, 0); scene.add(p); step(0.001, 0); p.updateMatrixWorld(true);
  const head = new THREE.Vector3(); person.headAnchor.parent.getWorldPosition(head); const tall = { chef: 0.05, tophat: 0.08, barhood: 0.05 }[person.look?.hat] ?? 0, eyeY = head.y + 0.05 + tall, dist = 1.08 + tall * 1.8, zb = -0.95, bh = 2 * Math.tan(FOV * Math.PI / 360) * (dist - zb) * 1.12, bw = bh * W / H;
  const back = quad(bw, bh, flat(canvasTex(640, 400, def.paint))); back.position.set(0, eyeY - 0.04, zb); scene.add(back);
  // Координаты живой картинки: доли полуширины/полувысоты задника
  let spr = null; if (def.card) { const c = def.card; spr = quad(c.w * bw * 0.62, c.h * bw * 0.62, flat(canvasTex(c.px[0], c.px[1], (g, w, h) => { g.clearRect(0, 0, w, h); c.draw(g, w, h); }), { t: 1 })); spr.position.z = zb + 0.03; scene.add(spr); }
  const nd = 0.12, nh = 2 * Math.tan(FOV * Math.PI / 360) * nd, nw = nh * W / H; cam.position.set(0, eyeY, dist); scene.add(cam);
  if (frame) { const o = quad(nw, nh, flat(canvasTex(768, 480, (g, w, h) => {
    g.clearRect(0, 0, w, h); const q = g.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, h * 0.95); q.addColorStop(0, 'rgba(20,8,4,0)'); q.addColorStop(1, 'rgba(20,8,4,.5)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    if (name) { g.font = '400 25px "Golos Text"'; const tw = Math.min(g.measureText(name).width, w - 120); g.fillStyle = 'rgba(30,14,8,.72)'; g.fillRect(16, h - 56, tw + 32, 40); g.fillStyle = '#fff3dc'; g.fillText(name, 32, h - 28, w - 120); }
    g.fillStyle = '#d8342a'; g.beginPath(); g.arc(34, 34, 9, 0, 7); g.fill(); g.font = '600 20px "Golos Text"'; g.fillStyle = '#fff3dc'; g.fillText('ЭФИР', 50, 41); for (let i = 0; i < 4; i++) { g.fillStyle = i < (glitch ? 2 : 4) ? '#a6e0a0' : 'rgba(255,255,255,.35)'; g.fillRect(w - 66 + i * 11, 42 - i * 7, 7, 8 + i * 7); }
  }), { t: 1, dt: false })); o.position.z = -nd; o.renderOrder = 10; cam.add(o); }
  let bars = null; if (glitch) { const q = rnd; bars = quad(nw, nh, flat(canvasTex(256, 160, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = ['rgba(127,174,155,.8)', 'rgba(217,144,47,.75)', 'rgba(197,40,31,.6)', 'rgba(240,223,189,.7)', 'rgba(30,20,20,.75)'][(q() * 5) | 0]; const bh2 = 3 + q() * 7; g.fillRect(q() * w - 40, q() * h, 20 + q() * 130, bh2); } }), { t: 1, dt: false })); bars.position.z = -nd; bars.renderOrder = 11; bars.visible = false; cam.add(bars); }

  const look = new THREE.Vector3((def.x ?? 0) * 0.4, eyeY + 0.01, dist); let on = false, acc = 0, time = rnd() * 6, freeze = 0, next = 3 + rnd() * 5, dead = false;
  function render() {
    if (spr) { const [x, y, a, v] = def.card.move(time); spr.position.x = x * bw * 0.5; spr.position.y = eyeY - 0.04 + y * bh; spr.rotation.z = a; spr.visible = !!v; }
    cam.position.x = Math.sin(time * 0.7) * 0.006; cam.position.y = eyeY + Math.sin(time * 0.9) * 0.004; cam.rotation.z = Math.sin(time * 0.5) * 0.006;
    const prev = r.getRenderTarget(), tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(prev); r.toneMapping = tm;
  }
  render();
  return {
    texture: rt.texture, scene, start() { on = true; acc = 1; }, stop() { on = false; },
    update(dt) {
      if (!on || dead) return; acc += dt; if (acc < 1 / 15 - 0.002) return; const d = Math.min(acc, 0.12); acc = 0; time += d;
      if (glitch) { next -= d; if (next < 0) { freeze = 0.25 + rnd() * 0.6; next = (4 + rnd() * 9) / Math.max(glitch, 0.1); if (bars) { bars.visible = true; bars.scale.set(rnd() < 0.5 ? 1 : -1, 1, 1); bars.position.y = (rnd() - 0.5) * nh * 0.5; step(d, time); render(); bars.visible = false; } } }
      person.lookAt(look); step(d, time); if (freeze > 0) { freeze -= d; return; } render(); // помехи: персонаж живёт, картинка застыла
    },
    dispose() { if (dead) return; dead = true; on = false; person.update = step; p.removeFromParent(); own.forEach(o => o.dispose()); rt.dispose(); key.dispose(); rim.dispose(); },
  };
}
