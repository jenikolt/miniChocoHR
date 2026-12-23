// Помещение целиком. --arg=norm|party|alarm[,время 0..1][,lamp][,open][,face][,decor]
import { createLights } from '../../src/world/lights.js'; import { createRoom } from '../../src/world/room.js'; import { createFactory } from '../../src/world/factory.js';
import { createDecor } from '../../src/world/decor-room.js'; import { sphere, cyl } from '../../src/core/kit.js'; import { mat } from '../../src/world/mats.js'; import { VIEWS } from '../../src/core/stage.js'; import { preview } from './_base.js';
const arg = (new URLSearchParams(location.search).get('arg') || '').split(','), view = arg.find(a => VIEWS[a]) || 'main';
preview(ctx => {
  const parts = [createLights(ctx), createRoom(ctx), createFactory(ctx)], [L, R, F] = parts; for (const p of parts) { ctx.scene.add(p.group); ctx.stage.updaters.add(p.update); }
  if (arg.includes('decor')) { const D = createDecor(ctx); ctx.scene.add(D.group); if (D.update) ctx.stage.updaters.add(D.update); }
  Object.assign(ctx, { L, R, F }); const k = arg.map(Number).find(n => n >= 0 && n <= 1); if (k != null) { L.setDayTime(k); R.setDayTime(k); }
  for (const m of ['party', 'alarm']) if (arg.includes(m)) F.setMood(m); if (arg.includes('lamp')) L.lampOn(true); if (arg.includes('open')) R.door.open(0.1);
  if (arg.includes('face')) { sphere(0.12, mat('wafer'), { pos: [0, 1.25, -1.55], parent: ctx.scene }); cyl(0.17, 0.2, 0.55, mat('fabric_mint'), { pos: [0, 0.78, -1.55], parent: ctx.scene }); }
}, { lights: false, view });
