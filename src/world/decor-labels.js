// Мелкая графика: оборот плакатов, циферблат, ярлыки (статичный атлас) и доска почёта со счётчиком (перерисовываются).
import { F, INK, disc, fillRR, fit, inRect, line, poly, rr, stick } from './decor-posters.js';
import { drawFactoryLogo } from './textures/labels.js';
const { red, dark, cream, caramel, mint, deep, wafer, pine } = INK;
const DRAWERS = ['ПРАВЫЕ А–К', 'СЛИШКОМ ЛЕВЫЕ', 'ПРАВЫЕ Л–Я', 'СПОРНЫЕ', 'ОЧЕНЬ ПРАВЫЕ', 'НАДКУСЫ', 'КРОШКИ (ОПИСЬ)', 'ЖАЛОБЫ ВАФЕЛЬ', 'ОТПУСКА', 'ПРИКАЗЫ', 'ОТКАЗЫ', 'ОБЕД'];
const SPINES = [['ПРИКАЗЫ', red], ['ВАФЛИ', caramel], ['КРИВИЗНА', pine], ['ЖАЛОБЫ', dark], ['СЛАДКОЕ', deep], ['ГОСТ 1973', mint], ['КРОШКИ', wafer], ['НЕ ЧИТАТЬ', red], ['ПРОЧЕЕ', '#7a4527'], ['ОБЁРТКИ', pine]];
export const LABEL = {
  secret1: [0, 0, 440, 620], secret2: [448, 0, 284, 406], clock: [740, 0, 256, 256], plaque: [740, 264, 256, 104], cocoa: [448, 414, 200, 150], radio: [656, 414, 250, 150], cream: [914, 414, 104, 150], luck: [740, 374, 256, 34],
  drawer: i => [(i % 4) * 256, 628 + (i >> 2) * 64, 250, 58], spine: i => [i * 62, 824, 58, 180], swatch: i => [640 + (i % 12) * 30, 830 + (i / 12 | 0) * 30, 26, 26],
};
export const SWATCH = ['#1e1512', '#e9d9b8', red, caramel, pine, '#c99a45', '#8a5a34', '#f6efdf', dark, mint, deep, '#b9b2a4'];

function secretPlan(g, w, h) {
  g.fillStyle = '#e2c793'; g.fillRect(0, 0, w, h); const ink = '#3b4a7a', o = { font: F.hand, weight: '600' };
  g.strokeStyle = 'rgba(80,90,130,.18)'; g.lineWidth = 1.5; for (let i = 0; i < 22; i++) { g.strokeRect(-4, i * 30, w + 8, 30); }
  fit(g, 'ПЛАН ПОХИЩЕНИЯ', 220, 66, 400, 64, red, o); fit(g, 'одной палочки', 220, 114, 300, 52, ink, o);
  g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(36, 150, 130, 100); g.strokeRect(262, 196, 140, 110); g.strokeRect(50, 360, 150, 110);
  fit(g, 'цех', 100, 214, 100, 54, ink, o); fit(g, 'кабинет', 332, 264, 120, 46, ink, o); fit(g, 'столовая', 125, 428, 136, 46, ink, o);
  g.setLineDash([16, 14]); line(g, [[166, 196], [214, 180], [262, 240]], 6, red); line(g, [[320, 306], [300, 380], [200, 414]], 6, red); g.setLineDash([]);
  poly(g, [[212, 420], [200, 400], [184, 424]], red); stick(g, 344, 420, 34, 120, 0.35); line(g, [[300, 350], [390, 490]], 8, red); line(g, [[390, 350], [300, 490]], 8, red);
  fit(g, 'Отменяется: съели раньше.', 220, 556, 410, 50, ink, o); fit(g, 'Вахтёр в доле', 300, 602, 240, 42, red, o);
}
function secretLeft(g, w, h) {
  g.fillStyle = '#f6efdf'; g.fillRect(0, 0, w, h); const o = { font: F.hand, weight: '600' };
  for (let i = 0; i < 40; i++) line(g, [[i * 14 - 260, 300], [i * 14, 0]], 3, 'rgba(127,174,155,.35)');
  disc(g, 232, 54, 28, '#f2b04a'); for (let i = 0; i < 8; i++) line(g, [[232 + 36 * Math.cos(i * 0.785), 54 + 36 * Math.sin(i * 0.785)], [232 + 50 * Math.cos(i * 0.785), 54 + 50 * Math.sin(i * 0.785)]], 5, '#f2b04a');
  stick(g, 136, 172, 74, 200, -0.22); for (const x of [110, 146]) { disc(g, x, 126 + (x - 110) * -0.2, 13, '#fff'); disc(g, x + 2, 128 + (x - 110) * -0.2, 6, dark); }
  g.beginPath(); g.arc(134, 148, 20, 0.2, 2.7); g.lineWidth = 6; g.strokeStyle = '#ffd9c0'; g.stroke(); line(g, [[92, 180], [48, 146]], 7, dark); line(g, [[186, 170], [226, 136]], 7, dark);
  for (const [x, y, s] of [[44, 74, 1], [246, 216, 1.2], [36, 240, 0.8]]) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, 20); g.bezierCurveTo(-34, -4, -16, -28, 0, -10); g.bezierCurveTo(16, -28, 34, -4, 0, 20); g.fillStyle = red; g.fill(); g.restore(); }
  fit(g, 'Левая тоже', 142, 326, 260, 60, dark, o); fit(g, 'хорошая! тсс…', 142, 380, 264, 60, red, o);
}
function clockFace(g, w) {
  const c = w / 2; g.fillStyle = dark; g.fillRect(0, 0, w, w); disc(g, c, c, 122, '#c99a45'); disc(g, c, c, 112, '#fff3d6');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.save(); g.translate(c, c); g.rotate(a); if (i % 3) { g.fillStyle = dark; g.fillRect(-4, -106, 8, 20); } else stick(g, 0, -88, 18, 38, 0); g.restore(); }
  fit(g, 'ТВИПС', c, 172, 100, 24, red);
}
export function drawLabels(g) {
  g.fillStyle = cream; g.fillRect(0, 0, 1024, 1024);
  inRect(g, LABEL.secret1, secretPlan); inRect(g, LABEL.secret2, secretLeft); inRect(g, LABEL.clock, clockFace);
  inRect(g, LABEL.plaque, (c, w, h) => { c.fillStyle = '#d6a84e'; c.fillRect(0, 0, w, h); c.strokeStyle = dark; c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14); fit(c, 'ЭТАЛОН', w / 2, 52, 220, 48, dark); fit(c, 'НЕ ЕСТЬ!', w / 2, 90, 200, 36, red); });
  inRect(g, LABEL.cocoa, (c, w, h) => { c.fillStyle = red; c.fillRect(0, 0, w, h); fit(c, 'КАКАО', w / 2, 62, 176, 56, cream); fit(c, 'питьевое', w / 2, 96, 150, 30, '#f2b04a', { font: F.doc, weight: '600' }); fit(c, 'пенку не делить', w / 2, 132, 176, 26, cream, { font: F.doc, weight: '600' }); });
  inRect(g, LABEL.radio, (c, w, h) => { c.fillStyle = '#5a3520'; c.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 13) { c.fillStyle = '#c9a26a'; c.fillRect(8, y, 158, 7); } fillRR(c, 176, 10, 64, 62, 6, '#ffe2a0'); fit(c, '1-я', 208, 36, 54, 24, dark); fit(c, 'правая', 208, 60, 58, 20, red, { font: F.doc, weight: '600' }); disc(c, 208, 110, 27, dark); disc(c, 208, 110, 20, '#c99a45'); line(c, [[208, 110], [220, 97]], 5, dark); });
  inRect(g, LABEL.cream, (c, w, h) => { c.fillStyle = '#fff3d6'; c.fillRect(0, 0, w, h); fit(c, 'СЛИВКИ', w / 2, 44, 94, 40, red); fit(c, 'тушить', w / 2, 82, 90, 28, dark, { font: F.doc, weight: '600' }); fit(c, 'кофе', w / 2, 112, 90, 32, dark, { font: F.doc, weight: '600' }); });
  inRect(g, LABEL.luck, (c, w, h) => { c.fillStyle = pine; c.fillRect(0, 0, w, h); fit(c, 'ГОЛОВУ БЕРЕГИ, ВАФЛЮ — ВДВОЙНЕ', w / 2, 24, 244, 22, cream); });
  DRAWERS.forEach((t, i) => inRect(g, LABEL.drawer(i), (c, w, h) => { const hot = i === 1; c.fillStyle = hot ? red : '#fff3d6'; c.fillRect(0, 0, w, h); c.strokeStyle = hot ? cream : '#a5733c'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8); fit(c, t, w / 2, 41, w - 26, 32, hot ? '#fff3d6' : dark); }));
  SPINES.forEach(([t, col], i) => inRect(g, LABEL.spine(i), (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); fillRR(c, 9, 14, 40, 118, 5, '#fff3d6'); c.save(); c.translate(39, 73); c.rotate(-Math.PI / 2); fit(c, t, 0, 0, 108, 27, dark); c.restore(); disc(c, 29, 156, 11, '#c99a45'); disc(c, 29, 156, 7, dark); }));
  SWATCH.forEach((col, i) => { const [x, y, w, h] = LABEL.swatch(i); g.fillStyle = col; g.fillRect(x - 2, y - 2, w + 4, h + 4); });
}

/* ---- Доска почёта: холст 1024², сверху доска 1024×700, снизу счётчик 512×320 ---- */
export const BOARD = [0, 0, 1024, 700], COUNTER = [0, 704, 512, 320];
export const boardState = () => ({ wink: false, days: 0, hires: [] });
function portraitFrame(g, x, y, w, h, title, sub) {
  g.fillStyle = 'rgba(30,8,4,.35)'; g.fillRect(x + 7, y + 9, w, h); g.fillStyle = '#d6a84e'; g.fillRect(x, y, w, h); g.fillStyle = '#fff3d6'; g.fillRect(x + 7, y + 7, w - 14, h - 14);
  fit(g, title, x + w / 2, y + h - 38, w - 24, 28, dark); if (sub) fit(g, sub, x + w / 2, y + h - 15, w - 24, 20, '#7a3a22', { font: F.doc, weight: '600' });
}
/** Работник: крупный силуэт с одной приметой. */
function worker(g, x, y, w, h, { sex = 'm', bg = mint, suit = pine, skin = '#e7b98a', hair = dark, extra }) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = bg; g.fillRect(x, y, w, h); const cx = x + w / 2, s = h / 200; g.translate(cx, y + h); g.scale(s, s);
  if (sex === 'f') { fillRR(g, -56, -172, 112, 126, 52, hair); } fillRR(g, -84, -58, 168, 90, 44, suit); poly(g, [[-24, -62], [24, -62], [0, -24]], cream); fillRR(g, -17, -84, 34, 36, 12, '#cf9c6c');
  fillRR(g, -43, -156, 86, 94, 40, skin); if (sex === 'f') { g.beginPath(); g.ellipse(0, -140, 47, 28, 0, Math.PI, 0); g.fillStyle = hair; g.fill(); } else { g.beginPath(); g.ellipse(0, -132, 47, 34, 0, Math.PI, 0); g.fillStyle = hair; g.fill(); }
  disc(g, -17, -112, 6, dark); disc(g, 17, -112, 6, dark); g.beginPath(); g.arc(0, -96, 17, 0.25, 2.9); g.lineWidth = 5; g.strokeStyle = '#8a3a24'; g.stroke();
  if (extra === 'cap') { fillRR(g, -50, -172, 100, 40, 20, red); fillRR(g, -10, -140, 70, 13, 6, deep); } if (extra === 'moustache') line(g, [[-26, -90], [0, -99], [26, -90]], 12, hair); if (extra === 'net') { g.beginPath(); g.ellipse(0, -132, 54, 44, 0, Math.PI, 0); g.fillStyle = '#fffbee'; g.fill(); line(g, [[-52, -132], [52, -132]], 9, caramel); }
  g.restore();
}
export function drawBoard(g, st) {
  inRect(g, BOARD, () => {
    g.fillStyle = '#9d2219'; g.fillRect(0, 0, 1024, 700); for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(255,170,130,.05)' : 'rgba(40,0,0,.07)'; g.fillRect(i * 15, 0, 8, 700); }
    fillRR(g, 176, 16, 672, 84, 16, '#d6a84e'); fit(g, 'ДОСКА ПОЧЁТА', 512, 82, 620, 72, dark); drawFactoryLogo(g, 104, 58, 100); drawFactoryLogo(g, 920, 58, 100);
    // Палочка месяца
    const X = 30, Y = 122; portraitFrame(g, X, Y, 340, 556, 'ПАЛОЧКА МЕСЯЦА', 'кривизна 0,00. Замужем'); g.save(); g.beginPath(); g.rect(X + 20, Y + 20, 300, 462); g.clip(); g.fillStyle = '#f2b04a'; g.fillRect(X, Y, 340, 490);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; poly(g, [[200, 360], [200 + 500 * Math.cos(a), 360 + 500 * Math.sin(a)], [200 + 500 * Math.cos(a + 0.22), 360 + 500 * Math.sin(a + 0.22)]], '#ffd27a'); }
    stick(g, 200, 392, 128, 370, 0); disc(g, 172, 316, 21, '#fff8e6', 25); disc(g, 176, 320, 10, dark);
    if (st.wink) line(g, [[210, 322], [230, 314], [250, 322]], 9, '#fff8e6'); else { disc(g, 230, 316, 21, '#fff8e6', 25); disc(g, 234, 320, 10, dark); }
    g.beginPath(); g.arc(200, 356, 32, 0.25, 2.9); g.lineWidth = 9; g.strokeStyle = '#ffd9c0'; g.stroke(); disc(g, 152, 356, 13, '#b04a2c', 9); disc(g, 250, 356, 13, '#b04a2c', 9);
    poly(g, [[130, 452], [100, 600], [152, 600], [280, 440], [268, 428]], red); disc(g, 200, 512, 32, '#d6a84e'); fit(g, '№1', 200, 524, 50, 32, dark); g.restore();
    // Работники: два ветерана и четыре места для новичков
    const cell = i => [392 + (i % 3) * 206, 122 + (i / 3 | 0) * 282, 194, 274]; let r = cell(0);
    portraitFrame(g, ...r, 'КАРАМЕЛЬНАЯ', '30 лет без крошек'); worker(g, r[0] + 14, r[1] + 14, 166, 196, { sex: 'f', hair: '#a8481f', bg: mint, suit: red, extra: 'net' });
    r = cell(1); portraitFrame(g, ...r, 'ВАФЛИН', 'слышит хруст'); worker(g, r[0] + 14, r[1] + 14, 166, 196, { hair: '#6b6258', bg: wafer, suit: pine, extra: 'moustache' });
    const last = st.hires.slice(-4);
    for (let i = 0; i < 4; i++) {
      const p = last[i]; r = cell(i + 2); portraitFrame(g, ...r, p ? p.short : i === last.length ? 'ЗДЕСЬ БУДЕТЕ' : 'СВОБОДНО', p ? p.job : i === last.length ? 'ВЫ (но это не точно)' : 'вакансия висит');
      if (p?.photo?.width) { const c = p.photo, k = Math.max(166 / c.width, 196 / c.height), sw = 166 / k, sh = 196 / k; g.drawImage(c, (c.width - sw) / 2, (c.height - sh) / 3, sw, sh, r[0] + 14, r[1] + 14, 166, 196); }
      else if (p) worker(g, r[0] + 14, r[1] + 14, 166, 196, { sex: p.sex, hair: p.hair, bg: ['#f2b04a', mint, wafer, '#d98a6a'][i], suit: [pine, red, dark, deep][i], extra: p.sex === 'f' ? '' : 'cap' });
      else { g.save(); g.beginPath(); g.rect(r[0] + 14, r[1] + 14, 166, 196); g.clip(); g.fillStyle = '#cdb68d'; g.fillRect(r[0] + 14, r[1] + 14, 166, 196); disc(g, r[0] + 97, r[1] + 92, 38, '#b2976a'); fillRR(g, r[0] + 32, r[1] + 144, 130, 100, 46, '#b2976a'); g.fillStyle = '#cdb68d'; fit(g, '?', r[0] + 97, r[1] + 116, 60, 70, '#fff3d6'); g.restore(); }
    }
  });
  inRect(g, COUNTER, (c, w, h) => {
    c.fillStyle = pine; c.fillRect(0, 0, w, h); rr(c, 10, 10, w - 20, h - 20, 16); c.strokeStyle = cream; c.lineWidth = 6; c.stroke();
    for (let i = 0; i < 2; i++) { const x = 34 + i * 112; fillRR(c, x, 36, 102, 160, 12, '#1e1512'); fit(c, String(st.days).padStart(2, '0')[i], x + 51, 170, 96, 150, i ? '#ffcf5a' : '#8a6a35'); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, 112, 102, 4); }
    fit(c, 'ДНЕЙ', 374, 92, 220, 64, cream); fit(c, 'БЕЗ', 374, 146, 220, 48, cream);
    c.save(); c.translate(374, 176); c.rotate(Math.PI / 2); stick(c, 0, 0, 34, 170, 0); c.restore(); disc(c, 456, 166, 15, pine); disc(c, 462, 186, 14, pine);
    fit(c, 'НАДКУСА', w / 2, 284, 440, 84, '#ffcf5a');
  });
}
