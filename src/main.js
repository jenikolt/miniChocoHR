// Точка входа: загрузка, сборка мира, титул, запуск смены.
import './ui/style.css';
import { createStage } from './core/stage.js'; import { loadModels } from './core/models.js'; import { makeRng } from './core/rng.js'; import * as tw from './core/tween.js';
import { loadTextures } from './world/mats.js'; import { createRoom } from './world/room.js'; import { createLights } from './world/lights.js'; import { createFactory } from './world/factory.js'; import { createDesk } from './world/desk-items.js'; import { createTests } from './world/tests.js'; import { createDecor } from './world/decor-room.js';
import { createAudio } from './audio/index.js'; import { createPerson, randomLook } from './people/index.js';
import { createPlayer } from './game/player.js'; import { createPaper, portrait } from './game/paper.js'; import { createScreen } from './game/screen.js'; import { createPicking } from './game/picking.js'; import { createFlow } from './game/flow.js'; import { createUI } from './ui/ui.js'; import { titleScreen } from './ui/title.js';

// Внешность кадровиков совпадает с руками и одеждой из player.js
const PLAYER_LOOK = {
  f: { seed: 11, age: 38, fix: { skin: '#eebd9c', dark: false, hair: { style: 'bob', color: '#8f3b1e', tie: '#c5281f' }, glasses: 'cat', extras: ['scarf'], outfit: { type: 'cardigan', main: '#d9902f', shirt: '#f3ead6', scarf: '#c5281f' }, face: { lipstick: '#b5333a', eyeColor: '#3f7a5a', freckles: 1 } } },
  m: { seed: 5, age: 42, fix: { skin: '#dfa47b', dark: false, hair: { style: 'part', color: '#573320', tie: '#c5281f' }, beard: 'walrus', glasses: null, extras: [], outfit: { type: 'cardigan', main: '#5f7f78', shirt: '#f3ead6', tie: '#c5281f' }, face: { eyeColor: '#3f72a8' } } },
};
const playerLook = sex => { const { seed, age, fix } = PLAYER_LOOK[sex], l = randomLook(makeRng(seed), { sex, age, archetype: 'ordinary' }); return { ...l, ...fix, outfit: { ...l.outfit, ...fix.outfit }, face: { ...l.face, ...fix.face } }; };
const nextFrame = () => new Promise(r => setTimeout(r, 0));
async function boot() {
  const params = new URLSearchParams(location.search), canvas = document.getElementById('c'), stage = createStage(canvas), audio = createAudio();
  const ctx = { stage, scene: stage.scene, audio, rng: makeRng(), seed: +params.get('seed') || (Math.random() * 2 ** 31) | 0, channel: params.get('channel') || undefined, tween: tw.tween, to: tw.to, wait: tw.wait, ease: tw.ease }, ui = createUI(ctx), W = {};
  ctx.say = t => ui.say(t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => (ctx.sex === 'f' ? f : m))); // [м|ж] — род игрока
  ctx.emit = (e, d) => { if (e === 'lamp') W.lights?.lampOn(d); };
  await Promise.all(['16px "Dela Gothic One"', '16px "Golos Text"', '600 16px "Golos Text"', '600 16px Caveat'].map(f => document.fonts.load(f, 'Аa')));
  await loadTextures(); await loadModels(); await nextFrame();
  for (const [k, make] of [['room', createRoom], ['factory', createFactory], ['decor', createDecor], ['desk', createDesk], ['tests', createTests], ['lights', createLights]]) { W[k] = make(ctx); ctx.scene.add(W[k].group); await nextFrame(); }
  W.screen = createScreen(ctx, W.desk.laptop.screen); W.paper = createPaper(ctx); const photos = {};
  for (const sex of ['f', 'm']) { const p = createPerson(ctx, playerLook(sex)); p.mood('happy'); for (let i = 0; i < 12; i++) p.update(0.05, i * 0.05); photos[sex] = portrait(stage, p, 372, 400, sex === 'f' ? '#8fbda9' : '#e0b169'); p.dispose(); await nextFrame(); }

  const flow = createFlow(ctx, W, ui), using = new Set();
  const picking = createPicking(ctx, canvas, { tip: ui.tip, async onUse(item, point) { stage.wake(1.5); if (using.has(item)) return; using.add(item); W.player?.poke(point); try { await item.use(ctx); } finally { using.delete(item); } } });
  for (const k of ['room', 'factory', 'decor', 'desk']) picking.add(W[k].items);
  picking.add([{ id: 'paper', object: W.paper.sheet, label: 'Прочитать резюме', use: () => flow.openResume() }, { id: 'laptop', object: W.desk.laptop.screen, label: 'Почта', use: () => (W.screen.mode === 'mail' ? flow.openMail() : undefined) }]);
  canvas.addEventListener('pointerup', () => ui.advance());
  stage.updaters.add((dt, t) => { for (const k of ['room', 'factory', 'decor', 'desk', 'tests', 'lights', 'screen', 'player']) W[k]?.update?.(dt, t); flow.update(dt, t); ui.update(); });

  let muted = false; try { muted = localStorage.getItem('chocohr-mute') === '1'; } catch { /* хранилище закрыто */ }
  W.btnMail = ui.addHudButton('Почта', () => flow.openMail()); W.btnRes = ui.addHudButton('Резюме', () => flow.openResume()); W.btnRes.disabled = true;
  const btnSound = ui.addHudButton('', () => setMute(!muted)); const setMute = m => { muted = m; audio.setMuted(m); btnSound.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500Z" fill="currentColor"/>${m ? '<path d="m16 9.500 5 5m0-5-5 5"/>' : '<path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'}</svg>`; btnSound.setAttribute('aria-label', m ? 'Включить звук' : 'Выключить звук'); try { localStorage.setItem('chocohr-mute', m ? '1' : '0'); } catch { /* не важно */ } }; setMute(muted);
  addEventListener('pointerdown', () => { audio.unlock(); }, { passive: true }); document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));

  stage.renderer.compile(stage.scene, stage.camera); stage.start(); const bootEl = document.getElementById('boot'); bootEl.style.opacity = 0; setTimeout(() => bootEl.remove(), 500);
  if (params.has('debug')) window.GAME = { ctx, W, ui, flow, stage };
  ui.onPick = () => { audio.unlock(); audio.music('day'); audio.ambience(0.4); audio.play('stampOk'); };
  const sex = await titleScreen(ui, photos); ctx.sex = sex; W.playerPhoto = photos[sex]; W.player = createPlayer(ctx, sex); ctx.scene.add(W.player.root); ui.showHud(true); picking.enable(true); await flow.run(sex);
}
boot().catch(e => { console.error(e); const m = document.getElementById('bootmsg'); if (m) m.textContent = 'Конвейер встал. Обновите страницу.'; });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
