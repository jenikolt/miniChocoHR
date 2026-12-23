// Тело игрока над пустой столешницей; --arg=f|m
import { box } from '../../src/core/kit.js'; import { mat } from '../../src/world/mats.js'; import { createPlayer } from '../../src/game/player.js'; import { preview } from './_base.js';
preview(ctx => { box(1.9, 0.04, 0.85, mat('wood_desk'), { pos: [0, 0.74, -0.475], parent: ctx.scene }); box(5.6, 0.02, 6, mat('floor'), { pos: [0, -0.01, -1.4], parent: ctx.scene }); const p = createPlayer(ctx, ctx.arg || 'f'); ctx.scene.add(p.root); ctx.stage.updaters.add(p.update); window.P = p; });
