import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { RECIPES, SOUNDS, createAudio, playSound } from '../src/audio/index.js'; import { createEngine } from '../src/audio/engine.js'; import { LEVELS } from '../src/audio/levels.js'; import { plan, speak } from '../src/audio/babble.js'; import { createPlayer, TRACK_NAMES } from '../src/audio/music.js';

const names = readFileSync(new URL('../docs/CONTRACT.md', import.meta.url), 'utf8').match(/^SOUNDS = (.+)$/m)[1].split(',').map(s => s.trim());
// Поддельный контекст: следит, чтобы в параметры не попадали NaN и недопустимые нули
function fakeContext() {
  const ok = (...a) => a.forEach(x => assert.ok(Number.isFinite(x), `не число: ${x}`)); let made = 0;
  const param = () => { let val = 0; return { get value() { return val; }, set value(x) { ok(x); val = x; }, setValueAtTime(x, t) { ok(x, t); assert.ok(t >= 0); }, linearRampToValueAtTime: ok, exponentialRampToValueAtTime(x, t) { ok(x, t); assert.ok(x > 0); }, setTargetAtTime(x, t, c) { ok(x, t, c); assert.ok(c >= 0); }, cancelScheduledValues: ok }; };
  const node = () => { made++; const n = { connect: x => x, disconnect() {}, start: (...a) => ok(...a), stop(t) { if (t !== undefined) ok(t); } }; for (const p of ['gain', 'frequency', 'detune', 'Q', 'pan', 'threshold', 'knee', 'ratio', 'attack', 'release']) n[p] = param(); return n; };
  const ac = { currentTime: 0, sampleRate: 8000, state: 'suspended', destination: node(), resume() { ac.state = 'running'; return Promise.resolve(); }, suspend() { ac.state = 'suspended'; return Promise.resolve(); }, addEventListener() {}, createBuffer: (c, n, sr) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { getChannelData: i => d[i], duration: n / sr }; }, get made() { return made; } };
  for (const k of ['Gain', 'Oscillator', 'BufferSource', 'BiquadFilter', 'DynamicsCompressor', 'Convolver', 'StereoPanner']) ac[`create${k}`] = node; return ac;
}

test('для каждого имени контракта есть рецепт и измеренная громкость', () => { assert.deepEqual([...SOUNDS].sort(), [...names].sort()); for (const n of names) { assert.equal(typeof RECIPES[n], 'function', n); assert.ok(LEVELS[n] > 0, `нет громкости: ${n}`); } });
test('рецепты строятся без ошибок на любых скоростях', () => { const eng = createEngine(fakeContext(), { unlimited: true }); for (const n of names) for (const rate of [0.6, 1, 1.7]) { const v = playSound(eng, n, { rate, pan: 0.3 }); assert.ok(v.duration > 0.02 && v.duration < 5, `${n}: ${v.duration}`); } });
test('лимит голосов', () => { const eng = createEngine(fakeContext()); for (let i = 0; i < 60; i++) playSound(eng, names[i % names.length]); assert.ok(eng.voices.length <= 24); });
test('длительность бормотания', () => {
  const s = 'Я проверяю вафлю на сыпучесть с детства! А вы? Ну, правда...', d = plan({ rate: 1 }, s); assert.ok(d.duration / s.length >= 0.045 && d.duration / s.length <= 0.06);
  const last = d.items[d.items.length - 1]; assert.ok(Math.abs(last.t + last.d - d.duration) < 1e-6); assert.equal(plan({}, 'ой '.repeat(300)).duration, 7); assert.equal(plan({}, '').duration, 0); assert.ok(plan(undefined, '…').duration > 0);
  const eng = createEngine(fakeContext()); for (const timbre of ['warm', 'nasal', 'gruff', 'squeaky', 'robot', 'нет такого']) for (const x of [s, '...', '42', 'ТВИПС', '?!']) { const v = speak(eng, { pitch: 1.2, rate: 1.1, timbre }, x); assert.ok(Math.abs(v.duration - plan({ rate: 1.1 }, x).duration) < 0.05); }
});
test('мелодии планируются и останавливаются', () => { for (const n of TRACK_NAMES) { const eng = createEngine(fakeContext(), { unlimited: true }), p = createPlayer(eng); p.start(n); p.tick(10); assert.ok(eng.voices.length > 5, n); p.stop(); assert.equal(p.active, false); const k = eng.voices.length; p.tick(20); assert.equal(eng.voices.length, k); } });
test('до unlock всё молчит, после — работает, в фоне спит', () => {
  const ac = fakeContext(), a = createAudio({ makeContext: () => ac }), before = ac.made; a.play('click'); a.ambience(0.5); a.music('day'); a.setMuted(false); a.suspend(); a.resume(); const b = a.babble({ rate: 1 }, 'Здравствуйте'); assert.ok(b.duration > 0.4); b.stop(); assert.equal(ac.made, before);
  a.unlock(); assert.equal(ac.state, 'running'); assert.ok(a.play('click').duration > 0); assert.equal(a.play('нет'), null); a.setMuted(true); assert.equal(a.muted, true); assert.equal(a.play('ding'), null); a.setMuted(false); a.suspend(); assert.equal(ac.state, 'suspended'); assert.equal(a.play('pop'), null); a.resume(); assert.equal(ac.state, 'running'); a.suspend();
});
