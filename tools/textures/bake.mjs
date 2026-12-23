// Запекание текстур в src/assets/tex и манифеста src/world/textures/manifest.js.
// node tools/textures/bake.mjs <папка с исходниками Poly Haven 1k> [имена через запятую]
// Исходники: имя_Diffuse.jpg / имя_nor_gl.jpg, список — в docs/ASSETS.md.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { img, hex, load, svg, sample, at, lum, mean, noise, fbm, voronoi, hash, blur, normal, tint, save, mix, smooth, clamp, wrap } from './lib.mjs';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), SRC = process.argv[2], ONLY = process.argv[3]?.split(','), OUT = path.join(ROOT, 'src/assets/tex'), MAN = path.join(OUT, 'means.json');
if (!SRC) throw new Error('нужна папка с исходниками'); mkdirSync(OUT, { recursive: true });
const means = existsSync(MAN) ? JSON.parse(readFileSync(MAN, 'utf8')) : {}, ph = (n, k = 'Diffuse') => path.join(SRC, `${n}_${k}.jpg`);
const color = async (name, m, q) => { const r = await save(m, path.join(OUT, name + '.jpg'), { q }); means[name] = r.mean.map(v => +v.toFixed(4)); console.log(name, (r.size / 1024).toFixed(0) + 'K'); };
const data = async (name, m, q = 78) => { const r = await save(m, path.join(OUT, name + '.jpg'), { q, gamma: false }); console.log(name, (r.size / 1024).toFixed(0) + 'K'); };
const grey = (m, f) => img(m.w, m.h, 1, (u, v, x, y) => f(at(m, x, y), u, v, x, y));
const tone = (h, base, f) => img(h.w, h.h, 3, (u, v, x, y) => { const k = f(at(h, x, y), u, v); return base.map(b => b * k); });

const RECIPES = {
  async wood_desk() { const p = await load(ph('walnut_veneer_02'), 1024), t = tint(p, hex('#7a4526'), { c: 0.95, sat: 0.35, flat: 170 }); await color('wood_desk', t, 74); await data('wood_n', normal(blur(lum(await load(ph('walnut_veneer_02'), 512)), 0.6), 5), 66); },
  async wood_light() { await color('wood_light', tint(await load(ph('black_walnut_veneer_02'), 512), hex('#c48a4f'), { c: 0.75, sat: 0.3, flat: 120 }), 72); },
  async wood_dark() { await color('wood_dark', tint(await load(ph('rosewood_veneer_02'), 512), hex('#4a2a1a'), { c: 1.15, sat: 0.2, flat: 120 }), 70); },
  // Паркет «ёлочкой»: тайл 2.8 м, плашка 7×35 см, у каждой свой кусок шпона, тон и микронаклон
  async floor() {
    const N = 1024, cells = 40, n = 5, src = [await load(ph('oak_veneer_01'), 1024, 1024, { rot: 90 }), await load(ph('walnut_veneer_02'), 1024)].map(m => tint(m, [1, 1, 1], { c: 0.6, sat: 0, flat: 90 })), base = hex('#b98a5c'), warm = hex('#c2874e');
    const plank = (u, v) => { const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), k = wrap(i - j, 2 * n); const hor = k < n, s0 = hor ? i - k : j - (2 * n - 1 - k); return { hor, a: (hor ? x : y) - s0, b: hor ? y - j : x - i, id: hor ? hash(wrap(s0, cells), wrap(j, cells), 1) : hash(wrap(i, cells), wrap(s0, cells), 2) }; };
    const gap = p => Math.min(p.a, n - p.a, p.b, 1 - p.b);
    await color('floor', img(N, N, 3, (u, v) => { const p = plank(u, v), r = Math.floor(p.id * 1e6), m = src[r % 5 === 0 ? 1 : 0], q = sample(m, hash(r, 3) + p.a * 0.055, hash(r, 4) + p.b * 0.042), t = mix(0.8, 1.16, hash(r, 5)), w = hash(r, 6), g = mix(0.42, 1, smooth(0.0, 0.075, gap(p))); return base.map((b, k) => mix(b, warm[k], w) * q * t * g); }), 70);
    await data('floor_n', img(N, N, 3, (u, v) => { const p = plank(u, v), r = Math.floor(p.id * 1e6), e = 0.09, s = d => 0.22 * (1 - smooth(0, e, d)); let a = (hash(r, 7) - 0.5) * 0.05 - s(p.a) + s(n - p.a), b = (hash(r, 8) - 0.5) * 0.06 - s(p.b) + s(1 - p.b) + (p.b - 0.5) * 0.03; const [nx, ny] = p.hor ? [a, -b] : [b, -a]; return [0.5 + nx / 2, 0.5 + ny / 2, 0.5 + Math.sqrt(1 - nx * nx - ny * ny) / 2]; }), 70);
  },
  // Обои 70-х тон в тон: капли шахматкой
  async wall_upper() {
    const drop = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0-58C26-30 34-8 34 14A34 34 0 0 1-34 14C-34-8-26-30 0-58Z" fill="none" stroke="#fff" stroke-width="7"/><path d="M0-30C13-14 18-2 18 12A18 18 0 0 1-18 12C-18-2-13-14 0-30Z" fill="#aaa"/></g>`; let b = ''; for (let i = -1; i < 5; i++) for (let j = -1; j < 4; j++) b += drop(i * 128 + 64, j * 170.667 + (i & 1 ? 85.33 : 0) + 45);
    const p = blur(await svg(512, 512, b), 0.8), base = hex('#f0dfbd'), ink = hex('#d9ac6a'); await color('wall_upper', img(512, 512, 3, (u, v, x, y) => { const k = at(p, x, y) * 0.55, f = 0.975 + 0.05 * fbm(u, v, 24, 24, 3, 5); return base.map((c, i) => mix(c, ink[i], k) * f); }), 62);
  },
  // Крашеная вагонка: рейка 10 см, тайл 0.4 м
  async wall_panel() {
    const h = img(512, 512, 1, (u, v) => { const t = wrap(u * 4, 1), d = Math.min(t, 1 - t); return smooth(0, 0.035, d) * 0.85 + smooth(0.0, 0.1, d) * 0.15; }), base = hex('#7fae9b');
    await color('wall_panel', img(512, 512, 3, (u, v, x, y) => { const k = mix(0.42, 1, at(h, x, y)) * mix(0.96, 1.04, hash(Math.floor(u * 4), 1)) * (0.93 + 0.14 * fbm(u, v, 24, 2, 4, 3)); return base.map(b => b * k); }), 66);
    await data('wall_panel_n', normal(img(512, 512, 1, (u, v, x, y) => at(h, x, y) + 0.05 * fbm(u, v, 40, 3, 3, 9)), 7), 66);
  },
  async plaster_n() { await data('plaster_n', blur(await load(ph('white_stucco', 'nor_gl'), 512, 512, { raw: true }), 0.7), 60); },
  // Подвесной потолок: плита 0.6 м с мелкой перфорацией
  async ceiling() { const h = img(512, 512, 1, (u, v) => { const d = Math.min(u, 1 - u, v, 1 - v), a = wrap(u * 20, 1) - 0.5, b = wrap(v * 20, 1) - 0.5, hole = d > 0.05 ? 1 - smooth(0.11, 0.2, Math.hypot(a, b)) : 0; return smooth(0.002, 0.014, d) - hole * 0.45; }); await color('ceiling', tone(h, hex('#efe6d2'), (k, u, v) => (0.66 + 0.34 * k) * (0.97 + 0.05 * fbm(u, v, 6))), 62); },
  async fabric() { const p = await load(ph('rough_linen'), 512); await color('fabric', tint(p, [0.55, 0.55, 0.55], { c: 1.1, sat: 0, flat: 60 }), 58); await data('fabric_n', await load(ph('rough_linen', 'nor_gl'), 512, 512, { raw: true }), 58); },
  async leather() { const nm = await load(ph('leather_red_02', 'nor_gl'), 512, 512, { raw: true }); await data('leather_n', nm, 70); },
  // Петельный ковёр
  async carpet() { const N = 384, h = img(N, N, 1, (u, v) => { const c = voronoi(u, v, 34, 3); return (1 - clamp(c.d1 * 1.15)) ** 0.7 * mix(0.75, 1, hash(c.id, 2)); }); await color('carpet', img(N, N, 3, (u, v, x, y) => { const c = voronoi(u, v, 34, 3), k = mix(0.42, 1.1, at(h, x, y)) * mix(0.82, 1.15, hash(c.id, 5)); return hex('#8c3a2c').map(b => b * k); }), 56); await data('carpet_n', normal(blur(h, 0.7), 4), 58); },
  async concrete() { await color('concrete', tint(await load(ph('concrete_wall_008'), 512), hex('#a39c90'), { c: 0.7, sat: 0.15, flat: 110 }), 66); },
  async brick() { const p = await load(ph('red_brick'), 512); await color('brick', tint(p, hex('#a85f43'), { c: 0.75, sat: 0.55, flat: 130 }), 64); await data('brick_n', await load(ph('red_brick', 'nor_gl'), 512, 512, { raw: true }), 58); },
  async soil() { await color('soil', tint(await load(ph('dirt'), 256), hex('#3a261a'), { c: 1.6, sat: 0.2, flat: 40 }), 62); },
  // Вафля: тайл 6 см, клетка 1 см
  async wafer() {
    const N = 512, h = img(N, N, 1, (u, v) => { const a = Math.abs(wrap(u * 6, 1) - 0.5) * 2, b = Math.abs(wrap(v * 6, 1) - 0.5) * 2, r = Math.max(smooth(0.62, 0.86, a), smooth(0.62, 0.86, b)); return r + (1 - r) * 0.28 * Math.max(a, b) + 0.1 * (fbm(u, v, 48, 48, 2, 4) - 0.5); });
    const lo = hex('#c08434'), hi = hex('#efc684'), toast = hex('#a9621f'); await color('wafer', img(N, N, 3, (u, v, x, y) => { const k = clamp(at(h, x, y)), t = smooth(0.5, 0.85, fbm(u, v, 5, 5, 3, 8)) * 0.55, s = 0.92 + 0.16 * noise(u, v, 128, 128, 6); return lo.map((c, i) => mix(mix(c, hi[i], smooth(0.05, 0.95, k)), toast[i], t * (0.35 + 0.65 * k) * 0.7) * s); }), 66);
    await data('wafer_n', normal(blur(h, 1), 9), 66);
  },
  // Глазурь: дуги от заливочной машины, тайл 6 см
  async choco_n() { const h = img(256, 256, 1, (u, v) => { const w = v * 6 + 0.35 * Math.sin(u * Math.PI * 2) + 0.7 * (fbm(u, v, 3, 3, 2, 2) - 0.5), t = wrap(w, 1); return Math.pow(Math.sin(t * Math.PI), 0.8) * (0.7 + 0.3 * noise(u, v, 4, 6, 3)); }); await data('choco_n', normal(blur(h, 1.6), 9), 74); },
  // Тягучий поток: полосы вдоль V, тайл 0.3 м; общий для мокрого шоколада и карамели
  async flow_n() { const h = img(256, 256, 1, (u, v) => { const q = u + 0.07 * Math.sin((v + 0.2) * Math.PI * 2) + 0.05 * (fbm(u, v, 3, 2, 2, 1) - 0.5); return 0.7 * fbm(q, v, 7, 2, 2, 5) + 0.3 * fbm(q, v, 14, 3, 2, 6); }); await data('flow_n', normal(blur(h, 2), 26), 80); },
  // Мятая фольга: грани со случайным наклоном в двух масштабах
  async foil_n() { const N = 384, t = (id, s) => (hash(id, s) - 0.5); let m = img(N, N, 3, (u, v) => { const a = voronoi(u + 0.02 * noise(u, v, 8), v, 7, 4), b = voronoi(u, v, 15, 9); const x = t(a.id, 1) * 0.55 + t(b.id, 3) * 0.3, y = t(a.id, 2) * 0.55 + t(b.id, 4) * 0.3; return [0.5 + x / 2, 0.5 + y / 2, 0.5 + Math.sqrt(1 - x * x - y * y) / 2]; }); await data('foil_n', blur(m, 4), 70); },
  // Матовые разводы металла (карта шероховатости), тайл 0.25 м
  async metal_r() { await data('metal_r', img(256, 256, 1, (u, v) => 0.62 + 0.3 * (fbm(u, v, 2, 96, 3, 4) - 0.5) + 0.4 * (fbm(u, v, 4, 4, 4, 7) - 0.5)), 62); },
  // Плитка 15 см, тайл 0.6 м
  async tile_factory() { const h = img(512, 512, 1, (u, v) => { const a = wrap(u * 4, 1), b = wrap(v * 4, 1), d = Math.min(a, 1 - a, b, 1 - b); return smooth(0.012, 0.05, d); }); const grout = hex('#a79c86'), base = hex('#dfe5dc'); await color('tile_factory', img(512, 512, 3, (u, v, x, y) => { const k = at(h, x, y), i = Math.floor(u * 4), j = Math.floor(v * 4), t = mix(0.93, 1.05, hash(i, j, 3)) * (0.97 + 0.06 * fbm(u, v, 9)); return base.map((c, q) => mix(grout[q], c * t, smooth(0.1, 0.7, k))); }), 64);
    await data('tile_factory_n', img(512, 512, 3, (u, v, x, y) => { const dx = (at(h, x + 1, y) - at(h, x - 1, y)) * 2.2, dy = (at(h, x, y - 1) - at(h, x, y + 1)) * 2.2, i = Math.floor(u * 4), j = Math.floor(v * 4), nx = -dx + (hash(i, j, 4) - 0.5) * 0.04, ny = -dy + (hash(i, j, 5) - 0.5) * 0.04, l = Math.hypot(nx, ny, 1); return [0.5 + nx / l / 2, 0.5 + ny / l / 2, 0.5 + 0.5 / l]; }), 64); },
  async paper() { await color('paper', img(256, 256, 3, (u, v) => { const k = 0.955 + 0.06 * fbm(u, v, 20, 28, 3, 2) + 0.03 * (noise(u, v, 128, 128, 3) - 0.5); return hex('#f6efdf').map(c => c * k); }), 60); },
  // Картон: крафт-волокна и едва заметный гофр 7 мм, тайл 0.21 м
  async cardboard() { await color('cardboard', img(512, 512, 3, (u, v) => { const f = fbm(u, v, 14, 110, 3, 2), s = noise(u, v, 200, 256, 7) > 0.9 ? 0.86 : 1, g = 1 + 0.035 * Math.sin(u * Math.PI * 60); return hex('#b98d5a').map(c => c * (0.84 + 0.32 * f) * s * g); }), 58); },
};
for (const [n, f] of Object.entries(RECIPES)) if (!ONLY || ONLY.includes(n)) await f();
writeFileSync(MAN, JSON.stringify(means, null, 1) + '\n');
