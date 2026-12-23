// Сборка кандидата: колода смены → факты → письмо, резюме, реплики. Всё определяется зерном.
import { makeRng } from '../core/rng.js';
import { fill, parseLines, hash, pickVar, suits, cap, declName } from './grammar.js';
import { VAC_IDS, VAC, EVIDENCE } from './vacancies.js';
import { makeName, CITIES } from './names.js';
import { ARCH_A } from './archetypes-a.js';
import { ARCH_B } from './archetypes-b.js';
import { MORE } from './archetypes-more.js';
import { QUIRKS, QUIRK } from './quirks.js';
import * as R from './resume.js';
import { APPLYING } from './applying.js';
import { SLIPS } from './dialog-questions.js';

const joined = { ...ARCH_A, ...ARCH_B };
export const ARCH = Object.fromEntries(Object.entries(joined).map(([id, a]) => [id, { ...a, ...Object.fromEntries(Object.entries(MORE[id]).map(([k, more]) => [k, [...a[k], ...more]])) }]));
export const ARCH_IDS = Object.keys(ARCH);
export const SHIFT = 7;
const clamp = x => Math.max(0.02, Math.min(0.98, x));
const round = x => Math.round(clamp(x) * 100) / 100;

// Колода смены: архетипы, черты, странности и лазутчики раздаются без повторов.
// prev — прошлая смена: её странности и архетипы уходят вниз колоды.
export function makeDeck(rng, prev) {
  const seed = (rng.next() * 2 ** 32) >>> 0, d = makeRng(seed);
  const fresh = (all, old = []) => { const s = d.shuffle(all); return [...s.filter(x => !old.includes(x)), ...s.filter(x => old.includes(x))]; };
  const arch = fresh(ARCH_IDS.filter(a => a !== 'spy'), prev?.arch.slice(0, 4)).slice(0, SHIFT);
  // Явный лазутчик, скрытый под чужой личиной или оба; иногда «шпион» оказывается просто странным человеком.
  const plan = d.weighted([['open', 35], ['hidden', 30], ['both', 25], ['decoy', 10]]);
  const spots = d.sample([1, 2, 3, 4, 5, 6], 2), spies = [];
  if (plan !== 'hidden') arch[spots[0]] = 'spy';
  if (plan === 'open' || plan === 'both') spies.push(spots[0]);
  if (plan !== 'open') spies.push(spots[1]);
  const video = [...d.sample([0, 1, 2, 3, 4, 5, 6], d.chance(0.8) ? 3 : 2)];
  return { seed, arch, spies, video, traits: d.shuffle(R.TRAITS.map(t => t.id)).slice(0, SHIFT), quirks: fresh(QUIRKS.map(q => q.id), prev?.used), used: [], dealt: {}, applied: [...d.shuffle(VAC_IDS), d.pick(VAC_IDS)] };
}
const decks = new WeakMap();

const env = (c, extra) => ({ sex: c.sex, me: c.facts.me, vars: { ...c.facts.vars, ...extra }, rng: makeRng(hash(c.seed, extra?.key ?? '')) });
export const say = (c, text, extra) => parseLines(text, env(c, { key: text, ...extra }));
export const txt = (c, text, extra) => fill(text, env(c, { key: text, ...extra }));
export const pick = (c, pool, key) => pickVar(pool, key, c);
export const level = s => (s >= 0.7 ? 'hi' : s >= 0.4 ? 'mid' : 'lo');

export function makeCandidate(rng, { day = 1, index = 0, channel, state } = {}) {
  let deck = state?.deck ?? decks.get(rng);
  if (!deck || (!state && index === 0)) { deck = makeDeck(rng); decks.set(rng, deck); }
  const turn = index % SHIFT, seed = hash(deck.seed, 'cand', index, day), r = makeRng(seed);
  const archetype = deck.arch[turn], A = ARCH[archetype], spy = deck.spies.includes(turn);
  channel = channel ?? (deck.video.includes(turn) ? 'video' : 'door');
  const sex = A.sex ?? (r.chance(0.5) ? 'f' : 'm'), age = r.int(...A.ages);

  // Повторный вызов для того же места в смене вернёт того же кандидата.
  const qid = deck.dealt[turn]?.quirk ?? deck.quirks.find(id => { const q = QUIRK[id]; return !deck.used.includes(id) && (!q.only || q.only === channel) && (!q.age || (age >= q.age[0] && age <= q.age[1])); }) ?? 'holidays';
  if (!deck.used.includes(qid)) deck.used.push(qid);
  const quirk = QUIRK[qid], trait = R.TRAIT[deck.traits[turn]];
  const taken = Object.entries(deck.dealt).filter(([t]) => +t !== turn).map(([, x]) => x.sur);
  let sur;
  const nm = makeName(r, sex, age, all => (sur = r.pick(all.filter(x => !taken.includes(x)))));
  deck.dealt[turn] = { quirk: qid, sur };

  // Статы: один талант, один провал; каждый седьмой — без таланта вовсе.
  const applied = deck.applied[turn], dud = r.chance(0.14);
  const others = r.shuffle(VAC_IDS.filter(v => v !== applied));
  const best = r.chance(0.42) ? applied : others[0], weak = best === applied ? others[1] : r.chance(0.6) ? applied : others[1];
  const stats = Object.fromEntries(VAC_IDS.map(v => [v, round(r.float(0.2, 0.62))]));
  stats[best] = round(dud ? r.float(0.4, 0.55) : r.float(0.8, 0.98));
  stats[weak] = round(r.float(0.03, 0.18));
  if (spy) stats.straight = round(r.float(0.05, 0.2));
  const honestLefty = !spy && r.chance(archetype === 'spy' ? 0.7 : 0.18);
  const lefty = round(spy ? r.float(0.72, 0.97) : honestLefty ? r.float(0.45, 0.7) : r.float(0.02, 0.3));

  const slots = {};
  for (const [k, list] of Object.entries(quirk.s ?? {})) { const v = r.pick(list); slots[k] = /^(гусь|птица)$/.test(k) ? declName(v) : v; }
  const ref = R.makeRef(r), prize = R.makePrize(r), reason = R.REASONS[makeRng(hash(deck.seed, 'reason')).shuffle(R.REASONS.map((_, i) => i))[turn]];
  const V = VAC[applied].forms[sex], pre = { город: r.pick(CITIES), ...slots };
  const facts = { shift: deck.seed, turn, me: state?.sex ?? 'm', quirk: qid, best, weak, dud, honestLefty, reason, ref, prize, vars: { ...nm.forms, вак: V, ...pre } };
  const c = { id: `c${day}-${index}-${seed.toString(36)}`, seed, channel, sex, name: `${nm.first} ${nm.sur}`, age, archetype, trait: trait.id, applied, stats, lefty, spy, videoBg: spy && r.chance(0.35) ? 'leftFactory' : r.pick([...A.bgs, ...A.bgs, 'cosmos', 'carpet', 'kitchen', 'beach', 'office', 'bathroom', 'forest']), facts };
  Object.assign(facts.vars, { приз: prize.prize.toLowerCase(), конкурс: prize.contest, примечание: cap(txt(c, prize.note)), кто: ref.who.toLowerCase(), отзыв: txt(c, ref.say) });

  const [pitch, rate, timbre] = A.voice;
  c.voice = { pitch: +Math.max(0.6, Math.min(1.6, pitch * (sex === 'f' ? 1.18 : 0.88) + r.float(-0.06, 0.06))).toFixed(2), rate: +Math.max(0.7, Math.min(1.4, rate + r.float(-0.08, 0.08))).toFixed(2), timbre };
  c.resume = makeResume(c, r, A, trait, quirk);
  c.mail = {
    from: c.name, subject: txt(c, pick(c, A.subj, 'subj')),
    body: [txt(c, pick(c, A.open, 'open')), `${txt(c, APPLYING[archetype][0])} ${txt(c, r.pick(trait.m))}`, `P. S. ${txt(c, quirk.m)}`, `${txt(c, pick(c, A.close, 'close'))}\n${c.name}`].join('\n\n'),
  };
  const ringing = [`*sys Видеозвонок: ${c.name}. ${pick(c, VIDEO_NOISE, 'noise')}`], door = [`*sys ${quirk.a ?? pick(c, DOOR_NOISE, 'noise')}`];
  c.arrival = say(c, (channel === 'video' ? ringing : door)[0]);
  const paper = channel === 'video' ? VIDEO_PAPER : DOOR_PAPER;
  c.greeting = [...say(c, r.pick(suits(A.hello, c))), ...say(c, r.pick(APPLYING[archetype].slice(1))), ...say(c, pick(c, paper, 'paper'))];
  const chatter = [...r.sample(suits(A.idle, c), 2), quirk.i];
  if (spy && archetype !== 'spy') chatter.push(pick(c, SLIPS.slice(0, 4), 'slip-idle'));
  c.idle = r.shuffle(chatter).flatMap(t => say(c, t));
  c.mood = A.mood;
  return c;
}

const VIDEO_NOISE = ['На экране потолок. Потолок здоровается.', 'Слышно: «Мама, не заходи, я на работе». Дверь закрывается.', 'Полминуты видна надпись «Соединяемся». Надпись вздыхает.', 'Сначала видно ухо, потом всё остальное.', 'Связь держится на честном слове.', 'Слышно, как ищут, где включается звук.', 'Картинка есть, звук догоняет.', 'На заднем плане кто-то моет посуду с выражением.', 'Камера включилась раньше, чем лицо.', 'Соединение устойчивое, собеседник пока нет.'];
const DOOR_NOISE = ['Кто-то читает табличку на двери вслух. С выражением. Дважды.', 'Шаги подходят, думают, отходят. Возвращаются с решением.', 'Вежливый кашель. Второй, понастойчивее. Дверь сдаётся.', 'Слышно, как в коридоре поправляют что-то, что и так было ровно.', 'Стук в дверь. Потом стук в стену. Потом снова в дверь.', 'За дверью репетируют: «Здравствуйте. Нет. Здравствуйте!»', 'Кто-то долго вытирает ноги. Коврика там нет.', 'Дверную ручку сначала пожали, потом повернули.', 'Вахтёр кричит: «К вам! Я проверил, вроде человек».', 'Три вежливых удара. Четвёртый случайный.', 'За дверью спорят, кто войдёт. Голос один.'];
const DOOR_PAPER = ['@giveResume Резюме. Тёплое, [нёс|несла] за пазухой.', '@giveResume Вот бумага. Она про меня лучше рассказывает, я ей обычно не мешаю.', '@giveResume Моё резюме. Не гните, у него тоже позвоночник.', '@giveResume Держите резюме. Оно ехало стоя, уступало место.', '@giveResume Прошу. Печатала соседка, поэтому местами там про её отпуск.', '@giveResume Резюме. Читать лучше с середины, начало разгоняется.', '@giveResume Вот, один лист. Жизнь длиннее, но поля широкие.', '@giveResume Вот резюме. Второй лист пустой, это на будущее.', '@giveResume Резюме. Пятно в углу историческое.', '@giveResume Тут всё про меня. Кроме того, что зачёркнуто.', '@giveResume Держите. Осторожно, на сгибе самое важное.', '@giveResume Резюме. Писал[|а] сам[|а], правил[|а] сам[|а], плакал[|а] тоже сам[|а].', '@giveResume Вот. Один экземпляр, поэтому читайте бережно.', '@giveResume Это резюме. Если перевернуть, там рецепт рассольника, он тоже хороший.'];
const VIDEO_PAPER = ['@giveResume Бросаю резюме в щель. Не то. Сейчас отправлю почтой.', '@giveResume Резюме ушло. Помахало. Встречайте у принтера.', '@giveResume Показываю первый лист. Он же последний. Он же лучший.', '@giveResume Отправляю. Связь слабая, резюме крепкое, должно дойти.', '@giveResume Смотрите в принтер. Нет, не так пристально, он стесняется.', '@giveResume Резюме отправил[|а]. Оно должно выползти у вас из принтера.', '@giveResume Показываю резюме в камеру. Ближе? Ещё ближе? Это уже печать.', '@giveResume Лист должен прийти. Если пришёл рецепт, это тоже от меня.', '@giveResume Отправил[|а] резюме. Слышите принтер? Это оно вздыхает.', '@giveResume Вот резюме. Простите за отпечаток кружки, она тоже подписалась.', '@giveResume Резюме у вас. Копия у меня. Оригинал у мамы.', '@giveResume Высылаю резюме. Оно короче, чем жизнь, но местами интереснее.'];

function makeResume(c, r, A, trait, quirk) {
  const f = c.facts, E = EVIDENCE, sections = {};
  const T = t => txt(c, t, { город: r.pick(CITIES) });
  const strong = f.dud ? null : E[f.best];
  const jobs = [];
  if (strong) jobs.push(T(pick(c, strong.jobHi, 'hi' + f.best)));
  jobs.push(T(pick(c, E[f.weak].jobLo, 'lo' + f.weak)));
  jobs.push(`${T(pick(c, R.PLACES, 'place'))}, ${T(pick(c, R.ROLES, 'role'))}: ${T(pick(c, R.RESULTS, 'result'))}`);
  if (f.dud) jobs.push(`${T(r.pick(R.PLACES))}: взяли, посмотрели, отпустили`);
  if (c.spy) jobs.push(T(pick(c, R.SPYJOBS, 'spyjob')));
  sections.job = r.shuffle(jobs);
  sections.skill = [...(strong ? [T(pick(c, strong.skill, 'skill' + f.best))] : []), T(pick(c, R.SKILLS, 'sk1')), T(pick(c, R.SKILLS.slice().reverse(), 'sk2'))].filter((x, i, a) => a.indexOf(x) === i);
  sections.ach = [`${f.prize.prize} ${f.prize.contest} (${T(f.prize.note)})`];
  sections.hobby = [T(pick(c, R.HOBBIES, 'hobby'))];
  sections.ref = [`${f.ref.who}: «${T(f.ref.say)}»`];
  sections.note = [T(pick(c, R.ABOUT_HAND[c.spy ? 'spy' : f.honestLefty ? 'lefty' : 'right'], 'hand')).replace('~~левая~~', 'левая — зачёркнуто,'), `Причина ухода с прошлого места: ${T(f.reason[0]).toLowerCase()}`];
  sections[quirk.r[0]].push(T(quirk.r[1]));
  const H = { job: 'Опыт', skill: 'Навыки', ach: 'Достижения', hobby: 'Увлечения', ref: 'Рекомендации', note: 'Особые отметки' };
  const res = { title: `${pick(c, R.TITLES, 'title')}: ${c.name}`, sections: [{ h: 'О себе', items: [T(pick(c, A.about, 'about')), T(trait.r)] }, ...Object.entries(H).map(([k, h]) => ({ h, items: sections[k] }))], photoCaption: T(pick(c, A.photo, 'photo')) };
  if (r.chance(0.5)) res.stampNote = pick(c, R.STAMPNOTES, 'stamp');
  return res;
}
