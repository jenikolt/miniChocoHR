// Ход смены: вопросы, ответы, испытания, решения, происшествия, итог.
import { makeRng } from '../core/rng.js';
import { fill, parseLines, hash, plural, suits } from './grammar.js';
import { VAC, VAC_IDS, EVIDENCE } from './vacancies.js';
import { QUIRK } from './quirks.js';
import { TRAIT, REFTALK, PROUD } from './resume.js';
import { ARCH, makeDeck, say, txt, pick, level } from './candidate.js';
import { WORK, COMMON, TRICK, CLUE, SLIPS } from './dialog-questions.js';
import { TEST_INTRO, TEST_REACT } from './dialog-tests.js';
import * as M from './aftermath.js';
import { INTRO, FENCE_WARN, MAILS } from './mails.js';
import { EVENTS } from './events.js';
import * as N from './endings.js';

const workQ = new Map(Object.entries(WORK).flatMap(([v, qs]) => qs.map(q => [q.id, { ...q, vac: v, kind: 'work' }])));
const common = new Map(COMMON.map(q => [q.id, q])), trick = new Map(TRICK.map(q => [q.id, { ...q, kind: 'trick' }]));

// Тройка вопросов: один о деле, один о странности или жизни, один с подвохом.
export function questionsFor(c, asked = []) {
  const r = makeRng(hash(c.seed, 'q', asked.length)), done = id => asked.includes(id), out = [];
  const add = q => { if (q && !done(q.id) && !out.some(o => o.id === q.id)) out.push({ id: q.id, label: q.label, kind: q.kind }); };
  const free = m => r.shuffle([...m.values()].filter(q => !done(q.id) && (!q.only || q.only === c.channel)));
  const own = WORK[c.applied].map(q => workQ.get(q.id)).filter(q => !done(q.id));
  const general = free(common).filter(q => q.kind === 'work');
  // Иногда спрашиваем не о той вакансии, на которую просятся: так находят спрятанный талант.
  if (asked.length && r.chance(0.3)) add(free(workQ).find(q => q.vac !== c.applied));
  else add(asked.length % 2 ? general[0] ?? own[0] : own[0] ?? general[0]);
  if (!done('quirk')) out.push({ id: 'quirk', label: txt(c, QUIRK[c.facts.quirk].q), kind: 'life' });
  else add(free(common).find(q => q.kind === 'life'));
  add(r.chance(0.7) ? free(trick)[0] : free(common).find(q => q.kind === 'life'));
  for (const q of [...free(trick), ...free(common), ...free(workQ)]) if (out.length < 3) add(q);
  return r.shuffle(out);
}

// Оговорки в ответах не повторяют ту, что уже прозвучала в паузе.
const QIDS = [...common.keys(), ...workQ.keys(), ...trick.keys()];
const slip = (c, qid) => { const p = makeRng(hash(c.seed, 'slip')).shuffle(SLIPS.slice(4)); return p[(QIDS.indexOf(qid) + 1) % p.length]; };
// Присказка архетипа или черта характера; у разных вопросов — разные.
const after = (c, qid) => { const p = makeRng(hash(c.seed, 'tail')).shuffle([...suits(ARCH[c.archetype].tails, c), ...TRAIT[c.trait].say]); return p[QIDS.indexOf(qid) % p.length]; };

export function answer(c, qid) {
  const A = ARCH[c.archetype], f = c.facts, r = makeRng(hash(c.seed, 'a', qid)), one = (pool, key) => pick(c, pool, key + qid);
  let text, clue, tail = r.chance(0.4);
  const w = workQ.get(qid), t = trick.get(qid), q = common.get(qid);
  if (w) {
    const good = c.stats[w.vac] >= 0.5;
    if (c.spy && w.spy) { text = one(w.spy, 's'); clue = { good: false, text: one(CLUE.spyWork, 'c') }; tail = false; }
    else { text = one(good ? w.hi : w.lo, good ? 'h' : 'l'); clue = { good, text: level(c.stats[w.vac]) === 'mid' ? one(CLUE.mid, 'c') : txt(c, good ? EVIDENCE[w.vac].hi : EVIDENCE[w.vac].lo) }; }
  } else if (t) {
    const k = c.spy ? 'spy' : f.honestLefty ? 'lefty' : 'ok';
    text = one(t[k], k); tail = tail && !c.spy;
    clue = { good: !c.spy, text: k === 'lefty' ? one(CLUE.leftyTrick, 'c') : txt(c, t.clue[c.spy ? 0 : 1]) };
  } else if (qid === 'quirk') { text = QUIRK[f.quirk].k; tail = false; }
  else if (q?.from === 'easy') {
    const v = VAC_IDS.reduce((a, b) => (c.stats[a] >= c.stats[b] ? a : b));
    if (f.dud) { text = 'Легче всего мне даётся начало. Дальше обычно зовут специалиста.'; clue = { good: false, text: 'Таланта пока не видно, ищем вместе' }; }
    else { text = one(EVIDENCE[v].easy, v); clue = { good: true, text: txt(c, EVIDENCE[v].hi) }; }
  } else if (q?.from === 'weak') { text = one(EVIDENCE[f.weak].weak, f.weak); clue = { good: false, text: txt(c, EVIDENCE[f.weak].lo) }; }
  else if (q?.from === 'reason') text = f.reason[1];
  else if (q?.from === 'proud') text = one(PROUD, 'p');
  else if (q?.from === 'ref') text = one(REFTALK, 'r');
  else if (q?.from === 'word') { text = TRAIT[c.trait].word; tail = false; }
  else if (q) text = one(A[qid], 'life');
  else throw new Error(`Неизвестный вопрос ${qid}`);

  const lines = say(c, text);
  // Довесок: присказка архетипа, черта характера или оговорка лазутчика.
  if (c.spy && !t && !w?.spy && r.chance(0.4)) { lines.push(...say(c, slip(c, qid))); clue = { good: false, text: one(CLUE.slip, 'c') }; }
  else if (tail) lines.push(...say(c, after(c, qid)));
  return clue ? { lines, clue } : { lines };
}

export const testIntro = (c, v) => say(c, pick(c, TEST_INTRO[v], 'ti' + v));
export function testReaction(c, v, score) {
  const lv = level(score), pool = c.spy && TEST_REACT[v].spy ? TEST_REACT[v].spy : TEST_REACT[v][lv], A = ARCH[c.archetype];
  const lines = say(c, pick(c, pool, 'tr' + v + lv));
  if (pool !== TEST_REACT[v].spy && lv !== 'mid') lines.push(...say(c, pick(c, lv === 'hi' ? A.ok : A.bad, 'tx' + v)));
  return lines;
}

const mailOf = (c, kind, id, from, m, extra, after = 0) => ({ id: `${id}-${c.id}`, from, subject: txt(c, m.subject, extra), body: txt(c, m.body, extra), kind, after });

// Чистая функция: state не меняет. Учёт ведёт applyDecision.
export function decide(c, d, state) {
  const A = ARCH[c.archetype], Q = QUIRK[c.facts.quirk], r = makeRng(hash(c.seed, 'd', d.type, d.vacancy ?? ''));
  const top = VAC_IDS.reduce((a, b) => (c.stats[a] >= c.stats[b] ? a : b)), mails = [], P = (pool, key) => pick(c, pool, 'd' + key);
  const RIVAL = 'И. Ф. Шуйцев, комбинат «СПИВТ»', post = m => (/Семёныч$/.test(m.body) ? 'Вахтёр Семёныч' : /директор$/.test(m.body) ? 'О. Л. Прямкова, директор' : /«СПИВТ»$/.test(m.body) ? RIVAL : M.SIGN);
  if (d.type === 'hire') {
    const v = d.vacancy ?? c.applied, s = c.stats[v], lv = level(s), kem = VAC[v].forms[c.sex][4], x = { кем: kem };
    const lines = say(c, P(M.HIRE_ME, 'me'), x);
    if (v !== c.applied) lines.push(...say(c, P(M.SURPRISE, 'su'), x));
    lines.push(...say(c, P(A.hire, 'hire')), ...say(c, (c.spy && Q.hs) || Q.h));
    if (c.spy) {
      mails.push(mailOf(c, 'boss', 'spy', M.SIGN, P(M.SPY_HIRED, 'sh'), x, 1), mailOf(c, 'rival', 'spyr', RIVAL, P(M.SPY_HIRED_RIVAL, 'shr'), x, 2));
      return { lines, score: -2, verdict: P(M.VERDICT.spyIn, 'v'), mails, effects: { sticks: -r.int(400, 900), order: -15, mood: -6 } };
    }
    const score = s >= 0.75 ? 3 : s >= 0.55 ? 2 : s >= 0.4 ? 1 : s >= 0.22 ? -1 : -2;
    const needed = !!state?.need?.includes(v) && !state.hired?.some(h => h.vacancy === v), dup = !!state?.hired?.some(h => h.vacancy === v && !h.spy);
    const body = [txt(c, P(M.RESULT_MAIL[v][lv], v + lv)), txt(c, 'По характеру: ' + low(TRAIT[c.trait].boss))];
    if (dup) body.push(P(M.DUPLICATE, 'dup')); else if (needed && score > 0) body.push(P(M.NEEDED, 'need'));
    body.push(`P. S. ${txt(c, Q.p)}`, M.SIGN);
    mails.push({ id: `res-${c.id}`, from: M.SIGN, subject: txt(c, P(M.RESULT_SUBJ[lv], 'sj' + lv)), body: body.join('\n\n'), kind: 'result', after: 1 });
    return { lines, score, verdict: P(M.VERDICT[lv], 'v'), mails, effects: { sticks: Math.round((s - 0.35) * 1400) + r.int(0, 60) + (needed && score > 0 ? 250 : 0), order: score * 4 + (needed && score > 0 ? 5 : 0) - (dup ? 3 : 0), mood: 4 + score * 2 } };
  }
  const accuse = d.type === 'accuse', lines = say(c, P(accuse ? M.ACCUSE_ME : M.REJECT_ME, 'me'));
  if (c.spy) {
    lines.push(...say(c, P(M.SPY_UNMASK, 'un')));
    const m = P(M.SPY_CAUGHT, 'sc');
    mails.push(mailOf(c, m.kind, 'caught', post(m), m, {}, 1));
    return { lines, score: accuse ? 3 : 2, verdict: P(M.VERDICT.spyOut, 'v'), mails, effects: { sticks: accuse ? 200 : 100, order: accuse ? 12 : 8, mood: 4 } };
  }
  if (accuse) {
    lines.push(...say(c, P(M.ACCUSE_FALSE, 'af')));
    mails.push(mailOf(c, 'cand', 'rej', c.name, P(M.REJECT_MAIL, 'rm'), {}, 1));
    return { lines, score: -2, verdict: P(M.VERDICT.accuse, 'v'), mails, effects: { sticks: 0, order: -6, mood: -8 } };
  }
  lines.push(...say(c, P(A.reject, 'rej')), ...say(c, Q.n));
  const lost = c.stats[top] >= 0.75;
  if (lost && r.chance(0.6)) mails.push(mailOf(c, 'rival', 'got', RIVAL, P(M.RIVAL_GOT, 'rg'), { кем: VAC[top].forms[c.sex][4] }, 1));
  else if (r.chance(0.7)) mails.push(mailOf(c, 'cand', 'rej', c.name, P(M.REJECT_MAIL, 'rm'), {}, 1));
  return { lines, score: lost ? -1 : c.facts.dud ? 1 : 0, verdict: P(lost ? M.VERDICT.lost : c.facts.dud ? M.VERDICT.fair : M.VERDICT.shrug, 'v'), mails, effects: { sticks: 0, order: c.facts.dud ? 3 : 0, mood: lost ? -5 : -2 } };
}
const low = s => s[0].toLowerCase() + s.slice(1);

// prev — state прошлой смены: странности, архетипы, письма и события не повторятся.
export function startState(rng, sex = 'm', prev = null) {
  const deck = makeDeck(rng, prev?.deck), r = makeRng(deck.seed ^ 0x51f15e), need = r.sample(VAC_IDS, 2);
  // Хотя бы двое просятся туда, где горит.
  const rest = r.shuffle(VAC_IDS.filter(v => !need.includes(v)));
  deck.applied = r.shuffle([...need, ...rest, r.pick(VAC_IDS)]);
  return { seed: deck.seed, sex, day: (prev?.day ?? 0) + 1, deck, need, hired: [], rejected: [], score: 0, sticks: 1000, order: 50, mood: 60, spiesHired: 0, spiesCaught: 0, falseAccuse: 0, lost: 0, seen: (prev?.seen ?? []).slice(-24) };
}
// Меняет и возвращает state. Вызвать один раз после decide.
export function applyDecision(state, c, d, res) {
  const v = d.vacancy ?? c.applied, v5 = c.facts.vars, rec = { id: c.id, name: c.name, sex: c.sex, spy: c.spy, score: res.score, имя: v5.имя, фи: v5.фи };
  if (d.type === 'hire') { state.hired.push({ ...rec, vacancy: v }); if (c.spy) state.spiesHired++; }
  else { state.rejected.push(rec); if (c.spy) state.spiesCaught++; else if (d.type === 'accuse') state.falseAccuse++; else if (res.score < 0) state.lost++; }
  const lim = x => Math.max(0, Math.min(100, x));
  state.score += res.score; state.sticks = Math.max(0, state.sticks + res.effects.sticks);
  state.order = lim(state.order + res.effects.order); state.mood = lim(state.mood + res.effects.mood);
  return state;
}

const envOf = (state, who, extra) => ({ sex: who?.sex ?? 'm', me: state.sex, vars: { имя: who?.имя ?? '', фи: who?.фи ?? '', ...extra }, rng: makeRng(state.seed) });
const fresh = (rng, pool, state) => { const left = pool.filter(x => !state.seen.includes(x.id)); return left.length ? rng.pick(left) : null; };
const buildMail = (m, state) => {
  const e = envOf(state), out = { id: m.id, from: m.from, subject: fill(m.subject, e), body: fill(m.body, e), kind: m.kind };
  if (m.replies) out.replies = m.replies.map((x, i) => ({ label: fill(x.label, e), response: { id: `${m.id}-r${i}`, from: m.from, subject: fill(x.subject, e), body: fill(x.body, e), kind: m.kind } }));
  return out;
};

export function introMails(state) {
  const r = makeRng(state.seed ^ 0x1abe1), n = i => low(VAC[state.need[i]].title), id = `d${state.day}`;
  const boss = { id: `${id}-intro`, from: M.SIGN, subject: 'План на смену', body: fill(r.pick(INTRO), envOf(state, null, { первое: n(0), второе: n(1) })), kind: 'boss' };
  const watch = { id: `${id}-fence`, from: 'Вахтёр Семёныч', subject: 'Бдительность', body: FENCE_WARN, kind: 'boss' };
  return [boss, watch, ambientMail(r, state)].filter(Boolean);
}
// Случайное письмо между кандидатами. Помечает его прочитанным в state.seen; null, если новых нет.
export function ambientMail(rng, state) {
  const m = fresh(rng, MAILS, state);
  if (!m) return null;
  state.seen.push(m.id);
  return buildMail(m, state);
}
// Помечает событие в state.seen. Примерно в трети случаев ничего не происходит.
export function eventFor(rng, state) {
  if (rng.chance(0.34)) return null;
  const pool = EVENTS.filter(e => !e.need || e.need(state)), linked = pool.filter(e => e.need);
  const e = (rng.chance(0.55) && fresh(rng, linked, state)) || fresh(rng, pool, state);
  if (!e) return null;
  state.seen.push(e.id);
  const out = { id: e.id, title: e.title, lines: parseLines(e.lines, envOf(state, e.vars?.(state))) };
  if (e.mail) out.mail = { id: `${e.id}-mail-${state.day}`, ...e.mail };
  if (e.sound) out.sound = e.sound;
  if (e.factoryMood) out.factoryMood = e.factoryMood;
  return out;
}

export function dayReport(state) {
  const r = makeRng(state.seed ^ 0xda1), honest = state.hired.filter(h => !h.spy), count = {};
  for (const h of honest) count[h.vacancy] = (count[h.vacancy] ?? 0) + 1;
  const T = { ...state, hired: state.hired.length, rejected: state.rejected.length, spyIn: state.spiesHired, spyOut: state.spiesCaught, spies: state.spiesHired + state.spiesCaught, maxSame: Math.max(0, ...Object.values(count)) };
  const e = N.ENDINGS.find(x => x.when(T)), me = envOf(state);
  const star = honest.slice().sort((a, b) => b.score - a.score)[0], flop = honest.slice().sort((a, b) => a.score - b.score)[0];
  const news = [r.pick(N.NEWS_HEAD)];
  if (star?.score > 0) news.push(fill(r.pick(N.NEWS_GOOD), envOf(state, star)));
  if (flop?.score < 0) news.push(fill(r.pick(N.NEWS_BAD), envOf(state, flop)));
  if (!honest.length) news.push(r.pick(N.NEWS_NONE));
  if (T.spyIn) news.push(r.pick(N.NEWS_SPYIN)); else if (T.spyOut) news.push(r.pick(N.NEWS_SPYOUT));
  const closed = state.need.filter(v => count[v]).length;
  const needLine = closed === 2 ? 'Оба горящих места закрыты. Табуретки сняты с должностей и плачут от облегчения.' : closed === 1 ? `Из двух горящих мест закрыто одно. Второе (${low(VAC[state.need.find(v => !count[v])].title)}) догорает само.` : 'Горящие места так и горят. К ним уже приходят греться.';
  return {
    id: e.id, title: e.title, rank: fill(e.rank, me), paragraphs: [fill(e.text, me), needLine, news.join(' '), r.sample(N.NEWS_ADS, 2).join(' ')],
    stats: [
      { label: 'Принято', value: `${T.hired} ${plural(T.hired, 'человек', 'человека', 'человек')}` }, { label: 'Отказано', value: `${T.rejected} ${plural(T.rejected, 'кандидату', 'кандидатам', 'кандидатам')}` },
      { label: 'Палочек за смену', value: `${state.sticks} ${plural(state.sticks, 'штука', 'штуки', 'штук')}` }, { label: 'Порядок', value: `${state.order} из 100` }, { label: 'Настроение завода', value: `${state.mood} из 100` },
      { label: 'Лазутчиков остановлено', value: `${T.spyOut} из ${T.spies}` }, { label: 'Талантов упущено', value: String(state.lost) },
    ],
  };
}
