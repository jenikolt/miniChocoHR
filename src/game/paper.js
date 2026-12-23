// Лист резюме на столе и фотопортрет кандидата.
import * as THREE from 'three';
import { canvasTex, dynamic, group, mesh, wrapText } from '../core/kit.js';
import { ease, tween } from '../core/tween.js';

/** Снимок лица 3×4 в canvas (для резюме и доски почёта). Человек временно переносится в отдельную сцену. */
export function portrait(stage, person, w = 240, h = 300, bg = '#a9c6b8') {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg); scene.environment = stage.scene.environment; scene.environmentIntensity = 0.45;
  const key = new THREE.DirectionalLight('#fff1dc', 2.6); key.position.set(0.8, 2.6, 2.2); scene.add(key, new THREE.HemisphereLight('#fff4e4', '#8a6a55', 1.1));
  const parent = person.group.parent, p0 = person.group.position.clone(), r0 = person.group.rotation.clone(); person.group.position.set(0, 0, 0); person.group.rotation.set(0, 0, 0); scene.add(person.group); person.update(0.016, 0); scene.updateMatrixWorld(true);
  const a = person.headAnchor.getWorldPosition(new THREE.Vector3()), cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 10); cam.position.set(0.12, a.y - 0.24, 1.35); cam.lookAt(0, a.y - 0.29, 0);
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.UnsignedByteType }); rt.texture.colorSpace = THREE.SRGBColorSpace; const R = stage.renderer; R.setRenderTarget(rt); R.render(scene, cam);
  const px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(null); rt.dispose(); key.dispose();
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(img, 0, 0);
  scene.remove(person.group); person.group.position.copy(p0); person.group.rotation.copy(r0); parent?.add(person.group); return c;
}
export function drawStamp(g, x, y, ok, scale = 1, rot = ok ? -0.16 : 0.12) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); g.globalAlpha = 0.86; g.strokeStyle = g.fillStyle = ok ? '#22704f' : '#b3221b'; g.lineWidth = 9; g.beginPath(); g.roundRect(-150, -52, 300, 104, 16); g.stroke(); g.lineWidth = 3; g.beginPath(); g.roundRect(-138, -40, 276, 80, 9); g.stroke();
  g.font = '50px "Dela Gothic One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ok ? 'ПРИНЯТ' : 'НЕ НАШ', 0, 4); g.restore();
}
export function createPaper(ctx) {
  const root = dynamic(group({ name: 'paper', parent: ctx.scene })); root.visible = false; let data = null, photo = null, mark = null;
  const draw = (g, w, h) => {
    g.fillStyle = '#f9f3e4'; g.fillRect(0, 0, w, h); if (!data) return; const r = data.resume; g.fillStyle = '#35190e'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = '30px "Dela Gothic One"'; wrapText(g, data.name, 34, 62, 290, 34, 3); if (photo) g.drawImage(photo, w - 164, 30, 130, 162); g.font = '600 17px "Golos Text"'; g.fillStyle = '#a4552a'; wrapText(g, r.title, 34, 168, 290, 20, 2);
    let y = 232; for (const s of r.sections) { if (y > h - 90) break; g.fillStyle = '#35190e'; g.font = '600 17px "Golos Text"'; g.fillText(s.h, 34, y); y += 22; g.fillStyle = '#5c4437'; g.font = '15px "Golos Text"'; for (const it of s.items) { if (y > h - 50) break; y = wrapText(g, '· ' + it, 34, y, w - 68, 18, 2); } y += 10; }
    if (mark != null) drawStamp(g, w * 0.6, h * 0.62, mark, 1.15);
  };
  const tex = canvasTex(512, 724, draw), geo = new THREE.PlaneGeometry(0.21, 0.297, 4, 8); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.0012 + 0.006 * Math.max(0, -p.getZ(i) / 0.15) ** 3 + 0.004 * Math.max(0, p.getX(i) / 0.1) ** 3); geo.computeVertexNormals();
  const sheet = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }), { parent: root });
  return {
    root, sheet, home: new THREE.Vector3(0.13, 0.762, -0.33),
    set(c, ph) { data = c; photo = ph; mark = null; tex.redraw(); }, stamp(ok) { mark = ok; tex.redraw(); },
    async deliver(from, dur = 0.6) { const a = from.clone(), b = this.home; root.visible = true; ctx.audio.play('paperSlide'); await tween(dur, k => { root.position.lerpVectors(a, b, k); root.position.y += Math.sin(Math.PI * k) * 0.07; root.rotation.set((1 - k) * 0.5, (1 - k) * 0.7 - 0.06, 0); }, ease.out); },
    async takeAway() { if (!root.visible) return; ctx.audio.play('paper'); const a = root.position.clone(); await tween(0.45, k => { root.position.set(a.x + k * 0.9, a.y + 0.12 * k, a.z - 0.1 * k); root.rotation.y = -0.06 - k * 0.8; }, ease.in); root.visible = false; },
  };
}
