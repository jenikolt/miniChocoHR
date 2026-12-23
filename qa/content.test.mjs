import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { makeRng } from '../src/core/rng.js';
import * as C from '../src/content/index.js';
import { ENDINGS } from '../src/content/endings.js';
import { EVENTS } from '../src/content/events.js';
import { MAILS } from '../src/content/mails.js';
import { QUIRKS } from '../src/content/quirks.js';
import { WORK, COMMON, TRICK } from '../src/content/dialog-questions.js';
import { ARCH_IDS } from '../src/content/candidate.js';
import { declName, declSurname } from '../src/content/grammar.js';

const V = C.VACANCIES.map(v => v.id), BG = ['cosmos', 'carpet', 'kitchen', 'beach', 'office', 'bathroom', 'forest', 'leftFactory'];
const SOUNDS = 'click paper paperSlide stampOk stampNo knock doorOpen doorClose footstep chair ringVideo ringPhone pickup hangup mail typing pop crunch slurp sizzle drip crumble brush beep buzz robot ding fanfare fail alarm whoosh boing squeak lampSwitch printer sneeze laugh gasp coin tick conveyor'.split(' ');
const BAD = /undefined|null|NaN|\[object|[{}[\]<>|~]|\*me|\*sys|@\w|(^|\s):[a-z]|\s{2,}(?!$)| [,.!?;](?!\.)|\.\.\.\.|,,|\?\.|!\./;
function str(s, max, where) {
  assert.equal(typeof s, 'string', where); assert.ok(s.trim().length > 0, `пусто: ${where}`);
  assert.ok(s.length <= max, `${where}: ${s.length} > ${max}: ${s}`);
  const m = BAD.exec(s.replace(/\n/g, '¶')); assert.ok(!m, `${where}: «${m?.[0]}» в: ${s}`);
}
function lines(ls, where) {
  assert.ok(Array.isArray(ls) && ls.length, `нет реплик: ${where}`);
  for (const l of ls) {
    str(l.text, 140, where); assert.ok(['cand', 'me', 'sys'].includes(l.who), where);
    if (l.mood) assert.ok(C.MOODS.includes(l.mood), `${where}: ${l.mood}`);
    if (l.gesture) assert.ok(C.GESTURES.includes(l.gesture), `${where}: ${l.gesture}`);
  }
}
function mail(m, where) {
  for (const k of ['id', 'from']) str(m[k], 80, where); str(m.subject, 70, where); str(m.body, 700, where);
  assert.ok(['cand', 'boss', 'spam', 'result', 'rival'].includes(m.kind), `${where}: ${m.kind}`);
  for (const r of m.replies ?? []) { str(r.label, 40, where); mail(r.response, where); assert.ok(!r.response.replies); }
}
function person(c) {
  const w = `${c.archetype}/${c.facts.quirk}/${c.trait}`;
  for (const k of ['id', 'name', 'trait']) str(c[k], 60, w);
  assert.ok(['door', 'video'].includes(c.channel) && ['f', 'm'].includes(c.sex) && ARCH_IDS.includes(c.archetype) && V.includes(c.applied) && BG.includes(c.videoBg), w);
  assert.ok(c.age >= 18 && c.age < 95 && c.lefty >= 0 && c.lefty <= 1 && typeof c.spy === 'boolean');
  assert.ok(c.voice.pitch >= 0.6 && c.voice.pitch <= 1.6 && c.voice.rate >= 0.7 && c.voice.rate <= 1.4 && ['warm', 'nasal', 'gruff', 'squeaky', 'robot'].includes(c.voice.timbre));
  assert.deepEqual(Object.keys(c.stats).sort(), [...V].sort()); for (const v of V) assert.ok(c.stats[v] >= 0 && c.stats[v] <= 1);
  str(c.resume.title, 80, w); str(c.resume.photoCaption, 70, w); if (c.resume.stampNote) str(c.resume.stampNote, 60, w);
  for (const s of c.resume.sections) { str(s.h, 30, w); assert.ok(s.items.length); for (const i of s.items) str(i, 135, w); }
  str(c.mail.from, 60, w); str(c.mail.subject, 60, w); str(c.mail.body, 700, w);
  for (const k of ['arrival', 'greeting', 'idle']) lines(c[k], `${w}/${k}`);
  assert.ok(c.greeting.some(l => l.gesture === 'giveResume'));
}

test('3000 кандидатов: поля, тексты, все ветки', () => {
  const longest = { n: 0 };
  let hidden = 0, made = 0, video = 0;
  for (let i = 0; i < 3000; i++) {
    const rng = makeRng(i * 7919 + 1), sex = i % 2 ? 'f' : 'm', st = C.startState(rng, sex), c = C.makeCandidate(rng, { day: 1, index: i % 7, state: st });
    person(c); made++; if (c.channel === 'video') video++; if (c.spy && c.archetype !== 'spy') hidden++;
    const asked = [];
    for (let k = 0; k < 6; k++) { const q = C.questionsFor(c, asked); assert.equal(q.length, 3); assert.equal(new Set(q.map(x => x.id)).size, 3); for (const x of q) { assert.ok(!asked.includes(x.id)); assert.ok(['work', 'life', 'trick'].includes(x.kind)); str(x.label, 48, x.id); } asked.push(q[k % 3].id); }
    for (const id of ['quirk', ...Object.values(WORK).flat().map(q => q.id), ...COMMON.map(q => q.id), ...TRICK.map(q => q.id)]) {
      const a = C.answer(c, id); lines(a.lines, `${c.archetype}/${c.facts.quirk}/${id}`);
      if (a.clue) { str(a.clue.text, 70, id); assert.equal(typeof a.clue.good, 'boolean'); }
    }
    for (const v of V) {
      lines(C.testIntro(c, v), v); for (const s of [0.1, 0.5, 0.9]) lines(C.testReaction(c, v, s), v + s);
      check(C.decide(c, { type: 'hire', vacancy: v }, st), c);
    }
    check(C.decide(c, { type: 'reject' }, st), c); check(C.decide(c, { type: 'accuse' }, st), c);
  }
  function check(r, c) {
    lines(r.lines, `decide ${c.archetype}/${c.facts.quirk}`); assert.ok(Number.isInteger(r.score) && r.score >= -2 && r.score <= 3); str(r.verdict, 70, 'verdict');
    for (const m of r.mails) { mail(m, 'decide'); longest.n = Math.max(longest.n, m.body.length); } for (const k of ['sticks', 'order', 'mood']) assert.ok(Number.isFinite(r.effects[k]));
  }
  assert.ok(video / made > 0.33 && video / made < 0.47, `видео ${video / made}`); assert.ok(hidden > 50);
});

test('детерминизм по зерну и чистота ответов', () => {
  for (let s = 0; s < 200; s++) {
    const go = () => { const r = makeRng(s), st = C.startState(r, 'm'); return [0, 1, 2, 3, 4, 5, 6].map(i => { const c = C.makeCandidate(r, { day: 1, index: i, state: st }); return [c, C.answer(c, 'tea'), C.answer(c, 'tea'), C.decide(c, { type: 'reject' }, st)]; }); };
    assert.deepEqual(go(), go());
    const bare = () => { const r = makeRng(s); return [0, 1, 2].map(i => C.makeCandidate(r, { day: 1, index: i })); }; assert.deepEqual(bare(), bare());
  }
  const r = makeRng(5), st = C.startState(r, 'f'), a = C.makeCandidate(r, { index: 2, state: st }); assert.deepEqual(C.makeCandidate(r, { index: 2, state: st }), a);
  JSON.parse(JSON.stringify(st));
});

test('смены: без повторов, 1–2 лазутчика, концовки, события, письма', () => {
  const ends = new Set(), evs = new Set(), ambient = new Set();
  let prev = null;
  for (let s = 0; s < 1500; s++) {
    const rng = makeRng(s + 90001), st = C.startState(rng, s % 2 ? 'f' : 'm', s % 20 ? prev : null), seen = [], spoken = new Set(), policy = s % 9; let spies = 0;
    for (const m of C.introMails(st)) mail(m, 'intro');
    for (let i = 0; i < C.SHIFT; i++) {
      const c = C.makeCandidate(rng, { day: st.day, index: i, state: st }); seen.push(c); spies += c.spy;
      for (const l of [...c.arrival, ...c.greeting, ...c.idle]) { assert.ok(!spoken.has(l.text), `повтор в смене: ${l.text}`); spoken.add(l.text); }
      const best = V.reduce((a, b) => (c.stats[a] >= c.stats[b] ? a : b)), worst = V.reduce((a, b) => (c.stats[a] <= c.stats[b] ? a : b));
      const d = [{ type: 'hire', vacancy: best }, c.spy ? { type: 'reject' } : { type: 'hire', vacancy: best }, { type: 'reject' }, { type: 'hire', vacancy: worst }, { type: 'hire', vacancy: 'taster' }, { type: 'accuse' },
        c.spy ? { type: 'hire', vacancy: worst } : { type: 'reject' }, rng.chance(0.5) ? { type: 'hire', vacancy: c.applied } : { type: 'reject' }, i % 2 ? { type: 'hire', vacancy: best } : { type: 'reject' }][policy];
      const before = JSON.stringify(st), res = C.decide(c, d, st); assert.equal(JSON.stringify(st), before, 'decide меняет state');
      C.applyDecision(st, c, d, res);
      const e = C.eventFor(rng, st); if (e) { evs.add(e.id); str(e.title, 40, e.id); lines(e.lines, e.id); if (e.sound) assert.ok(SOUNDS.includes(e.sound), e.sound); if (e.mail) mail(e.mail, e.id); }
      const m = C.ambientMail(rng, st); if (m) { ambient.add(m.id); mail(m, m.id); }
    }
    assert.ok(spies >= 1 && spies <= 2, `лазутчиков ${spies}`);
    for (const k of ['archetype', 'trait']) assert.equal(new Set(seen.map(c => c[k])).size, 7, k);
    assert.equal(new Set(seen.map(c => c.facts.quirk)).size, 7);
    const rep = C.dayReport(st); ends.add(rep.id); str(rep.title, 40, 'итог'); str(rep.rank, 60, 'ранг'); rep.paragraphs.forEach(p => str(p, 600, 'газета')); rep.stats.forEach(x => { str(x.label, 40, 'стат'); str(x.value, 30, 'стат'); });
    prev = st;
  }
  assert.deepEqual(ENDINGS.map(e => e.id).filter(x => !ends.has(x)), []); assert.deepEqual(EVENTS.map(e => e.id).filter(x => !evs.has(x)), []); assert.equal(ambient.size, MAILS.length);
});

test('объём и склонение', () => {
  assert.ok(MAILS.length >= 25 && EVENTS.length >= 15 && ENDINGS.length >= 6 && QUIRKS.length >= 35);
  assert.ok(Object.values(WORK).flat().length + COMMON.length + TRICK.length >= 18); assert.equal(ARCH_IDS.length, 16);
  assert.deepEqual(['Пётр', 'Аркадий', 'Игорь', 'Лидия', 'Ольга', 'Лев', 'Андреевич', 'Андреевна'].map(n => declName(n)[4]), ['Петром', 'Аркадием', 'Игорем', 'Лидией', 'Ольгой', 'Львом', 'Андреевичем', 'Андреевной']);
  assert.deepEqual([declSurname('Утюгов', 'f')[3], declSurname('Утюгов', 'm')[4], declSurname('Заречный', 'm')[1], declSurname('Заварский', 'm')[4], declSurname('Заречный', 'f')[3]], ['Утюгову', 'Утюговым', 'Заречного', 'Заварским', 'Заречную']);
  assert.deepEqual([1, 2, 5, 11, 21, 112].map(n => C.plural(n, 'а', 'б', 'в')), ['а', 'б', 'в', 'в', 'а', 'в']);
});

test('исходники: файлы невелики, без lookbehind', () => {
  for (const f of readdirSync(new URL('../src/content/', import.meta.url))) { const s = readFileSync(new URL('../src/content/' + f, import.meta.url), 'utf8'); assert.ok(s.split('\n').length <= 600 && !s.includes('(?<'), f); }
});
