// Музыка: события такта раскладываются в очередь, планировщик ставит их с запасом. Вызывать tick раз в ~250 мс.
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => { const m = s.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const hz = n => 440 * 2 ** ((n - 69) / 12);
// «C5:1.5 r:.5» → [[доля, длина, нота]]
const line = s => { let b = 0; const out = []; for (const w of s.trim().split(/\s+/)) { const [n, d] = w.split(':'); if (n !== 'r') out.push([b, +d, midi(n)]); b += +d; } return out; };
const chord = s => s.split(' ').map(midi);

const INST = {
  whistle: (v, n, d, g) => v.tone({ f: [[0, hz(n) * 0.965], [0.06, hz(n)]], g: 0.3 * g, a: 0.035, h: Math.max(0.02, d - 0.08), d: 0.1, vib: [5.6, 16] }).noise({ f: hz(n) * 1.5, q: 5, g: 0.05 * g, a: 0.03, h: d * 0.5, d: 0.1 }),
  vibes: (v, n, d, g) => v.tone({ f: hz(n), g: 0.3 * g, a: 0.003, d: 0.5 + d, trem: [4.6, 0.25] }).tone({ f: hz(n) * 3.99, g: 0.05 * g, a: 0.001, d: 0.16 }),
  box: (v, n, d, g) => v.tone({ f: hz(n), g: 0.3 * g, a: 0.002, d: 0.7 + d * 0.6 }).tone({ f: hz(n) * 3.01, g: 0.06 * g, a: 0.001, d: 0.2 }).noise({ f: 3800, q: 2, g: 0.04 * g, a: 0.001, d: 0.012 }),
  comp: (v, ns, d, g) => { for (const n of ns) v.tone({ type: 'triangle', f: hz(n), g: 0.11 * g, a: 0.004, d: 0.1 + d * 0.5, filters: [{ type: 'lowpass', f: 1700, q: 0.5 }] }); v.noise({ f: 1900, q: 1.5, g: 0.03 * g, a: 0.001, d: 0.015 }); },
  pad: (v, ns, d, g) => { for (const n of ns) v.tone({ f: hz(n), g: 0.1 * g, a: 0.35, h: d * 0.5, d: d * 0.7, fm: [2, 0.35, d], trem: [3.1, 0.2] }); },
  bass: (v, n, d, g) => v.tone({ type: 'triangle', f: [[0, hz(n) * 1.03], [0.03, hz(n)]], g: 0.42 * g, a: 0.006, h: d * 0.3, d: d * 0.6 + 0.08, filters: [{ type: 'lowpass', f: [[0, 900], [0.25, 320]], q: 0.7 }] }).tone({ f: hz(n + 12), g: 0.06 * g, d: 0.12 }),
  block: (v, n, d, g) => v.modes([[n, 0.3, 0.045], [n * 1.52, 0.12, 0.03]], { g }),
  shaker: (v, n, d, g) => v.noise({ type: 'highpass', f: 5200, q: 0.6, g: 0.1 * g, a: 0.012, d: 0.04 }),
  steam: (v, n, d, g) => v.noise({ type: 'highpass', f: [[0, 2600], [0.25, 4800]], q: 0.6, g: 0.1 * g, a: 0.03, d: 0.24 }),
  thud: (v, n, d, g) => v.tone({ f: [[0, 120], [0.05, 58]], g: 0.4 * g, a: 0.002, d: 0.1 }).noise({ color: 'pink', type: 'lowpass', f: 700, q: 0.5, g: 0.15 * g, d: 0.03 })
};

// Заводская босса: свистящий мастер, вибрафон, контрабас, деревянные чурочки, пар и пресс
const T = {
  chords: [['F2', 'E4 G4 A4'], ['D2', 'C4 F#4 A4'], ['G2', 'D4 F4 Bb4'], ['C2', 'Bb3 E4 G4'], ['A2', 'C4 E4 G4'], ['D2', 'C4 F#4 A4'], ['G2', 'Bb3 D4 F4'], ['F2', 'C4 D4 A4'], ['Bb2', 'D4 F4 A4'], ['Bb2', 'Db4 F4 G4'], ['A2', 'C4 E4 G4'], ['D2', 'C4 Eb4 F#4'], ['G2', 'D4 F4 Bb4'], ['C2', 'Bb3 E4 A4'], ['F2', 'C4 D4 A4'], ['C2', 'Bb3 D4 G4']].map(([b, c]) => [midi(b), chord(c)]),
  tune: ['C5:1.5 A4:.5 r:.5 C5:.5 D5:.5 C5:.5', 'A4:1 F#4:.5 A4:1.5 r:1', 'Bb4:1.5 G4:.5 r:.5 Bb4:.5 C5:.5 Bb4:.5', 'G4:1 E4:.5 G4:1.5 r:1', 'E5:1.5 C5:.5 r:.5 E5:.5 F5:.5 E5:.5', 'D5:1 C5:.5 F#4:1.5 r:1', 'G4:.5 A4:.5 Bb4:.5 D5:.5 C5:.5 Bb4:.5 G4:.5 E4:.5', 'F4:1.5 C5:.5 F4:1 r:1', 'D5:2 F5:1 D5:1', 'Db5:2 F5:1 Db5:1', 'C5:1.5 E5:.5 C5:1 A4:1', 'F#4:.5 A4:.5 C5:.5 Eb5:1 D5:.5 r:1', 'D5:1 Bb4:.5 G4:1.5 Bb4:1', 'C5:1 Bb4:.5 E4:1.5 G4:1', 'A4:.5 r:.5 A4:.5 r:.5 C5:.5 r:.5 F5:1', 'r:1 E5:.5 E5:.5 r:.5 C5:.5 r:1'].map(line)
};
const D = { chords: [['F2', 'A3 C4 E4 G4'], ['D2', 'F3 A3 C4 E4'], ['Bb2', 'F3 A3 D4'], ['C2', 'F3 Bb3 D4'], ['A2', 'G3 C4 E4'], ['D2', 'F3 A3 E4'], ['G2', 'F3 Bb3 D4 A4'], ['C2', 'E3 Bb3 D4']].map(([b, c]) => [midi(b), chord(c)]), scale: chord('C5 D5 F5 G5 A5 C6') };
const E = {
  chords: [['F2', 'A3 C4 F4'], ['C2', 'G3 Bb3 E4'], ['D2', 'A3 D4 F4'], ['A2', 'G3 C4 E4'], ['Bb2', 'F3 Bb3 D4'], ['F2', 'A3 C4 F4'], ['G2', 'Bb3 D4 F4'], ['C2', 'G3 Bb3 E4'], ['F2', 'A3 C4 F4'], ['C2', 'G3 Bb3 E4'], ['D2', 'A3 D4 F4'], ['A2', 'G3 C4 E4'], ['Bb2', 'F3 Bb3 D4'], ['Bb2', 'F3 G3 Db4'], ['C2', 'G3 Bb3 E4'], ['F2', 'A3 C4 F4 A4']].map(([b, c]) => [midi(b), chord(c)]),
  tune: ['C5:2 A4:1', 'Bb4:2 G4:1', 'A4:1 D5:1 F5:1', 'E5:2 C5:1', 'D5:1.5 C5:.5 Bb4:1', 'A4:2 C5:1', 'Bb4:1 A4:1 G4:1', 'G4:2 r:1', 'F5:2 C5:1', 'E5:2 Bb4:1', 'D5:1 F5:1 A5:1', 'G5:2 E5:1', 'F5:1.5 D5:.5 Bb4:1', 'Db5:2 F5:1', 'E5:1 D5:1 E5:1', 'F5:3'].map(line)
};

const TRACKS = {
  title: { spb: 60 / 126, beats: 4, bars: 16, loop: true, gain: 0.13, bar(i, on, r, pass) {
    const [b, c] = T.chords[i], fifth = b + (i === 9 ? 9 : 7) - (b > 43 ? 12 : 0), lead = pass % 2 ? 'vibes' : 'whistle';
    on(0, 'bass', b, 1.3, 1); on(1.5, 'bass', fifth, 0.4, 0.7); on(2, 'bass', fifth, 1.3, 0.85); if (i === 6) on(3, 'bass', 36, 0.9, 0.9); else on(3.5, 'bass', b, 0.4, 0.7);
    for (const x of i % 2 ? [0.5, 2, 3.5] : [0, 1.5, 3]) on(x, 'comp', i === 6 && x >= 3 ? chord('Bb3 E4 G4') : c, 0.35, 0.9);
    for (const x of i % 2 ? [1, 2] : [0, 1.5, 3]) on(x, 'block', x === 0 ? 920 : 1180, 0, 0.55);
    for (let x = 0; x < 8; x++) on(x / 2, 'shaker', 0, 0, x % 2 ? 0.9 : 0.45);
    if (i % 4 === 3) { on(3, 'steam', 0, 0, 0.9); on(3.5, 'thud', 0, 0, 0.8); }
    for (const [x, d, n] of T.tune[i]) on(x, lead, n + (lead === 'whistle' ? 12 : 0), d * 0.45, 0.8 + 0.2 * r());
    if (i === 7 || i === 15) [77, 81, 84].forEach((n, k) => on(3 + k / 3, 'vibes', n, 0.2, 0.5));
  } },
  day: { spb: 60 / 66, beats: 4, bars: 8, loop: true, gain: 0.085, bar(i, on, r, pass) {
    const [b, c] = D.chords[i]; if (pass % 3 === 2 && i > 3) return; // передышка, чтобы не надоедала
    on(0, 'pad', c, 3.2, 1); on(0, 'bass', b, 1.6, 0.45); if (r() < 0.5) on(2.5, 'bass', b + 7, 0.6, 0.28);
    let n = Math.floor(r() * 6); for (const x of [0.5, 1.5, 2, 3, 3.5]) if (r() < 0.34) { n = Math.max(0, Math.min(5, n + Math.floor(r() * 3) - 1)); on(x, 'vibes', D.scale[n], 0.7, 0.35 + r() * 0.2); }
  } },
  end: { spb: 60 / 112, beats: 3, bars: 16, loop: false, gain: 0.16, slow: i => i < 13 ? 1 : [1.12, 1.3, 1.5][i - 13], bar(i, on) {
    const [b, c] = E.chords[i], last = i === 15; on(0, 'bass', b, last ? 2.4 : 0.8, 0.9);
    if (last) { on(0, 'pad', c, 2.6, 1); c.forEach((n, k) => on(0.12 * k, 'box', n + 12, 1.6, 0.7)); on(0, 'box', 89, 2, 1); on(2, 'thud', 0, 0, 0.7); on(2, 'steam', 0, 0, 0.9); return; }
    for (const x of [1, 2]) on(x, 'comp', c, 0.4, 0.8); if (i >= 8) { on(0, 'pad', c, 1.1, 0.5); on(1, 'shaker', 0, 0, 0.8); on(2, 'shaker', 0, 0, 0.6); }
    for (const [x, d, n] of E.tune[i]) { on(x, 'box', n + 12, d * 0.5, 0.9); if (i >= 8) on(x, 'whistle', n, d * 0.45, 0.55); }
  } }
};
export const TRACK_NAMES = Object.keys(TRACKS);

export function createPlayer(eng) {
  const { ac } = eng; let cur = null;
  function fill() { // следующий такт → очередь событий
    const { tr } = cur; if (cur.i >= tr.bars) { if (!tr.loop) { cur.over = true; return; } cur.i = 0; cur.pass++; }
    const spb = tr.spb * (tr.slow?.(cur.i) ?? 1), q = []; tr.bar(cur.i, (beat, inst, n, d, g) => q.push([cur.next + beat * spb, inst, n, d, g]), eng.random, cur.pass);
    q.sort((a, b) => a[0] - b[0]); cur.q = q; cur.k = 0; cur.next += tr.beats * spb; cur.i++;
  }
  return {
    get active() { return !!cur; },
    get name() { return cur?.name ?? null; },
    start(name) { if (cur?.name === name) return; this.stop(); const tr = TRACKS[name]; if (!tr) return; const out = ac.createGain(); out.gain.value = tr.gain; out.connect(eng.bus.music); cur = { name, tr, out, i: 0, pass: 0, q: [], k: 0, next: ac.currentTime + 0.12, voices: [] }; },
    stop(fade = 0.5) { if (!cur) return; const { out, voices } = cur, t = ac.currentTime; out.gain.setTargetAtTime(0, t, fade / 5); for (const v of voices) if (!v.done) v.stop(fade); cur = null; },
    tick(until) {
      if (!cur) return; const now = ac.currentTime; cur.voices = cur.voices.filter(v => !v.done);
      if (cur.next < now - 0.5 && cur.k >= cur.q.length) cur.next = now + 0.1; // после заминки продолжаем с текущего места, а не догоняем
      for (;;) {
        if (cur.k >= cur.q.length) { if (cur.over || cur.next > until) break; fill(); if (cur.over) break; continue; }
        const t = cur.q[cur.k][0]; if (t > until) break; let e = cur.k; while (e < cur.q.length && cur.q[e][0] - t < 0.001) e++;
        const notes = cur.q.slice(cur.k, e); cur.k = e; if (t < now - 0.03) continue; // всё, что звучит разом, — один голос
        const v = eng.voice('music', { at: Math.max(t, now + 0.003), dest: cur.out, jitter: 0.0015 }); if (v) { for (const [, inst, n, d, g] of notes) INST[inst](v, n, d, g); cur.voices.push(v); }
      }
      if (cur.over && !cur.voices.some(v => !v.done)) { cur.out.disconnect(); cur = null; }
    }
  };
}
