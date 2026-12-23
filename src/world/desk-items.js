// Сборка стола. Предметы строятся в координатах «столешница y=0», x и z — мировые.
import { dynamic, group } from '../core/kit.js';
import { Object3D } from 'three';
import { bake } from './desk-bake.js';
import { createFx, itemMaker } from './desk-util.js';
import { buildBell, buildCalendar, buildDossiers, buildLamp, buildLaptop, buildNameplate, buildPens, buildPhone, buildStamps } from './desk-office.js';
import { buildCactus, buildCradle, buildMug, buildPhoto, buildProtractor, buildSamples } from './desk-toys.js';

export const DESK_Y = 0.76;
export function createDesk(ctx) {
  const root = group({ pos: [0, DESK_Y, 0], name: 'desk' }), items = [], fx = createFx(ctx, root, { puffs: 40, bits: 40 });
  const kit = { root, add: itemMaker(items, root), rng: ctx.rng.fork(), fx };
  const lap = buildLaptop(kit), phone = buildPhone(kit), stamps = buildStamps(kit), plate = buildNameplate(kit);
  buildLamp(kit); buildDossiers(kit); buildCalendar(kit); buildBell(kit); buildPens(kit); buildCactus(kit); buildPhoto(kit); buildProtractor(kit);
  const live = [lap, phone, buildMug(kit), buildSamples(kit), buildCradle(kit), fx];
  const resumeAnchor = dynamic(new Object3D()); resumeAnchor.position.set(0.13, 0.002, -0.33); root.add(resumeAnchor);
  bake(root, ['wood_dark', 'foil_gold', 'wrapper_red']);
  return { group: root, items, laptop: lap.laptop, stamps, resumeAnchor, setNameplate: plate.setNameplate, ringPhone: () => phone.ringPhone(ctx), update(dt, t) { for (const m of live) m.update(dt, t, ctx); } };
}
