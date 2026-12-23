// Анимации по времени. Все промисы завершаются всегда (и при отмене), чтобы сценарий не зависал.
export const ease = {
  linear: t => t,
  in: t => t * t * t,
  out: t => 1 - (1 - t) ** 3,
  inOut: t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
  elastic: t => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
};
const live = new Set();
/** tween(секунды, k => {...}, ease) → промис с методом cancel() */
export function tween(dur, fn, e = ease.inOut) {
  let done; const p = new Promise(r => (done = r));
  const job = { t: 0, dur: Math.max(dur, 1e-4), fn, e, done };
  live.add(job); fn(e(0));
  p.cancel = () => { if (live.delete(job)) done(false); };
  return p;
}
export const wait = s => tween(s, () => {}, ease.linear);
/** Плавно довести поля объекта: to(mesh.position, {y: 1}, .3) */
export function to(obj, target, dur = 0.4, e = ease.inOut) {
  const from = {}; for (const k in target) from[k] = obj[k];
  return tween(dur, k => { for (const n in target) obj[n] = from[n] + (target[n] - from[n]) * k; }, e);
}
export function updateTweens(dt) {
  for (const j of [...live]) {
    if (!live.has(j)) continue;
    j.t += dt; const k = Math.min(j.t / j.dur, 1);
    j.fn(j.e(k));
    if (k >= 1 && live.delete(j)) j.done(true);
  }
}
export const tweensActive = () => live.size > 0;
/** Экспоненциальное сглаживание, не зависит от частоты кадров */
export const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
