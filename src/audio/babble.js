// Бормотание: буквы текста превращаются в условные форманты. Один источник, три форманты и шум согласных на всю фразу — вся автоматизация ставится сразу.
const VOWEL = { а: [760, 1250], я: [700, 1450], о: [500, 880], ё: [480, 1150], у: [330, 700], ю: [330, 1100], э: [560, 1750], е: [470, 1900], ы: [360, 1500], и: [300, 2250] };
const LATIN = { a: 'а', e: 'е', i: 'и', o: 'о', u: 'у', y: 'ы' };
const HISS = { с: 5600, з: 4800, ц: 5200, ш: 2700, щ: 3300, ж: 2300, ч: 3100, х: 1500, ф: 4200, s: 5600, z: 4800, f: 4200, x: 5000, c: 5200, h: 1500 };
const BURST = { п: 700, б: 500, т: 3600, д: 2800, к: 1700, г: 1300, p: 700, b: 500, t: 3600, d: 2800, k: 1700, g: 1300 };
const VOICED = 'збдгжвzbdgv';
const TIMBRE = {
  warm: { gain: 0.92, f0: 148, scale: 1, q: 7, mix: [1, 0.62, 0.22], breath: 0.05, vib: 14, lp: 3000 },
  nasal: { gain: 0.79, f0: 168, scale: 1.05, q: 11, mix: [0.55, 0.95, 0.5], breath: 0.02, vib: 10, lp: 4200, nose: 1080 },
  gruff: { gain: 1.25, f0: 104, scale: 0.9, q: 6, mix: [1, 0.6, 0.26], breath: 0.16, vib: 32, lp: 2600, sub: 0.5 },
  squeaky: { gain: 0.6, f0: 232, scale: 1.24, q: 8, mix: [0.85, 0.8, 0.4], breath: 0.04, vib: 24, lp: 5200 },
  robot: { gain: 0.92, f0: 128, scale: 1, q: 13, mix: [1, 0.85, 0.5], breath: 0, vib: 0, lp: 4400, robot: true }
};
// Общая громкость речи относительно эффектов и музыки: 1 — исходная
const LOUDNESS = 0.7;
const MAX = 7, num = (x, d, lo, hi) => Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d;

// Чистая функция: текст → расписание. Её же проверяет node-тест.
export function plan(voice, raw) {
  const { rate, timbre } = voice || {}, k = 0.052 / Math.sqrt(num(rate, 1, 0.5, 2)), text = String(raw ?? '').trim().toLowerCase().slice(0, Math.floor(MAX / 0.045)), T = TIMBRE[timbre] || TIMBRE.warm;
  if (!text) return { duration: 0, items: [], T };
  const duration = Math.min(MAX, Math.max(0.32, text.length * k)), items = []; let phrase = 0;
  for (const ch0 of text) {
    const ch = LATIN[ch0] || ch0; let it;
    if (VOWEL[ch]) it = { kind: 'v', w: 1.7, f: VOWEL[ch] };
    else if (/[0-9]/.test(ch)) it = { kind: 'v', w: 1.9, f: Object.values(VOWEL)[+ch] };
    else if (HISS[ch]) it = { kind: 's', w: 0.95, f: HISS[ch], voiced: VOICED.includes(ch) };
    else if (BURST[ch]) it = { kind: 'p', w: 0.8, f: BURST[ch], voiced: VOICED.includes(ch) };
    else if (/[a-zа-я]/.test(ch) && !'ьъ'.includes(ch)) it = { kind: 'n', w: 0.8 };
    else if (/[.!?…;:]/.test(ch)) it = { kind: '_', w: 3, stop: ch };
    else if (/[,—–]/.test(ch)) it = { kind: '_', w: 1.8, stop: ',' };
    else it = { kind: '_', w: 0.4 };
    if (it.stop && items.length && items[items.length - 1].stop) { items[items.length - 1].w += 0.5; continue; } // «?!», «...» — одна пауза
    it.phrase = phrase; if (it.stop) phrase++; items.push(it);
  }
  const ends = items.filter(i => i.stop).map(i => i.stop); while (items.length && items[items.length - 1].kind === '_') items.pop(); // речь звучит до самого конца
  if (!items.some(i => i.kind === 'v')) { items.length = 0; items.push({ kind: 'n', w: 1, phrase: 0 }, { kind: 'v', w: 2, f: [360, 900], phrase: 0 }, { kind: 'n', w: 2, phrase: 0 }); } // «…» → «хм»
  const unit = duration / items.reduce((s, i) => s + i.w, 0); let t = 0; for (const i of items) { i.t = t; i.d = i.w * unit; t += i.d; }
  const span = {}; for (const i of items) if (i.kind !== '_') { const s = span[i.phrase] ||= { a: i.t, b: 0 }; s.b = i.t + i.d; }
  for (const i of items) { const s = span[i.phrase]; i.end = ends[i.phrase] || '.'; i.k = s ? Math.min(1, (i.t - s.a) / Math.max(0.01, s.b - s.a)) : 0; }
  return { duration, items, T };
}

// Мелодика фразы: вопрос взлетает в конце, восклицание начинается высоко, точка опускает
export function contour(end, k) {
  if (end === '?') return 1 + 0.06 * (1 - k) + 0.55 * Math.max(0, (k - 0.62) / 0.38) ** 1.3;
  if (end === '!') return 1.34 - 0.36 * k; if (end === ',') return 1.02 + 0.13 * k; if (end === '…') return 1.02 - 0.2 * k;
  return 1.13 - 0.27 * k;
}

export function speak(eng, voice, text, p = plan(voice, text)) {
  if (!p.items.length) return null;
  const { T, items, duration } = p, v = eng.voice('voice', { gain: T.gain * LOUDNESS, jitter: 0 }), ac = eng.ac, t0 = v.t0, t1 = t0 + duration, pitch = num(voice?.pitch, 1, 0.5, 2), body = 1 + (pitch - 1) * 0.22;
  const node = (g, to) => { const n = ac.createGain(); n.gain.value = g; n.connect(to); return n; };
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = T.lp; lp.Q.value = 0.4; lp.connect(v.out);
  let mouthOut = lp, ring; if (T.robot) { ring = node(0.6, lp); mouthOut = ring; }
  const amp = node(0, mouthOut), bands = [0, 1, 2].map(i => { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = T.q * (1 + i * 0.25); f.frequency.value = [500, 1400, 2600][i] * T.scale; f.connect(node(T.mix[i] * (T.q / 7), amp)); return f; });
  if (T.nose) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = T.nose; f.Q.value = 5; f.connect(node(0.5, amp)); bands.push(f); }
  const osc = (type, g, to) => { const o = ac.createOscillator(); o.type = type; const n = ac.createGain(); n.gain.value = g; o.connect(n); to.forEach(x => n.connect(x)); return o; };
  const noiseSrc = to => { const s = ac.createBufferSource(); s.buffer = eng.white; s.loop = true; s.connect(to); return s; };
  const src = osc('sawtooth', 1, bands), tuned = [[src, 1]];
  if (T.sub) { const s = osc('square', T.sub * 0.5, bands); tuned.push([s, 0.5]); }
  if (T.breath) { const b = ac.createGain(); b.gain.value = T.breath; bands.forEach(x => b.connect(x)); v.track(noiseSrc(b), t0, t1 + 0.03, eng.random()); }
  if (T.vib) { const l = osc('sine', T.vib, tuned.map(([o]) => o.detune)); l.frequency.value = 5.4; v.track(l, t0, t1 + 0.03); }
  if (ring) { const l = osc('square', 0.4, [ring.gain]); l.frequency.value = 46; v.track(l, t0, t1 + 0.03); }
  const hiss = node(0, v.out), hf = ac.createBiquadFilter(); hf.type = 'bandpass'; hf.Q.value = 1.5; hf.connect(hiss); hf.frequency.value = 3000; v.track(noiseSrc(hf), t0, t1 + 0.03, eng.random());

  amp.gain.setValueAtTime(0, t0); hiss.gain.setValueAtTime(0, t0); let accent = 1;
  for (const i of items) {
    const t = t0 + i.t, d = i.d, tc = Math.min(0.014, d * 0.22), loud = i.end === '!' ? 1.2 : 1;
    if (i.kind === 'v') {
      accent = eng.random() < 0.32 ? 1.1 : 0.95 + eng.random() * 0.08; let f0 = T.f0 * pitch * contour(i.end, i.k) * accent;
      if (T.robot) f0 = T.f0 * pitch * 2 ** (Math.round(eng.random() * 3 - 1 + (i.end === '?' ? i.k * 5 : 0)) * 2 / 12);
      for (const [o, m] of tuned) if (T.robot) o.frequency.setValueAtTime(f0 * m, t); else o.frequency.setTargetAtTime(f0 * m, t, 0.022);
      const F = [i.f[0], i.f[1], 1500 + i.f[1] * 0.62]; for (let b = 0; b < 3; b++) bands[b].frequency.setTargetAtTime(F[b] * T.scale * body, t, tc);
      amp.gain.setTargetAtTime(loud * (accent > 1.05 ? 1 : 0.8), t, tc); amp.gain.setTargetAtTime(loud * 0.5, t + d * 0.6, d * 0.2);
    } else if (i.kind === 'n') { bands[0].frequency.setTargetAtTime(280 * T.scale, t, tc); bands[1].frequency.setTargetAtTime(1100 * T.scale, t, tc); amp.gain.setTargetAtTime(0.32, t, tc); }
    else if (i.kind === '_') amp.gain.setTargetAtTime(i.stop ? 0 : 0.12, t, tc);
    else {
      amp.gain.setTargetAtTime(i.voiced ? 0.2 : 0.015, t, tc * 0.7); const burst = i.kind === 'p', on = burst ? t + d * 0.5 : t, g = (burst ? 0.13 : 0.085) * (i.voiced ? 0.5 : 1);
      hf.frequency.setValueAtTime(i.f * T.scale, on); hiss.gain.setTargetAtTime(g, on, burst ? 0.002 : 0.01); hiss.gain.setTargetAtTime(0, t + d * (burst ? 0.75 : 0.8), 0.007);
    }
  }
  for (const n of [amp, hiss]) n.gain.setTargetAtTime(0, t1 - 0.05, 0.011);
  for (const [o, m] of tuned) { o.frequency.setValueAtTime(T.f0 * pitch * 1.05 * m, t0); v.track(o, t0, t1 + 0.03); }
  eng.duck(t0, t1); return v;
}
