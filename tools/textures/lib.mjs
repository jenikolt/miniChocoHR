// Плавающие картинки для запекания текстур: {w, h, n, d:Float32Array}. Всё бесшовное.
import sharp from 'sharp';
export const img = (w, h, n, f) => { const d = new Float32Array(w * h * n); const o = { w, h, n, d }; if (f) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f((x + 0.5) / w, (y + 0.5) / h, x, y); if (n === 1) d[y * w + x] = v; else for (let k = 0; k < n; k++) d[(y * w + x) * n + k] = v[k]; } return o; };
export const s2l = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), l2s = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export const hex = h => [1, 3, 5].map(i => s2l(parseInt(h.slice(i, i + 2), 16) / 255));
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrap = (a, n) => ((a % n) + n) % n;
/** Файл → линейные RGB 0..1 нужного размера (raw: без перевода в линейное, для карт нормалей). */
export async function load(file, w, h = w, { raw = false, rot = 0 } = {}) { const { data } = await sharp(file).rotate(rot).resize(w, h, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { w, h, n: 3, d: Float32Array.from(data, v => (raw ? v / 255 : s2l(v / 255))) }; }
/** SVG → яркость 0..1 */
export async function svg(w, h, body, vb = `0 0 ${w} ${h}`) { const { data, info } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`)).flatten({ background: '#000' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { w, h, n: 1, d: Float32Array.from({ length: w * h }, (_, i) => data[i * info.channels] / 255) }; }
export const at = (m, x, y, k = 0) => m.d[(wrap(y, m.h) * m.w + wrap(x, m.w)) * m.n + k];
export function sample(m, u, v, k = 0) { const x = wrap(u, 1) * m.w - 0.5, y = wrap(v, 1) * m.h - 0.5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return mix(mix(at(m, i, j, k), at(m, i + 1, j, k), a), mix(at(m, i, j + 1, k), at(m, i + 1, j + 1, k), a), b); }
export const lum = m => (m.n === 1 ? m : img(m.w, m.h, 1, (u, v, x, y) => 0.2126 * at(m, x, y, 0) + 0.7152 * at(m, x, y, 1) + 0.0722 * at(m, x, y, 2)));
export const mean = m => { const s = new Array(m.n).fill(0); for (let i = 0; i < m.d.length; i++) s[i % m.n] += m.d[i]; return s.map(v => v / (m.d.length / m.n)); };

export function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Периодический шум значений: px, py — число ячеек на тайл. */
export function noise(u, v, px, py = px, s = 0) { const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * f * (f * (f * 6 - 15) + 10), b = g * g * g * (g * (g * 6 - 15) + 10), q = (p, r) => hash(wrap(i + p, px), wrap(j + r, py), s); return mix(mix(q(0, 0), q(1, 0), a), mix(q(0, 1), q(1, 1), a), b); }
export function fbm(u, v, px, py = px, oct = 4, s = 0) { let r = 0, a = 0.5, sum = 0; for (let o = 0; o < oct; o++) { r += a * noise(u, v, px << o, py << o, s + o * 17); sum += a; a *= 0.5; } return r / sum; }
/** Ячейки Вороного на торе: {id, d1, d2} */
export function voronoi(u, v, n, s = 0) { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9, id = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ci = wrap(i + a, n), cj = wrap(j + b, n), dx = i + a + hash(ci, cj, s) - x, dy = j + b + hash(ci, cj, s + 1) - y, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; id = cj * n + ci; } else if (d < d2) d2 = d; } return { id, d1, d2 }; }
export function blur(m, r) { let a = m; for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = { ...a, d: new Float32Array(a.d.length) }; const ker = []; let sum = 0; const R = Math.ceil(r * 2.5); for (let i = -R; i <= R; i++) { const k = Math.exp(-i * i / (2 * r * r)); ker.push(k); sum += k; } for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) for (let k = 0; k < a.n; k++) { let s = 0; for (let i = -R; i <= R; i++) s += ker[i + R] * at(a, x + dx * i, y + dy * i, k); b.d[(y * a.w + x) * a.n + k] = s / sum; } a = b; } return a; }
/** Крупное размытие одноканальной карты через уменьшение в 16 раз. */
export function blurBig(m, r) { const k = 16, w = m.w / k, h = m.h / k, s = img(w, h, 1, (u, v, x, y) => { let t = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) t += m.d[(y * k + j) * m.w + x * k + i]; return t / k / k; }), b = blur(s, r / k); return img(m.w, m.h, 1, (u, v) => sample(b, u, v)); }
/** Карта высот → нормали OpenGL. k — перепад высоты в пикселях. */
export const normal = (hm, k) => img(hm.w, hm.h, 3, (u, v, x, y) => { const dx = (at(hm, x + 1, y) - at(hm, x - 1, y)) * k / 2, dy = (at(hm, x, y - 1) - at(hm, x, y + 1)) * k / 2, l = Math.hypot(dx, dy, 1); return [0.5 - dx / l / 2, 0.5 - dy / l / 2, 0.5 + 0.5 / l]; });
/** Фото → палитра: цвет base, контраст по яркости c, остаток собственного оттенка sat. Крупные пятна (r px) выравниваются, чтобы не было видно повтора. */
export function tint(m, base, { c = 0.7, sat = 0.3, flat = 0 } = {}) { const L = lum(m), mL = mean(L)[0], mc = mean(m), big = flat ? blurBig(L, flat) : null; return img(m.w, m.h, 3, (u, v, x, y) => { const l = at(L, x, y), r = Math.pow(l / (big ? at(big, x, y) : mL), c); return base.map((b, k) => b * r * mix(1, (at(m, x, y, k) / mc[k]) / (l / mL), sat)); }); }
/** Сохранить; возвращает размер и средний линейный цвет. gamma=false для карт данных. */
export async function save(m, file, { q = 72, gamma = true } = {}) { const n = m.n, b = Buffer.alloc(m.d.length); for (let i = 0; i < b.length; i++) b[i] = Math.round(clamp(gamma ? l2s(clamp(m.d[i])) : m.d[i]) * 255); const r = await sharp(b, { raw: { width: m.w, height: m.h, channels: n } }).jpeg({ quality: Math.min(q + 14, 90), mozjpeg: true, chromaSubsampling: gamma ? '4:2:0' : '4:4:4' }).toFile(file); return { size: r.size, mean: mean({ ...m, d: m.d.map(v => clamp(v)) }) }; }
