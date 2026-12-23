// Экран ноутбука в сцене: рабочий стол с письмами, входящий звонок или картинка видеосвязи.
import * as THREE from 'three';
import { canvasTex } from '../core/kit.js';
export function createScreen(ctx, meshScreen) {
  let mode = 'mail', mails = [], caller = '', pulse = 0, acc = 0;
  const tex = canvasTex(832, 512, (g, w, h) => {
    g.fillStyle = mode === 'ring' ? '#1f3b34' : '#f0dfbd'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.textAlign = 'left';
    if (mode === 'ring') {
      g.textAlign = 'center'; for (let i = 0; i < 3; i++) { const k = (pulse * 0.6 + i / 3) % 1; g.strokeStyle = `rgba(224,177,105,${1 - k})`; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, 190, 60 + k * 100, 0, 7); g.stroke(); }
      g.fillStyle = '#d9902f'; g.beginPath(); g.arc(w / 2, 190, 62, 0, 7); g.fill(); g.fillStyle = '#35190e'; g.font = '58px "Dela Gothic One"'; g.fillText(caller[0] ?? '?', w / 2, 194); g.fillStyle = '#fff3da'; g.font = '38px "Dela Gothic One"'; g.fillText(caller, w / 2, 366, w - 60); g.font = '27px "Golos Text"'; g.fillText('просится на собеседование', w / 2, 416); return;
    }
    g.fillStyle = '#c5281f'; g.fillRect(0, 0, w, 76); g.fillStyle = '#fff3da'; g.font = '36px "Dela Gothic One"'; g.fillText('ТВИПС.Почта', 28, 40); g.font = '600 25px "Golos Text"'; g.textAlign = 'right'; const un = mails.filter(m => !m.read).length; g.fillText(un ? `новых: ${un}` : 'всё прочитано', w - 28, 40); g.textAlign = 'left';
    mails.slice(0, 5).forEach((m, i) => { const y = 76 + i * 87; g.fillStyle = m.read ? (i % 2 ? '#ead6ae' : '#f0dfbd') : '#fff8e6'; g.fillRect(0, y, w, 85); g.fillStyle = m.read ? '#cbb081' : '#c5281f'; g.fillRect(0, y, 11, 85); g.fillStyle = '#35190e'; g.font = `${m.read ? 400 : 600} 26px "Golos Text"`; g.fillText(clip(g, m.from, w - 60), 32, y + 28); g.fillStyle = '#7a5a45'; g.font = '23px "Golos Text"'; g.fillText(clip(g, m.subject, w - 60), 32, y + 61); });
  });
  const clip = (g, s, max) => { if (g.measureText(s).width <= max) return s; while (s && g.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; };
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); meshScreen.material = mat; meshScreen.castShadow = false;
  const setMap = t => { mat.map = t; mat.toneMapped = t !== tex; /* видео приходит в линейном цвете, холст уже готовый */ mat.needsUpdate = true; };
  return {
    mail(list) { mails = list; if (mode === 'call') return; mode = 'mail'; setMap(tex); tex.redraw(); },
    ring(name) { mode = 'ring'; caller = name; setMap(tex); tex.redraw(); }, call(t) { mode = 'call'; setMap(t); }, idle() { mode = 'mail'; setMap(tex); tex.redraw(); },
    update(dt) { if (mode !== 'ring') return; pulse += dt; if ((acc += dt) > 0.08) { acc = 0; tex.redraw(); } }, get mode() { return mode; },
  };
}
