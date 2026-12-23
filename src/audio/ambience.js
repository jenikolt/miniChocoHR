// Цех за стеной: один заранее посчитанный 8-секундный круг (почти бесплатно для CPU) и редкие события поверх.
const SR = 22050, SEC = 8;
function factoryLoop(ac) {
  const n = SR * SEC, x = Math.floor(SR * 0.5), d = new Float32Array(n + x), out = ac.createBuffer(1, n, SR), o = out.getChannelData(0); let b = 0, l = 0;
  for (let i = 0; i < n + x; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.09; l += (b - l) * 0.12; d[i] = l; }
  for (let i = 0; i < n; i++) { const k = i < x ? i / x : 1, t = i / SR, slow = 1 + 0.25 * Math.sin(2 * Math.PI * t / 8); o[i] = (i < x ? d[i] * Math.sqrt(k) + d[n + i] * Math.sqrt(1 - k) : d[i]) * 0.05; for (const [f, g] of [[55, 0.05], [110, 0.036], [165.25, 0.014], [220.5, 0.008]]) o[i] += Math.sin(2 * Math.PI * f * t) * g * slow; }
  // Ролики конвейера: «та-дам» раз в секунду, слегка неровно; хвост заворачивается в начало
  const hit = (t, f, g, dec) => { const s = Math.floor(t * SR); let lp = 0; for (let i = 0; i < SR * dec * 5; i++) { const e = Math.exp(-i / (SR * dec)) * Math.min(1, i / 40); lp += (Math.random() * 2 - 1 - lp) * 0.14; o[(s + i) % n] += (Math.sin(2 * Math.PI * f * i / SR) * 0.7 + lp * 1.6) * e * g; } };
  for (let i = 0; i < 8; i++) { const j = (i * 7 % 5) * 0.004; hit(i + 0.1 + j, 148, 0.1, 0.035); hit(i + 0.29 + j, 176, 0.065, 0.028); if (i % 4 === 3) { hit(i + 0.62, 92, 0.13, 0.07); hit(i + 0.7, 430, 0.03, 0.03); } }
  return out;
}

export function createAmbience(eng) {
  const { ac } = eng, bus = ac.createGain(); bus.gain.value = 0; bus.connect(eng.bus.amb); let src = null, buf = null, nextBubble = 0, nextHorn = 0;
  const voice = at => eng.voice('amb', { at, dest: bus, pan: eng.random() * 1.2 - 0.6 });
  function bubbles(at) { const v = voice(at), n = 3 + Math.floor(eng.random() * 5); let t = 0; for (let i = 0; i < n; i++) { const f = v.r(130, 330); v.tone({ at: t, f: [[0, f], [0.09, f * 1.7]], g: v.r(0.12, 0.26), a: 0.012, d: v.r(0.06, 0.11) }); t += v.r(0.07, 0.24); } }
  function horn(at) { const v = voice(at), lp = [{ type: 'lowpass', f: 620, q: 0.7 }]; for (const [f, g] of [[233, 0.08], [293.6, 0.055], [349, 0.03]]) for (const [s, h] of [[0, 0.25], [0.5, 0.7]]) v.tone({ at: s, type: 'sawtooth', f: [[0, f * 0.94], [0.12, f]], g, a: 0.07, h, d: 0.35, filters: lp }); }
  return {
    get active() { return !!src; },
    set(level) {
      const t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(level * AMB_GAIN, t, 0.35);
      if (level > 0 && !src) { buf ||= factoryLoop(ac); src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const s = src; s.connect(bus); s.onended = () => s.disconnect(); s.start(t); nextBubble = t + 2.5; nextHorn = t + 14; }
      else if (level <= 0 && src) { src.stop(t + 2); src = null; }
    },
    tick(until) { if (!src) return; if (nextBubble < until) { bubbles(Math.max(ac.currentTime + 0.01, nextBubble)); nextBubble = until + 5 + eng.random() * 11; } if (nextHorn < until) { horn(Math.max(ac.currentTime + 0.01, nextHorn)); nextHorn = until + 35 + eng.random() * 45; } }
  };
}
const AMB_GAIN = 0.5;
