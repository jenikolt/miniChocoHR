// Стол целиком. DESK доступен из --eval: DESK.items.find(i=>i.id==='mug').use(CTX)
import { box } from '../../src/core/kit.js'; import { mat } from '../../src/world/mats.js'; import { createDesk } from '../../src/world/desk-items.js'; import { preview } from './_base.js';
preview(ctx => {
  box(1.9, 0.04, 0.85, mat('wood_desk'), { r: 0.012, pos: [0, 0.74, -0.475], parent: ctx.scene }); if (ctx.arg !== 'bare') { box(6, 3, 0.05, mat('wall_upper'), { r: 0, pos: [0, 1.5, -4.2], parent: ctx.scene }); box(6, 0.05, 6, mat('floor'), { r: 0, pos: [0, 0, -1.5], parent: ctx.scene }); }
  const d = createDesk(ctx); ctx.scene.add(d.group); ctx.stage.updaters.add(d.update); d.setNameplate('Правдина А. П.'); window.DESK = d; window.USE = id => d.items.find(i => i.id === id).use(ctx);
}, { view: 'main' });
