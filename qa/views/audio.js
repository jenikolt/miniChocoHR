// Измерения звука без ушей. --arg=sfx (по умолчанию) | other (речь, музыка, цех). CALIBRATE() печатает таблицу для levels.js.
import { SOUNDS, playSound, createAudio } from '../../src/audio/index.js'; import { createEngine } from '../../src/audio/engine.js'; import { LEVELS } from '../../src/audio/levels.js'; import { speak } from '../../src/audio/babble.js'; import { createPlayer } from '../../src/audio/music.js'; import { createAmbience } from '../../src/audio/ambience.js'; import { makeRng } from '../../src/core/rng.js';
const SR = 44100, TAIL = 0.6, mode = new URLSearchParams(location.search).get('arg') || 'sfx';
// Цель — наибольшая громкость в окне 50 мс (дБ, взвешенная по слуху) и потолок пика
const ROLE = { '-29': 'click tick lampSwitch', '-25': 'footstep typing paper paperSlide brush pop drip conveyor sizzle crumble beep', '-21': 'squeak chair slurp crunch mail pickup hangup coin whoosh printer robot doorOpen boing gasp', '-18': 'knock doorClose stampOk stampNo ding buzz sneeze laugh ringVideo ringPhone fail', '-16': 'fanfare alarm' };
const target = Object.fromEntries(Object.entries(ROLE).flatMap(([db, s]) => s.split(' ').map(n => [n, +db])));
function rng() { const r = makeRng(5); return typeof r === 'function' ? r : () => r.next?.() ?? Math.random(); }
async function render(sec, build) { const ac = new OfflineAudioContext(2, Math.ceil(SR * sec), SR), eng = createEngine(ac, { random: rng(), unlimited: true }), info = build(eng) || {}; const spans = eng.voices.map(v => [v.t0, v.end]); const b = await ac.startRendering(); return { L: b.getChannelData(0), R: b.getChannelData(1), spans, ...info }; }
async function weighted(x) { const ac = new OfflineAudioContext(1, x.length, SR), b = ac.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); const s = ac.createBufferSource(), h = ac.createBiquadFilter(), e = ac.createBiquadFilter(); s.buffer = b; h.type = 'highpass'; h.frequency.value = 90; e.type = 'highshelf'; e.frequency.value = 1600; e.gain.value = 4; s.connect(h); h.connect(e); e.connect(ac.destination); s.start(); return (await ac.startRendering()).getChannelData(0); }
async function measure({ L, R, end }, win = 0.05) {
  let peak = 0, nan = false; for (let i = 0; i < L.length; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (!(a >= 0)) nan = true; if (a > peak) peak = a; }
  const w = await weighted(L), n = Math.floor(SR * win); let s = 0, best = 0; for (let i = 0; i < w.length; i++) { s += w[i] ** 2; if (i >= n) s -= w[i - n] ** 2; if (s > best) best = s; }
  let jump = 0; const e = Math.floor(end * SR); for (let i = Math.max(1, e - 200); i < Math.min(L.length, e + 400); i++) jump = Math.max(jump, Math.abs(L[i] - L[i - 1])); let last = 0; for (let i = L.length - 200; i < L.length; i++) last = Math.max(last, Math.abs(L[i]));
  let dur = L.length; while (dur > 0 && Math.abs(L[dur - 1]) < 0.0015) dur--; return { peak, nan, db: 10 * Math.log10(best / n + 1e-12), jump, last, heard: dur / SR };
}
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + len / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } }
function cell(g, x, y, w, h, name, r, m, bad) {
  const N = 1024, L = r.L, top = 34, sh = h - top - 38, img = g.createImageData(w, sh), re = new Float32Array(N), im = new Float32Array(N);
  for (let c = 0; c < w; c++) { const s = Math.floor(c / w * (L.length - N)); for (let i = 0; i < N; i++) { re[i] = (L[s + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; } fft(re, im); for (let k = 0; k < sh; k++) { const f = 60 * (12000 / 60) ** (1 - k / sh), b = Math.min(N / 2 - 1, f / SR * N), i = Math.floor(b), v = Math.max(Math.hypot(re[i], im[i]), Math.hypot(re[i + 1], im[i + 1])), z = Math.max(0, Math.min(1, (20 * Math.log10(v / N * 4 + 1e-9) + 85) / 65)), o = (k * w + c) * 4; img.data[o] = 30 + 225 * z; img.data[o + 1] = 18 + 200 * z * z; img.data[o + 2] = 20 + 150 * z ** 4; img.data[o + 3] = 255; } }
  g.putImageData(img, x, y + top); g.fillStyle = '#d9902f'; const mid = y + h - 18; for (let c = 0; c < w; c++) { let p = 0; const a = Math.floor(c / w * L.length), b = Math.floor((c + 1) / w * L.length); for (let i = a; i < b; i += 2) p = Math.max(p, Math.abs(L[i])); g.fillRect(x + c, mid - Math.sqrt(p) * 18, 1, Math.max(1, Math.sqrt(p) * 36)); }
  g.fillStyle = bad ? '#ff5040' : '#f0dfbd'; g.font = '600 13px sans-serif'; g.fillText(name, x, y + 13); g.font = '11px sans-serif'; g.fillText(`пик ${m.peak.toFixed(2)}  ${m.db.toFixed(0)} дБ  ${r.end.toFixed(2)} с`, x, y + 28);
}
const one = n => render(3.2, eng => { const v = playSound(eng, n); return { end: v.end }; });
window.CALIBRATE = async () => { const out = {}; for (const n of SOUNDS) { const m = await measure(await one(n)), cap = n === 'fanfare' || n === 'alarm' ? 0.55 : 0.6; let k = 10 ** ((target[n] - m.db) / 20); k = Math.min(k, cap / m.peak); k = Math.max(k, 0.07 / m.peak); out[n] = +((LEVELS[n] ?? 1) * k).toPrecision(3); } return out; };
(async () => {
  const jobs = []; if (mode === 'sfx') for (const n of SOUNDS) jobs.push([n, async () => one(n), 0.9]);
  else {
    const say = 'Здравствуйте! Я двадцать лет ломал палочки, и все правые. А у вас тепло? Ну, хорошо...';
    for (const [timbre, pitch] of [['warm', 1], ['nasal', 1.1], ['gruff', 0.8], ['squeaky', 1.4], ['robot', 1]]) jobs.push([`babble ${timbre}`, () => render(5.6, eng => ({ end: speak(eng, { timbre, pitch, rate: 1 }, say).end })), 0.9]);
    for (const [t, sec] of [['title', 32], ['day', 32], ['end', 32]]) jobs.push([`music ${t}`, () => render(sec, eng => { const p = createPlayer(eng); p.start(t); p.tick(sec - 2); return { end: sec }; }), 0.9]);
    jobs.push(['ambience 1', () => render(20, eng => { const a = createAmbience(eng); a.set(1); for (let t = 0.5; t < 20; t += 0.5) a.tick(t); return { end: 20 }; }), 0.9]);
    jobs.push(['всё сразу', () => render(6, eng => { const a = createAmbience(eng), p = createPlayer(eng); a.set(1); p.start('day'); p.tick(5); speak(eng, { timbre: 'robot' }, say); for (const n of ['alarm', 'stampOk', 'knock', 'ringPhone', 'fanfare']) playSound(eng, n); return { end: 6 }; }), 0.99]);
  }
  const cv = document.getElementById('c'), W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'); g.fillStyle = '#1b0e08'; g.fillRect(0, 0, W, H);
  const cols = mode === 'sfx' ? 7 : 4, rows = Math.ceil(jobs.length / cols), cw = Math.floor(W / cols), ch = Math.floor(H / rows), table = [], errs = [];
  for (let i = 0; i < jobs.length; i++) {
    const [name, job, cap] = jobs[i], long = mode !== 'sfx', r = await job(), m = await measure(r, long ? 0.4 : 0.05), e = []; if (m.nan) e.push('NaN'); if (m.peak < (long ? 0.005 : 0.05) || m.peak > cap) e.push(`пик ${m.peak}`); if (!long) { if (m.jump > 0.012) e.push(`щелчок ${m.jump.toFixed(3)}`); if (m.last > 0.002) e.push('хвост'); if (r.end < 0.02 || r.end > 2.5) e.push(`длина ${r.end}`); }
    if (name.startsWith('music')) { let mx = 0; for (const [t] of r.spans) mx = Math.max(mx, r.spans.filter(([a, b]) => a - 0.85 <= t && b > t).length); m.voices = mx; }
    if (!long) { const cut = Math.min(r.L.length, Math.ceil((r.end + 0.35) * SR)); r.L = r.L.subarray(0, cut); }
    if (e.length) errs.push(`${name}: ${e.join(', ')}`); table.push(`${name} ${m.peak.toFixed(2)} ${m.db.toFixed(1)}${m.voices ? ` голосов ${m.voices}` : ''}`); cell(g, (i % cols) * cw + 8, Math.floor(i / cols) * ch + 6, cw - 16, ch - 10, name, r, m, e.length);
  }
  // Живая проверка жизненного цикла: разблокировка, засыпание в тишине, отсутствие лишних узлов
  window.LIVE = async () => { const made = []; const a = createAudio({ makeContext: () => { const c = new AudioContext(); made.push(c); return c; } }), wait = s => new Promise(r => setTimeout(r, s * 1000)), log = {}; a.play('ding'); log.до = made.length; a.unlock(); a.play('ding'); a.music('title'); a.ambience(0.5); await wait(1.5); const c = made[0]; log.играет = c.state; const h = a.babble({}, 'Проверка связи'); await wait(0.3); h.stop(); a.music(null); a.ambience(0); await wait(4.5); log.тишина = c.state; a.play('click'); await wait(0.4); log.снова = c.state; a.setMuted(true); await wait(0.6); log.безЗвука = c.state; a.setMuted(false); a.music('day'); await wait(0.4); log.музыка = c.state; a.suspend(); await wait(0.2); log.фон = c.state; a.resume(); await wait(0.3); log.возврат = c.state; a.suspend(); return log; };
  window.INFO = () => ({ проверено: jobs.length, ошибки: errs }); window.TABLE = table; window.READY = true;
})();
