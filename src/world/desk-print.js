// Вся печатная мелочь стола в одном атласе 1024×1024: один материал, склеивается в один вызов отрисовки.
import * as THREE from 'three';
import { canvasMat, mesh, wrapText } from '../core/kit.js';
import { drawFactoryLogo, drawTwipsLabel } from './textures/labels.js';

const DELA = '"Dela Gothic One", sans-serif', GOLOS = '"Golos Text", sans-serif', HAND = 'Caveat, cursive', S = 1024;
const INK = '#35190e', CREAM = '#f6ead0', RED = '#b8281e', GREEN = '#2f7a4c';
const center = (g, text, x, y, font, color) => { g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); };

/** Батончик с руками, ногами и лицом. */
function bar(g, x, y, w, h, { skirt = false, tilt = 0, hat = false } = {}) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.lineCap = 'round';
  g.strokeStyle = INK; g.lineWidth = w * 0.11; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * w * 0.22, h * 0.45); g.lineTo(s * w * 0.24, h * 0.68); g.lineTo(s * w * 0.42, h * 0.69); g.stroke(); g.beginPath(); g.moveTo(s * w * 0.45, 0); g.quadraticCurveTo(s * w * 0.8, h * 0.08, s * w * 0.72, h * 0.24); g.stroke(); }
  const gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, '#7d4526'); gr.addColorStop(0.3, '#8f5430'); gr.addColorStop(1, '#4a2412'); g.fillStyle = gr; g.beginPath(); g.roundRect ? g.roundRect(-w / 2, -h / 2, w, h, w * 0.42) : g.rect(-w / 2, -h / 2, w, h); g.fill();
  g.fillStyle = skirt ? '#d9902f' : '#c5281f'; g.fillRect(-w / 2, h * 0.08, w, h * 0.3); if (skirt) { g.beginPath(); g.moveTo(-w / 2, h * 0.36); g.lineTo(-w * 0.72, h * 0.5); g.lineTo(w * 0.72, h * 0.5); g.lineTo(w / 2, h * 0.36); g.fill(); }
  for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * w * 0.19, -h * 0.2, w * 0.14, w * 0.17, 0, 0, 7); g.fill(); g.fillStyle = '#1c0d06'; g.beginPath(); g.arc(s * w * 0.19 + w * 0.03, -h * 0.19, w * 0.07, 0, 7); g.fill(); g.fillStyle = 'rgba(230,110,80,.5)'; g.beginPath(); g.arc(s * w * 0.33, -h * 0.09, w * 0.08, 0, 7); g.fill(); }
  g.strokeStyle = '#fff3d6'; g.lineWidth = w * 0.06; g.beginPath(); g.arc(0, -h * 0.09, w * 0.16, 0.3, 2.84); g.stroke();
  if (hat) { g.fillStyle = INK; g.fillRect(-w * 0.62, -h * 0.47, w * 1.24, h * 0.05); g.fillRect(-w * 0.36, -h * 0.66, w * 0.72, h * 0.2); } if (skirt) { g.fillStyle = '#c5281f'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -h * 0.5); g.lineTo(s * w * 0.4, -h * 0.6); g.lineTo(s * w * 0.4, -h * 0.42); g.fill(); } }
  g.restore();
}

// имя: [x, y, w, h, рисовать(g, w, h)] — координаты местные
const REG = {
  photo: [0, 0, 384, 288, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#8fc0ac'); s.addColorStop(0.62, '#f3dca6'); s.addColorStop(0.63, '#d9a758'); s.addColorStop(1, '#b07a35'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff0bd'; g.beginPath(); g.arc(316, 54, 28, 0, 7); g.fill();
    bar(g, 122, 132, 58, 142, { hat: true }); bar(g, 224, 144, 54, 122, { skirt: true, tilt: 0.05 }); bar(g, 298, 190, 32, 66, { tilt: 0.09 }); bar(g, 54, 198, 29, 54, { tilt: -0.08 });
    center(g, 'Сочи. Чуть не растаяли', w / 2, h - 18, `600 28px ${HAND}`, '#4a2412');
  }],
  cover: [384, 0, 288, 384, (g, w, h) => {
    g.fillStyle = '#b98d5a'; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28); center(g, 'ЛИЧНОЕ', w / 2, 92, `40px ${DELA}`, INK); center(g, 'ДЕЛО', w / 2, 136, `40px ${DELA}`, INK);
    center(g, '№ 17-ПРАВ', w / 2, 180, `600 21px ${GOLOS}`, INK); g.lineWidth = 2; for (const y of [240, 276]) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 40, y); g.stroke(); } center(g, 'Крошкин В. Ф.', w / 2, 226, `600 34px ${HAND}`, '#27408b');
    g.save(); g.translate(w / 2 + 34, 318); g.rotate(-0.16); g.strokeStyle = RED; g.lineWidth = 5; g.strokeRect(-92, -25, 184, 50); center(g, 'СЪЕЛ ОБРАЗЕЦ', 0, 2, `19px ${DELA}`, RED); g.restore();
  }],
  dossier: [0, 640, 288, 384, (g, w, h) => {
    g.fillStyle = '#f6efdf'; g.fillRect(0, 0, w, h); center(g, 'ХАРАКТЕРИСТИКА', w / 2, 34, `600 22px ${GOLOS}`, INK); g.textAlign = 'left'; g.font = `600 25px ${HAND}`; g.fillStyle = '#27408b';
    wrapText(g, 'К работе относится с аппетитом. Опаздывает, но строго справа. Конфликт с автоматом газировки исчерпан: автомат извинился. Вафлю уважает. Замечен в хрусте на совещании.', 24, 80, w - 44, 32);
  }],
  ok: [0, 288, 256, 80, (g, w, h) => { g.fillStyle = GREEN; g.fillRect(0, 0, w, h); g.strokeStyle = CREAM; g.lineWidth = 4; g.strokeRect(7, 7, w - 14, h - 14); center(g, 'ПРИНЯТ', w / 2, h / 2 + 3, `44px ${DELA}`, CREAM); }],
  no: [0, 368, 256, 80, (g, w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, h); g.strokeStyle = CREAM; g.lineWidth = 4; g.strokeRect(7, 7, w - 14, h - 14); center(g, 'НЕ НАШ', w / 2, h / 2 + 3, `42px ${DELA}`, CREAM); }],
  inkOk: [256, 288, 60, 60, (g, w, h) => { g.fillStyle = '#1d6a3b'; g.fillRect(0, 0, w, h); }], inkNo: [320, 288, 60, 60, (g, w, h) => { g.fillStyle = '#a31b14'; g.fillRect(0, 0, w, h); }],
  mug: [0, 456, 512, 176, (g, w, h) => { g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h); drawFactoryLogo(g, 92, h / 2, 150); center(g, 'ПРАВАЯ', 330, 58, `58px ${DELA}`, RED); center(g, 'КРУЖКА', 330, 118, `52px ${DELA}`, INK); }],
  dial: [672, 0, 256, 256, (g, w) => {
    g.fillStyle = CREAM; g.fillRect(0, 0, w, w); const c = w / 2; for (let i = 0; i < 10; i++) { const a = -1.05 - i * 0.5236; center(g, String((i + 1) % 10), c + Math.cos(a) * 96, c + Math.sin(a) * 96, `30px ${DELA}`, INK); } drawFactoryLogo(g, c, c, 104);
  }],
  samples: [672, 256, 352, 88, (g, w, h) => { g.fillStyle = CREAM; g.fillRect(0, 0, w, h); g.strokeStyle = RED; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); center(g, 'ОБРАЗЦЫ', w / 2, 34, `35px ${DELA}`, RED); center(g, 'брать только правой рукой', w / 2, 65, `600 20px ${GOLOS}`, INK); }],
  sticky: [512, 390, 190, 190, (g, w, h) => { g.fillStyle = '#f2cf55'; g.fillRect(0, 0, w, h); g.font = `600 37px ${HAND}`; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Пароль:', w / 2, 40); g.fillText('pravaya123', w / 2, 82); g.font = `600 27px ${HAND}`; g.fillText('никому не', w / 2, 126); g.fillText('показывать!', w / 2, 154); }],
  trainee: [712, 390, 220, 84, (g, w, h) => { g.fillStyle = CREAM; g.fillRect(0, 0, w, h); center(g, 'СТАЖЁР', w / 2, 27, `30px ${DELA}`, INK); center(g, 'Колючкин', w / 2, 62, `600 34px ${HAND}`, '#27408b'); }],
  pens: [288, 640, 512, 130, (g, w, h) => { g.fillStyle = '#c5281f'; g.fillRect(0, 0, w, h); center(g, 'ТОЛЬКО ПРАВЫЕ', w * 0.5, 42, `42px ${DELA}`, CREAM); center(g, 'РУЧКИ', w * 0.5, 92, `42px ${DELA}`, CREAM); }],
  bell: [288, 780, 256, 90, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); center(g, 'СЛЕДУЮЩИЙ!', w / 2, h / 2 + 2, `31px ${DELA}`, '#f6c667'); }],
  bar: [560, 780, 400, 120, (g, w, h) => drawTwipsLabel(g, w, h)],
};
let material = null;
const printMat = () => (material ??= canvasMat(S, S, g => {
  g.fillStyle = CREAM; g.fillRect(0, 0, S, S);
  for (const [x, y, w, h, draw] of Object.values(REG)) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); }
}, { roughness: 0.7 }));
/** Перевести UV 0..1 геометрии в область атласа (с отступом от соседей). */
function toRegion(geo, name) {
  const [x, y, w, h] = REG[name], uv = geo.attributes.uv, p = 1.5; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + p + uv.getX(i) * (w - 2 * p)) / S, 1 - (y + p + (1 - uv.getY(i)) * (h - 2 * p)) / S); return geo;
}
/** Карточка из атласа лицом в +Z. */
export const print = (name, w, h, o = {}) => mesh(toRegion(new THREE.PlaneGeometry(w, h), name), printMat(), { cast: false, ...o });
/** Круглая наклейка лицом в +Z. */
export const printDisc = (name, r, o = {}) => mesh(toRegion(new THREE.CircleGeometry(r, 40), name), printMat(), { cast: false, ...o });
/** Картонка: сверху рисунок, снизу и по торцам чистый угол листа. */
export function printBox(name, w, h, d, o = {}) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) if (i < 8 || i > 11) uv.setXY(i, 0.012, 0.985); return mesh(toRegion(g, name), printMat(), o); }
/** Наклейка на цилиндр: дуга arc радиан, середина смотрит в +Z. */
export const printBand = (name, rTop, rBottom, h, arc, o = {}) => mesh(toRegion(new THREE.CylinderGeometry(rTop, rBottom, h, 28, 1, true, -arc / 2, arc), name), printMat(), { cast: false, ...o });
