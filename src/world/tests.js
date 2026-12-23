// Тестовый поднос: мини-представления вакансий. Каждый запуск строит сцену заново, clear() освобождает память.
import { box, canvasMat, card, dispose, dynamic, group } from '../core/kit.js';
import { mat } from './mats.js';
import { bake } from './desk-bake.js';
import { createFx, dyn } from './desk-util.js';
import { melter, sifter, taster } from './tests-food.js';
import { painter, straight } from './tests-craft.js';
import { robot } from './tests-robot.js';

const SHOWS = { melter, taster, painter, sifter, straight, robot }, DELA = '"Dela Gothic One", sans-serif', GOLOS = '"Golos Text", sans-serif';
const TITLES = { melter: 'ПЛАВНОСТЬ', taster: 'ВКУС', painter: 'АККУРАТНОСТЬ', sifter: 'СЫПУЧЕСТЬ', straight: 'ОТКЛОНЕНИЕ', robot: 'ТОЧНОСТЬ' };
export const TRAY = [0.14, 0.76, -0.735];

export function createTests(ctx) {
  const root = group({ pos: TRAY, name: 'tests' }), tray = group({ parent: root }), W = 0.45, D = 0.205; root.visible = false;
  box(W, 0.008, D, mat('enamel_mint'), { r: 0.004, pos: [0, 0.004, 0], parent: tray }); for (const s of [-1, 1]) { box(W, 0.014, 0.006, mat('enamel_mint'), { r: 0.003, pos: [0, 0.009, s * D / 2], parent: tray }); box(0.006, 0.014, D, mat('enamel_mint'), { r: 0.003, pos: [s * W / 2, 0.009, 0], parent: tray }); } bake(tray);
  const fx = createFx(ctx, root, { puffs: 70, bits: 90, floor: 0.009 }), rng = ctx.rng.fork();
  let show = null, run = 0; const tick = (dt, t) => { fx.update(dt); show?.update?.(dt, t); };
  function clear() {
    run++; root.visible = false; ctx.stage.updaters.delete(tick); fx.clear(); if (!show) return;
    for (const m of show.own) { m.map?.dispose(); m.dispose(); } show.g.traverse(o => o.isInstancedMesh && o.dispose()); dispose(show.g); show = null;
  }
  return {
    group: root, clear,
    async run(id, score) {
      clear(); const my = run, g = group({ pos: [0, 0.008, 0], parent: root }), own = [], s = Math.min(1, Math.max(0, +score || 0));
      /** Материал, который принадлежит только этому показу */
      const keep = m => (own.push(m), m); let shown = '', color = '#35190e';
      const boardMat = keep(canvasMat(256, 128, (c, w, h) => { c.fillStyle = '#f6ead0'; c.fillRect(0, 0, w, h); c.strokeStyle = color; c.lineWidth = 7; c.strokeRect(6, 6, w - 12, h - 12); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#35190e'; c.font = `600 21px ${GOLOS}`; c.fillText(TITLES[id] ?? id, w / 2, 30); c.fillStyle = color; let q = 54; do c.font = `${q}px ${DELA}`; while (c.measureText(shown).width > w - 30 && --q > 18); c.fillText(shown, w / 2, 80); }));
      const kit = {
        g, ctx, fx, rng, score: s, keep, wait: ctx.wait, tween: ctx.tween, to: ctx.to, ease: ctx.ease,
        play: (n, o) => { if (my === run) ctx.audio.play(n, o); }, alive: () => my === run,
        /** Табличка результата; tone: 0 красный, 1 жёлтый, 2 зелёный */
        show(text, tone) { const c = tone == null ? '#35190e' : ['#b8281e', '#b9771c', '#2f7a4c'][tone]; if (text === shown && c === color) return; shown = text; color = c; boardMat.map.redraw(); },
        sign(x, z, ry = 0) { const p = group({ pos: [x, 0, z], rot: [0, ry, 0], parent: g }); box(0.004, 0.05, 0.004, mat('brass'), { r: 0.001, pos: [0, 0.025, -0.004], parent: p }); const f = group({ pos: [0, 0.068, 0], rot: [-0.2, 0, 0], parent: p }); box(0.093, 0.049, 0.004, mat('wood_dark'), { r: 0.0015, parent: f }); card(0.088, 0.044, boardMat, { pos: [0, 0, 0.0023], parent: f }); },
        dyn,
      };
      const make = SHOWS[id]; if (!make) return { caption: 'Тест для этой вакансии ещё сохнет.' };
      const scene = make(kit); show = { g, own, update: scene.update }; bake(g, ['wafer', 'wood_light']); dynamic(g); root.visible = true; ctx.stage.updaters.add(tick);
      ctx.audio.play('pop'); await ctx.tween(0.35, k => { root.scale.set(1, 0.01 + 0.99 * k, 1); }, ctx.ease.back); root.scale.set(1, 1, 1);
      const caption = await scene.run(); return { caption };
    },
  };
}
