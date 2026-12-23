// Детерминированный генератор случайных чисел: одинаковое зерно → одинаковый кандидат.
export function makeRng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = {
    seed, next,
    float: (lo = 0, hi = 1) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), // включительно
    chance: p => next() < p,
    pick: arr => arr[Math.floor(next() * arr.length)],
    weighted: pairs => { let s = 0; for (const [, w] of pairs) s += w; let x = next() * s; for (const [v, w] of pairs) if ((x -= w) <= 0) return v; return pairs[pairs.length - 1][0]; },
    shuffle: arr => { const o = arr.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; },
    sample: (arr, n) => r.shuffle(arr).slice(0, n),
    fork: () => makeRng((next() * 2 ** 32) >>> 0),
  };
  return r;
}
