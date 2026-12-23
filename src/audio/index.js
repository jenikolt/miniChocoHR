// Фасад звука: разблокировка жестом, пауза, тишина без нагрузки. Рецепты — sfx-*.js, громкости — levels.js.
import { createEngine } from './engine.js';
import { UI } from './sfx-ui.js';
import { ROOM } from './sfx-room.js';
import { FACTORY, HUMAN } from './sfx-factory.js';
import { LEVELS } from './levels.js';
import { plan, speak } from './babble.js';
import { createPlayer, TRACK_NAMES } from './music.js';
import { createAmbience } from './ambience.js';

export const RECIPES = { ...UI, ...ROOM, ...FACTORY, ...HUMAN };
export const SOUNDS = Object.keys(RECIPES);
const TICK = 250, AHEAD = 0.6, IDLE = 2500, SAME_GAP = 0.03;
const num = (x, d, lo, hi) => Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export function playSound(eng, name, { gain = 1, rate = 1, pan = 0 } = {}) {
  const v = eng.voice('sfx', { gain: num(gain, 1, 0, 3) * (LEVELS[name] ?? 1), rate: num(rate, 1, 0.25, 4), pan: num(pan, 0, -1, 1) }); RECIPES[name](v); return v;
}

export function createAudio({ makeContext = () => new AudioContext({ latencyHint: 'interactive' }) } = {}) {
  let ac = null, eng, player, amb, muted = false, hidden = false, level = 0, track = null, timer = 0, lastUse = 0, wokeAt = 0, talk = null; const warned = new Set(), lastAt = {};
  const warnOnce = (k, msg) => { if (!warned.has(k)) { warned.add(k); console.warn(msg); } };
  const allowed = () => ac && !muted && !hidden;

  function wake() {
    if (!allowed()) return; lastUse = performance.now(); timer ||= setInterval(tick, TICK);
    if (ac.state !== 'running') { if (lastUse - wokeAt > 1000) wokeAt = lastUse; ac.resume().catch(() => {}); } else wokeAt = 0;
  }
  function park() { clearInterval(timer); timer = 0; wokeAt = 0; if (ac.state === 'running') ac.suspend().catch(() => {}); }
  function tick() {
    if (!allowed()) return park(); if (ac.state !== 'running') return; wokeAt = 0;
    const until = ac.currentTime + AHEAD; player.tick(until); amb.tick(until); if (track && !player.active) track = null;
    const now = performance.now(); if (player.active || amb.active || eng.voices.length) lastUse = now; else if (now - lastUse > IDLE) park(); // тишина: контекст спит, таймера нет
  }
  // Во время звонка или прерывания iOS звуки не копим, иначе потом грянут хором
  const ready = () => { if (!allowed()) return false; wake(); return ac.state === 'running' || (ac.state === 'suspended' && performance.now() - wokeAt < 700); };
  function applyWanted() { if (!allowed()) return; if (level > 0 || amb.active) amb.set(level); if (track) player.start(track); if (level > 0 || track) wake(); }

  const api = {
    unlock() {
      if (!ac) {
        try { ac = makeContext(); eng = createEngine(ac); player = createPlayer(eng); amb = createAmbience(eng); } catch (e) { ac = null; warnOnce('ctx', `Звук недоступен: ${e.message}`); return; }
        const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(); // iOS открывает звук только так
        const poke = () => { if (allowed() && ac.state !== 'running' && (timer || level > 0 || track)) wake(); };
        if (typeof document !== 'undefined') for (const e of ['pointerup', 'touchend', 'keydown']) document.addEventListener(e, poke, { passive: true, capture: true });
        ac.addEventListener?.('statechange', () => { if (ac.state === 'suspended' && timer && performance.now() - wokeAt > 1000) poke(); }); // конец прерывания
        applyWanted();
      }
      wake();
    },
    play(name, opts) {
      if (!has(RECIPES, name)) { warnOnce(`s:${name}`, `Нет звука «${name}»`); return null; }
      if (!ready()) return null; const t = ac.currentTime; if (t - (lastAt[name] ?? -1) < SAME_GAP) return null; lastAt[name] = t;
      const v = playSound(eng, name, opts || {}); return { duration: v.duration, stop: () => v.stop(0.05) };
    },
    ambience(x) { level = num(x, 0, 0, 1); if (!allowed()) return; amb.set(level); if (level > 0) wake(); },
    music(name) {
      if (name && !TRACK_NAMES.includes(name)) { warnOnce(`m:${name}`, `Нет мелодии «${name}»`); name = null; }
      track = name || null; if (!ac) return; if (!track) player.stop(); else if (allowed()) { player.start(track); wake(); }
    },
    babble(voice, text) {
      const p = plan(voice, text); talk?.stop(); let v = null; if (p.items.length && ready()) v = speak(eng, voice, text, p);
      const h = { duration: p.duration, stop() { if (v && !v.done) { const t = ac.currentTime; v.stop(0.06); if (t < v.end) eng.duck(t, t + 0.05); } v = null; if (talk === h) talk = null; } }; talk = h; return h;
    },
    setMuted(on) { on = !!on; if (on === muted) return; muted = on; if (!ac) return; if (on) { eng.setMaster(0); eng.killAll('sfx', 'voice'); if (!track) player.stop(0.05); } else { eng.setMaster(1, 0.05); applyWanted(); } }, // усыпит ближайший tick
    get muted() { return muted; },
    suspend() { hidden = true; if (ac) park(); },
    resume() { hidden = false; if (!ac) return; applyWanted(); if (eng.voices.length) wake(); }
  };
  return api;
}
