// Щелчки по предметам и осмотр протяжкой (мышь, палец, перо).
import * as THREE from 'three';
export function createPicking(ctx, canvas, { onUse, tip }) {
  const items = new Map(), ray = new THREE.Raycaster(), v = new THREE.Vector2(), roots = []; let enabled = false, down = null, hover = null, lastHover = 0;
  const hit = (x, y) => {
    v.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v, ctx.stage.camera); let best = null;
    for (const h of ray.intersectObjects(roots, true)) { let o = h.object, shown = true; for (let q = o; q; q = q.parent) if (!q.visible) shown = false; if (!shown) continue; while (o && !items.has(o)) o = o.parent; if (o && (!best || h.distance < best.distance)) best = { item: items.get(o), point: h.point, distance: h.distance }; }
    return best;
  };
  const setHover = (h, e) => { hover = h?.item ?? null; canvas.style.cursor = hover ? 'pointer' : 'grab'; tip(hover ? { text: hover.label, x: e.clientX, y: e.clientY } : null); };
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: false }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (down) { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true; if (down.moved && enabled) { ctx.stage.drag(-(e.clientX - down.px), -(e.clientY - down.py)); setHover(null); } down.px = e.clientX; down.py = e.clientY; }
    else if (enabled && e.pointerType === 'mouse' && e.timeStamp - lastHover > 60) { lastHover = e.timeStamp; setHover(hit(e.clientX, e.clientY), e); }
  });
  const up = e => { const d = down; down = null; if (!d || d.moved || !enabled || e.type === 'pointercancel') return; const h = hit(e.clientX, e.clientY); if (h) { if (e.pointerType !== 'mouse') { tip({ text: h.item.label, x: e.clientX, y: e.clientY - 30 }); ctx.wait(1.1).then(() => tip(null)); } onUse(h.item, h.point); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => tip(null));
  return { add(list) { for (const i of list ?? []) { items.set(i.object, i); roots.push(i.object); } }, enable(b) { enabled = b; if (!b) tip(null); }, get count() { return items.size; } };
}
