// Звуковой движок: шины, мастер, реверберация и «голос» — набор слоёв одного звука. Контекст приходит параметром (в проверках это OfflineAudioContext).
const SENDS = { sfx: 0.2, voice: 0.09, music: 0.22, amb: 0.25 };
const LIMIT = { sfx: 9, voice: 1, music: 12, amb: 2 };
const EPS = 0.0008;

function noiseBuffer(ac, sec, pink) {
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = buf.getChannelData(0); let a = 0, b = 0, c = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    if (!pink) { d[i] = w; continue; }
    a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; d[i] = (a + b + c + w * 0.1848) * 0.22;
  }
  return buf;
}

// Импульс небольшого кабинета: несколько ранних отражений и быстро темнеющий хвост
function roomImpulse(ac, sec = 0.5) {
  const n = Math.floor(ac.sampleRate * sec), buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let lp = 0;
    for (let i = 0; i < n; i++) { const k = i / n, damp = 0.55 - 0.45 * k; lp += (Math.random() * 2 - 1 - lp) * damp; d[i] = lp * Math.exp(-6.2 * k) * (1 - k) * Math.min(1, i / 60); }
    for (const ms of [7, 11, 17, 23, 31]) { const i = Math.floor(ac.sampleRate * (ms + ch * 1.7) / 1000); if (i < n) d[i] += 0.8 * Math.exp(-ms / 18); }
  }
  return buf;
}

export function createEngine(ac, { random = Math.random, unlimited = false } = {}) {
  const gain = (g, ...to) => { const n = ac.createGain(); n.gain.value = g; to.forEach(x => n.connect(x)); return n; };
  const trim = gain(1, ac.destination), comp = ac.createDynamicsCompressor();
  comp.threshold.value = -15; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.16; comp.connect(trim);
  const master = gain(1, comp), conv = ac.createConvolver(); conv.buffer = roomImpulse(ac); conv.connect(master);
  const bus = {}, voices = [];
  for (const n in SENDS) bus[n] = gain(1, master, gain(SENDS[n], conv));
  const eng = {
    ac, bus, voices, random, white: noiseBuffer(ac, 2, false), pink: noiseBuffer(ac, 2.3, true),
    count: name => { let n = 0; for (const v of voices) if (v.busName === name) n++; return n; },
    // null — лимит исчерпан (для музыки); эффекты вытесняют самый старый голос
    voice(name, opts = {}) {
      if (!unlimited && eng.count(name) >= LIMIT[name]) {
        if (name === 'music') return null;
        const old = voices.find(v => v.busName === name); old.stop(0.012); voices.splice(voices.indexOf(old), 1);
      }
      const v = new Voice(eng, name, opts); voices.push(v); return v;
    },
    killAll(...names) { for (const v of [...voices]) if (names.includes(v.busName)) v.stop(0.02); },
    setMaster(g, tc = 0.02) { const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(g, t, tc); },
    // Музыка и цех уступают место речи
    duck(t0, t1) { for (const [n, g] of [['music', 0.45], ['amb', 0.65]]) { const p = bus[n].gain; p.cancelScheduledValues(t0); p.setTargetAtTime(g, t0, 0.08); p.setTargetAtTime(1, t1, 0.35); } }
  };
  return eng;
}

// Все времена внутри рецептов — секунды от начала звука, rate ведёт себя как скорость ленты.
export class Voice {
  constructor(eng, busName, { gain = 1, rate = 1, pan = 0, at = eng.ac.currentTime + 0.006, dest = null, jitter = 0.03 } = {}) {
    const ac = eng.ac; Object.assign(this, { eng, ac, busName, rate, t0: at, end: at, live: 0, done: false, sources: [] });
    this.tune = rate * (1 + (eng.random() * 2 - 1) * jitter);
    this.out = ac.createGain(); this.out.gain.value = gain; let tail = this.out;
    if (pan && ac.createStereoPanner) { tail = ac.createStereoPanner(); tail.pan.value = Math.max(-1, Math.min(1, pan)); this.out.connect(tail); }
    this.tail = tail; tail.connect(dest || eng.bus[busName]);
  }
  r(a, b) { return a + (b - a) * this.eng.random(); }
  at(s) { return this.t0 + s / this.rate; }
  get duration() { return this.end - this.t0; }
  track(src, from, to, offset) {
    this.live++; this.sources.push(src); this.end = Math.max(this.end, to);
    src.onended = () => { src.disconnect(); if (--this.live === 0) this.free(); };
    if (offset === undefined) src.start(from); else src.start(from, offset);
    src.stop(to); return src;
  }
  free() { if (this.done) return; this.done = true; this.tail.disconnect(); this.out.disconnect(); this.sources.length = 0; const i = this.eng.voices.indexOf(this); if (i >= 0) this.eng.voices.splice(i, 1); }
  stop(fade = 0.04) {
    if (this.done || this.stopping) return; this.stopping = true;
    const t = this.ac.currentTime, p = this.out.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0, t, fade / 4);
    for (const s of this.sources) try { s.stop(t + fade * 1.6); } catch { /* уже закончился */ }
  }
  // Число или [[t, значение], ...]; переходы экспоненциальные
  curve(param, spec, base, mul = 1) {
    if (typeof spec === 'number') { param.setValueAtTime(spec * mul, this.at(base)); return; }
    spec.forEach(([t, x], i) => { const y = Math.max(0.01, x * mul); if (i) param.exponentialRampToValueAtTime(y, this.at(base + t)); else param.setValueAtTime(y, this.at(base + t)); });
  }
  // Огибающая: a атака, h удержание, d спад; либо amp — ломаная [[t, громкость], ...]. Всегда приходит ровно в ноль.
  env({ at = 0, g = 0.5, a = 0.002, h = 0, d = 0.1, amp }) {
    const n = this.ac.createGain(), p = n.gain; p.setValueAtTime(0, this.at(at)); let end;
    if (amp) { for (const [t, x] of amp) p.linearRampToValueAtTime(x * g, this.at(at + Math.max(t, 0.001))); end = at + amp[amp.length - 1][0]; }
    else { p.linearRampToValueAtTime(g, this.at(at + a)); if (h) p.setValueAtTime(g, this.at(at + a + h)); end = at + a + h + d; p.exponentialRampToValueAtTime(Math.max(1e-5, g * EPS * 2), this.at(end)); }
    p.linearRampToValueAtTime(0, this.at(end + 0.006)); return { node: n, end: end + 0.012 };
  }
  filter({ type = 'bandpass', f, q = 1 }, at, dest) { const n = this.ac.createBiquadFilter(); n.type = type; n.Q.value = q; this.curve(n.frequency, f, at, type === 'bandpass' ? this.tune : 1); n.connect(dest); return n; }
  chain(filters, at, dest) { let n = dest; for (const f of [...filters].reverse()) n = this.filter(f, at, n); return n; }
  // Параллельные форманты [[частота, громкость, добротность], ...] → вход
  formants(list, at = 0, dest = this.out) { const input = this.ac.createGain(); for (const [f, g, q = 9] of list) { const e = this.ac.createGain(); e.gain.value = g; e.connect(dest); input.connect(this.filter({ f, q }, at, e)); } return input; }
  // vib/trem: [Гц, глубина] (центы / доля), fm: [отношение, индекс, спад]
  tone(o) {
    const { at = 0, f = 440, type = 'sine', vib, trem, fm, filters = [], dest = this.out } = o, { node, end } = this.env(o), s = this.ac.createOscillator(), t0 = this.at(at), t1 = this.at(end);
    s.type = type; this.curve(s.frequency, f, at, this.tune); s.connect(this.chain(filters, at, node)); node.connect(dest);
    const lfo = (hz, depth, param, kind = 'sine') => { const m = this.ac.createOscillator(), g = this.ac.createGain(); m.type = kind; m.frequency.value = hz; g.gain.value = depth; m.connect(g); g.connect(param); this.track(m, t0, t1); return g; };
    if (vib) lfo(vib[0] * this.rate, vib[1], s.detune);
    if (trem) { const tg = this.ac.createGain(); tg.gain.value = 1 - trem[1] / 2; node.disconnect(); node.connect(tg); tg.connect(dest); lfo(trem[0] * this.rate, trem[1] / 2, tg.gain, trem[2]); }
    if (fm) { const base = (typeof f === 'number' ? f : f[0][1]) * this.tune, g = lfo(base * fm[0], 0, s.frequency); g.gain.setValueAtTime(base * fm[1], t0); g.gain.exponentialRampToValueAtTime(base * fm[1] * 0.02, this.at(at + (fm[2] ?? 0.1))); }
    this.track(s, t0, t1); return this;
  }
  noise(o) {
    const { at = 0, color = 'white', filters, f = 1000, q = 1, type = 'bandpass', trem, dest = this.out } = o, { node, end } = this.env(o), s = this.ac.createBufferSource(), t0 = this.at(at), t1 = this.at(end);
    s.buffer = this.eng[color]; s.loop = true; s.connect(this.chain(filters || [{ type, f, q }], at, node)); node.connect(dest);
    if (trem) { const tg = this.ac.createGain(), m = this.ac.createOscillator(), g = this.ac.createGain(); tg.gain.value = 1 - trem[1] / 2; m.type = trem[2] || 'sine'; m.frequency.value = trem[0] * this.rate; g.gain.value = trem[1] / 2; node.disconnect(); node.connect(tg); tg.connect(dest); m.connect(g); g.connect(tg.gain); this.track(m, t0, t1); }
    this.track(s, t0, t1, this.eng.random() * 1.8); return this;
  }
  // Удар по предмету: собственные частоты [[Гц, громкость, спад], ...]
  modes(list, { at = 0, g = 1, a = 0.0015 } = {}) { for (const [f, m, d] of list) this.tone({ at, f, g: m * g, a, d }); return this; }
}
