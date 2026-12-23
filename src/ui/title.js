// Титул: выбор кадровика.
import { el, button } from './ui.js';
export function titleScreen(ui, portraits) {
  return new Promise(res => {
    const t = el('main', 'title', null, ui.root); el('h1', '', 'ТВИПС', t); el('p', 'lead', 'Завод правых палочек ищет людей. Решаете вы.', t); const row = el('div', 'passes', null, t);
    for (const [sex, name] of [['f', 'Римма Правдина'], ['m', 'Роман Правдин']]) { const b = button('pass', null, () => { ui.onPick?.(); t.classList.add('out'); setTimeout(() => t.remove(), 450); res(sex); }, row); if (portraits[sex]) { portraits[sex].setAttribute('aria-hidden', 'true'); b.append(portraits[sex]); } const d = el('span', '', null, b); el('small', '', 'Отдел кадров', d); el('b', '', name, d); el('em', '', 'Начать смену', d); }
    el('p', 'hint', 'Семь кандидатов, около десяти минут. Звук можно выключить в любой момент.', t);
  });
}
