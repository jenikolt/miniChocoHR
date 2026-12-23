// Окна: почта, резюме, направление на работу, итог дня, пауза.
import { el, button } from './ui.js';

export function mailWindow(ui, box, S, { onRead, onReply, onInvite }) {
  let open = null; box.classList.add('mail'); const head = el('header', '', null, box); el('b', '', 'ТВИПС.Почта', head); el('span', '', S.player.name, head); const cols = el('div', 'cols', null, box), list = el('ul', '', null, cols), view = el('article', '', null, cols);
  const paint = () => {
    list.replaceChildren(...S.mails.map(m => { const li = el('li'), b = button((m.read ? '' : 'new ') + (m === open ? 'sel ' : '') + 'k-' + m.kind, null, () => select(m), li); el('b', '', m.from, b); el('span', '', m.subject, b); return li; }));
    view.replaceChildren(); cols.classList.toggle('reading', !!open); if (!open) { el('p', 'empty', S.mails.length ? 'Выберите письмо.' : 'Писем нет. Подозрительно.', view); return; }
    button('back', '← Все письма', () => { open = null; paint(); }, view); el('h2', '', open.subject, view); el('p', 'from', open.from, view); for (const p of open.body.split('\n')) if (p.trim()) el('p', '', p, view);
    if (open.replies?.length && !open.replied) { const r = el('div', 'replies', null, view); open.replies.forEach(q => button('btn', q.label, () => { open.replied = q.label; onReply(open, q); paint(); }, r)); } else if (open.replied) el('p', 'sent', `Вы ответили: «${open.replied}»`, view);
    if (open === onInvite?.mail) button('btn main', 'Пригласить', () => onInvite.run(), view); view.scrollTop = 0;
  };
  const select = m => { open = m; if (!m.read) { m.read = true; onRead(m); } paint(); }; paint(); if (innerWidth > 700) { const f = S.mails.find(m => !m.read) ?? S.mails[0]; if (f) select(f); } return { paint };
}
export function resumeWindow(box, c, photo, mark) {
  box.classList.add('resume'); const top = el('header', '', null, box), t = el('div', '', null, top); el('h2', '', c.name, t); el('p', 'age', `${c.age} ${years(c.age)}`, t); el('p', 'goal', c.resume.title, t);
  const f = el('figure', '', null, top); if (photo) { const i = document.createElement('img'); i.src = photo.toDataURL(); i.alt = 'Фото кандидата'; f.append(i); } el('figcaption', '', c.resume.photoCaption, f);
  for (const s of c.resume.sections) { el('h3', '', s.h, box); const ul = el('ul', '', null, box); s.items.forEach(x => el('li', '', x, ul)); } if (c.resume.stampNote) el('p', 'note', c.resume.stampNote, box); if (mark != null) el('div', 'mark ' + (mark ? 'yes' : 'no'), mark ? 'ПРИНЯТ' : 'НЕ НАШ', box);
}
export const years = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'год' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'года' : 'лет'; };
// Название вакансии; у срочных пометка
const title = (v, need, b) => { const t = el('b', '', v.short, b); if (need?.includes(v.id)) el('i', '', 'Горит', t); };
/** Карточка решения: улики и шесть цехов */
export function decisionWindow(box, c, clues, vacancies, tested, need, close) {
  box.classList.add('decision'); el('h2', '', `Куда ${c.sex === 'f' ? 'её' : 'его'}?`, box); el('p', 'goal', `${c.name}. Просится: ${vacancies.find(v => v.id === c.applied).title}.`, box);
  const n = el('ul', 'clues', null, box); if (!clues.length) el('li', '', 'Заметок нет. Решайте сердцем и печатью.', n); clues.forEach(k => el('li', k.good ? 'good' : 'bad', k.text, n));
  const g = el('div', 'vac', null, box); vacancies.forEach(v => { const b = button(v.id === c.applied ? 'asked' : '', null, () => close({ type: 'hire', vacancy: v.id }), g); title(v, need, b); el('span', '', v.duty, b); if (tested?.vacancy === v.id) el('em', tested.score >= 0.6 ? '' : 'bad', tested.caption, b); });
  const row = el('div', 'rejects', null, box); button('btn no', 'Отказать', () => close({ type: 'reject' }), row); button('btn', 'Вы из-за забора!', () => close({ type: 'accuse' }), row);
}
export function testWindow(box, vacancies, applied, need, close) {
  box.classList.add('decision'); el('h2', '', 'Что проверяем?', box); el('p', 'goal', 'Поднос один, попытка тоже.', box); const g = el('div', 'vac', null, box); vacancies.forEach(v => { const b = button(v.id === applied ? 'asked' : '', null, () => close(v.id), g); title(v, need, b); el('span', '', v.duty, b); });
}
export function reportWindow(box, r, S, photo, onAgain) {
  box.classList.add('paper'); el('div', 'mast', 'Правая палочка', box); el('div', 'sub', 'Орган завкома завода ТВИПС. Выходит по мере необходимости', box); el('h2', '', r.title, box);
  const body = el('div', 'body', null, box); if (photo) { const f = el('figure', '', null, body); const i = document.createElement('img'); i.src = photo.toDataURL(); i.alt = ''; f.append(i); el('figcaption', '', S.player.name, f); } el('p', 'rank', r.rank, body); r.paragraphs.forEach(p => el('p', '', p, body));
  const d = el('dl', '', null, box); r.stats.forEach(s => { const q = el('div', '', null, d); el('dt', '', s.label, q); el('dd', '', String(s.value), q); });
  const h = el('ul', 'roll', null, box); S.log.forEach(x => { const li = el('li', x.hired ? 'good' : 'bad', null, h); el('b', '', x.name, li); el('span', '', x.verdict, li); }); button('btn main', 'Новая смена', onAgain, box);
}
