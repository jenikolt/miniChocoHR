// Чтение вслух: node qa/scenes.mjs [зерно] [сколько] — печатает кандидатов сценками.
import { makeRng } from '../src/core/rng.js';
import * as C from '../src/content/index.js';
const seed = +(process.argv[2] ?? 1), n = +(process.argv[3] ?? 6), rng = makeRng(seed), st = C.startState(rng, seed % 2 ? 'f' : 'm');
const show = ls => ls.map(l => `   ${l.who === 'me' ? '— Я' : l.who === 'sys' ? '  *' : '— '} ${l.text}${l.mood || l.gesture ? `  (${[l.mood, l.gesture].filter(Boolean).join(', ')})` : ''}`).join('\n');
const mail = m => `   ✉ [${m.kind}] ${m.from} | ${m.subject}\n     ${m.body.replace(/\n+/g, '\n     ')}`;
C.introMails(st).forEach(m => console.log(mail(m)));
for (let i = 0; i < n; i++) {
  const c = C.makeCandidate(rng, { day: 1, index: i, state: st }), asked = [];
  console.log(`\n=== ${i + 1}. ${c.name}, ${c.age}, ${c.archetype}, ${c.trait}, ${c.channel}/${c.videoBg}, странность ${c.facts.quirk}${c.spy ? ', ЛАЗУТЧИК' : ''}; хочет ${c.applied}, талант ${c.facts.best}`);
  console.log(mail(c.mail).replace('[undefined] ', '')); console.log(show(c.arrival)); console.log(show(c.greeting));
  console.log(`   ▤ ${c.resume.title} [${c.resume.photoCaption}] ${c.resume.stampNote ?? ''}`); for (const s of c.resume.sections) console.log(`     ${s.h}: ${s.items.join(' • ')}`);
  console.log('   … ' + c.idle.map(l => l.text).join(' / '));
  for (let k = 0; k < 3; k++) { const q = rng.pick(C.questionsFor(c, asked)); asked.push(q.id); const a = C.answer(c, q.id); console.log(`   — Я ${q.label}`); console.log(show(a.lines) + (a.clue ? `\n     [${a.clue.good ? '+' : '−'} ${a.clue.text}]` : '')); }
  const v = rng.chance(0.6) ? c.facts.best : c.applied;
  console.log(`   ⚗ ${v}`); console.log(show([...C.testIntro(c, v), ...C.testReaction(c, v, c.stats[v])]));
  const d = rng.chance(c.spy ? 0.25 : 0.65) ? { type: 'hire', vacancy: v } : { type: 'reject' }, res = C.decide(c, d, st);
  console.log(show(res.lines)); console.log(`   ⚖ ${res.score} «${res.verdict}»`); res.mails.forEach(m => console.log(mail(m)));
  C.applyDecision(st, c, d, res);
  const e = C.eventFor(rng, st); if (e) console.log(`   ⚡ ${e.title}\n${show(e.lines)}`);
}
const rep = C.dayReport(st); console.log(`\n### ${rep.title} — ${rep.rank}\n${rep.paragraphs.join('\n')}\n${rep.stats.map(s => `${s.label}: ${s.value}`).join('; ')}`);
