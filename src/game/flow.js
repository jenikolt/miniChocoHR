// Сценарий смены: письмо → встреча → разговор → тест → штамп → последствия.
import * as THREE from 'three';
import { makeRng } from '../core/rng.js';
import { VACANCIES, ambientMail, answer, applyDecision, dayReport, decide, eventFor, introMails, makeCandidate, questionsFor, startState, testIntro, testReaction } from '../content/index.js';
import { createPerson, createVideoCall, randomLook } from '../people/index.js';
import { portrait } from './paper.js';
import { decisionWindow, mailWindow, reportWindow, resumeWindow, testWindow } from '../ui/windows.js';

export const SHIFT = 7, MAX_Q = 3;
// Прошлая смена хранится, чтобы письма и странности меньше повторялись
const PREV = 'chocohr-prev', loadPrev = () => { try { return JSON.parse(localStorage.getItem(PREV)); } catch { return null; } };
const savePrev = S => { try { localStorage.setItem(PREV, JSON.stringify({ day: S.day, deck: S.deck, seen: S.seen })); } catch { /* не важно */ } };
const PATH_IN = [[1.45, -4.2], [1.05, -2.6], [0.5, -1.75]], PATH_OUT = [[0.5, -1.75], [1.05, -2.6], [1.45, -4.2], [1.45, -5.2]];

export function createFlow(ctx, W, ui) {
  const { stage, audio, wait } = ctx, rng = makeRng(ctx.seed); let S = null, cur = null, invite = null, stepT = 0;
  const lookFrom = (person, up = 0) => { const v = new THREE.Vector3(); return () => { person.headAnchor.getWorldPosition(v); v.y += up; return stage.project(v); }; };
  const screenTop = new THREE.Vector3(), laptopAnchor = () => { W.desk.laptop.screen.getWorldPosition(screenTop); screenTop.y += 0.085; return stage.project(screenTop); };

  // ——— Почта
  const badge = () => { const n = S.mails.filter(m => !m.read).length; W.btnMail.textContent = n ? `Почта ${n}` : 'Почта'; W.btnMail.classList.toggle('alert', n > 0); W.screen.mail(S.mails); };
  function addMail(m, quiet) { if (!m) return; S.mails.unshift({ ...m, read: false }); if (!quiet) audio.play('mail'); badge(); mailPaint?.(); return S.mails[0]; }
  let mailPaint = null, mailOpen = null;
  function openMail() {
    if (mailOpen || !S) return mailOpen; const back = stage.view; if (back === 'main') stage.setView('laptop', 0.6); audio.play('click'); W.player.type(0.8);
    mailOpen = ui.overlay('ov-mail', (box, close) => { mailPaint = mailWindow(ui, box, S, { onRead: badge, onReply: (m, r) => { audio.play('typing'); if (r.response) ctx.wait(3.5).then(() => addMail(r.response)); }, onInvite: invite && { mail: invite.mail, run: () => { close(); invite.run(); } } }).paint; }, { onClose() { mailOpen = mailPaint = null; if (stage.view === 'laptop' && back === 'main') stage.setView('main', 0.6); } });
    return mailOpen;
  }
  function openResume() { if (!cur?.delivered || ui.overlayOpen) return; audio.play('paper'); W.player.reach('r', [0.2, 0.8, -0.24], { pose: 'flat', yaw: 0.2 }).then(() => W.player.rest('r')); return ui.overlay('ov-resume', box => resumeWindow(box, cur.c, cur.photo, cur.mark)); }

  // ——— Реплики
  async function sayLines(lines) {
    for (const l of lines ?? []) {
      if (!l?.text) continue; const p = cur?.person;
      if (l.who === 'me') { await ui.speak(l, { name: W.player.name, kind: 'me' }); continue; } if (l.who === 'sys' || !p) { await ui.speak(l, { kind: 'sys' }); continue; }
      if (l.mood) p.mood(l.mood); if (l.gesture) p.gesture(l.gesture); p.talk(true); ui.onSpeechEnd = () => p.talk(false);
      await ui.speak(l, { name: cur.c.name, voice: cur.c.voice, anchorFn: cur.video ? laptopAnchor : cur.anchor }); p.talk(false);
    }
    ui.hideBubble();
  }
  const choose = (o, t) => ui.choose(o, t);

  // ——— Появление кандидата
  async function enterByDoor(X) {
    const { person } = X; W.room.door.knock(); await stage.setView('door', 0.8); W.btnRes.disabled = true;
    await choose([{ id: 'in', label: 'Войдите!', kind: 'main' }], 'Стучат'); person.group.position.set(1.45, 0, -5); person.group.rotation.y = 0; ctx.scene.add(person.group); X.live = true;
    await W.room.door.open(); X.walking = true; person.lookAt(stage.camera.position); await person.walk(PATH_IN); X.walking = false; W.room.door.close(); stage.setView('main', 1); await person.sit(W.room.seatAnchor); audio.play('chair');
    await sayLines(X.c.arrival); await person.gesture('giveResume'); const from = person.handAnchor.getWorldPosition(new THREE.Vector3()); await W.paper.deliver(from, 0.45);
  }
  async function enterByVideo(X) {
    W.screen.ring(X.c.name); W.desk.laptop.glow?.(true); const ring = { on: true }; (async () => { while (ring.on) { audio.play('ringVideo'); await wait(2.4); } })(); await stage.setView('laptop', 0.8);
    await choose([{ id: 'in', label: 'Ответить', kind: 'main' }]); ring.on = false; audio.play('pickup'); W.player.type(0.3);
    X.call = createVideoCall(ctx, X.person, { bg: X.c.videoBg, name: X.c.name, glitch: rng.chance(0.35) ? 0.5 : 0 }); X.call.start(); X.live = true; W.screen.call(X.call.texture); X.person.lookAt(null); await wait(0.5); await sayLines(X.c.arrival);
    audio.play('printer'); await wait(0.7); await W.paper.deliver(new THREE.Vector3(1.05, 0.85, -0.45), 0.8);
  }
  async function leave(X) {
    ui.hideBubble(); W.btnRes.disabled = true; X.delivered = false; W.tests.clear();
    if (X.video) { audio.play('hangup'); X.call.stop(); W.screen.idle(); W.desk.laptop.glow?.(false); W.paper.takeAway(); await stage.setView('main', 0.8); }
    else { stage.setView('main', 0.5); W.paper.takeAway(); X.person.lookAt(null); await X.person.stand(); audio.play('chair'); W.room.door.open(); X.walking = true; await X.person.walk(PATH_OUT); X.walking = false; W.room.door.close(); }
    X.person.dispose(); if (X.call?.dispose) X.call.dispose();
  }

  // ——— Собеседование
  async function interview(X) {
    const { c } = X, asked = [], base = X.video ? 'laptop' : 'main'; let tested = false; await sayLines(c.greeting); let quietSince = 0;
    for (;;) {
      const left = MAX_Q - asked.length, qs = left > 0 ? questionsFor(c, asked) : [], idle = c.idle?.length && quietSince === 0 && rng.chance(0.3) ? rng.pick(c.idle) : null; quietSince++;
      if (idle && asked.length) await sayLines([idle]);
      const id = await choose([...qs.map(q => ({ id: 'q:' + q.id, label: q.label })), { id: 'resume', label: 'Резюме', kind: 'quiet' }, { id: 'test', label: tested ? 'Проверен' : 'Проверка', kind: 'quiet', disabled: tested }, { id: 'end', label: 'Решение', kind: qs.length ? 'quiet' : 'main' }], left > 0 ? `Вопросов осталось: ${left}` : 'Вопросы закончились');
      if (id === 'resume') { await openResume(); continue; }
      if (id === 'test') {
        const v = await ui.overlay('ov-dec', (b, close) => testWindow(b, VACANCIES, c.applied, S.need, close)); if (!v) continue; tested = true; await sayLines(testIntro(c, v)); await stage.setView('tray', 0.7);
        const score = Math.min(1, Math.max(0, c.stats[v] + rng.float(-0.08, 0.08))), r = await W.tests.run(v, score); ui.say(r.caption); X.tested = { vacancy: v, caption: r.caption, score }; X.clues.push({ good: score >= 0.6, text: r.caption }); await wait(1); stage.setView(base, 0.7); await sayLines(testReaction(c, v, score)); W.tests.clear(); continue;
      }
      if (id === 'end') { const d = await ui.overlay('ov-dec', (b, close) => decisionWindow(b, c, X.clues, VACANCIES, X.tested, S.need, close)); if (d) return d; continue; }
      const q = id.slice(2); asked.push(q); await sayLines([{ who: 'me', text: qs.find(x => x.id === q).label }]); const a = answer(c, q); await sayLines(a.lines); if (a.clue) { if (!X.clues.some(k => k.text === a.clue.text)) X.clues.push(a.clue); audio.play('tick'); }
    }
  }
  async function verdict(X, d) {
    const { c } = X, ok = d.type === 'hire', st = W.desk.stamps[ok ? 'approve' : 'reject']; await stage.setView('desk', 0.6); const target = W.paper.home.clone().add(new THREE.Vector3(0.02, 0.004, 0.04));
    await W.player.stamp(st, target, () => { X.mark = ok; W.paper.stamp(ok); audio.play(ok ? 'stampOk' : 'stampNo'); }); await wait(0.35); await stage.setView(X.video ? 'laptop' : 'main', 0.6);
    const r = decide(c, d, S); applyDecision(S, c, d, r); S.log.push({ name: c.name, hired: ok, vacancy: d.vacancy, verdict: r.verdict, spy: c.spy }); S.marks[X.index] = ok ? 'yes' : 'no'; ui.setDots(S.marks);
    W.decor.onEvent(ok ? 'hire' : 'reject', { name: c.name, photo: X.photo, vacancy: d.vacancy, sex: c.sex }); if (c.spy && !ok) W.decor.onEvent('spy', { name: c.name }); if (ok) { W.factory.setMood?.(c.spy ? 'alarm' : 'party'); wait(9).then(() => W.factory.setMood?.('norm')); }
    await sayLines(r.lines); for (const m of r.mails ?? []) S.later.push({ m, at: X.index + (m.after ?? 0) });
  }

  async function candidate(i) {
    const c = makeCandidate(rng, { day: S.day, index: i, state: S, channel: ctx.channel }); const m = addMail(c.mail), X = { c, index: i, clues: [], video: c.channel === 'video' }; S.marks[i] = 'now'; ui.setDots(S.marks); ui.setWho(`Кандидат ${i + 1} из ${SHIFT}`); cur = null;
    let ready; const go = new Promise(r => (ready = r)); invite = { mail: m, run: () => { ui.pick('go'); ready(); } };
    for (;;) { const id = await choose([{ id: 'go', label: 'Пригласить', sub: c.name, kind: 'main' }, { id: 'mail', label: 'Прочитать письмо', kind: 'quiet' }], 'Новый отклик'); if (id === 'mail') { await openMail(); continue; } if (id === 'go') break; }
    invite = null; mailOpen?.close(); m.read = true; badge(); X.person = createPerson(ctx, randomLook(makeRng(c.seed), { sex: c.sex, age: c.age, archetype: c.archetype })); X.anchor = lookFrom(X.person); if (c.mood) X.person.mood(c.mood); X.photo = portrait(stage, X.person); W.paper.set(c, X.photo); cur = X; void go;
    if (X.video) await enterByVideo(X); else await enterByDoor(X); X.delivered = true; W.btnRes.disabled = false; const d = await interview(X); await verdict(X, d); await leave(X); cur = null;
  }
  async function between(i) {
    S.hour = 9 + (i + 1) * (9 / SHIFT); const last = i === SHIFT - 1, due = S.later.filter(x => last || x.at <= i); S.later = S.later.filter(x => !due.includes(x)); due.forEach((x, k) => wait(2 + k * 4).then(() => addMail(x.m))); if (rng.chance(0.55)) { const a = ambientMail(rng, S); if (a) wait(9).then(() => addMail(a)); }
    const e = eventFor(rng, S); if (!e) { await wait(1.2); return; } if (e.sound) audio.play(e.sound); if (e.factoryMood) W.factory.setMood?.(e.factoryMood); await sayLines(e.lines.map(l => ({ who: 'sys', ...l }))); if (e.mail) addMail(e.mail); if (e.factoryMood) wait(5).then(() => W.factory.setMood?.('norm'));
  }
  async function run(sex) {
    S = Object.assign(startState(rng, sex, loadPrev()), { mails: [], log: [], later: [], hour: 9, marks: Array(SHIFT).fill('') }); S.player = { name: W.player.name, sex }; ui.setDots(S.marks); introMails(S).reverse().forEach(m => addMail(m, true)); W.desk.setNameplate?.(W.player.name); await stage.setView('main', 1.6); audio.play('mail');
    for (let i = 0; i < SHIFT; i++) { await candidate(i); await between(i); }
    savePrev(S); await choose([{ id: 'end', label: 'Сдать смену', kind: 'main' }, { id: 'mail', label: 'Дочитать почту', kind: 'quiet' }], '18:00').then(async id => { if (id === 'mail') await openMail(); }); W.decor.onEvent('dayEnd'); audio.music('end'); audio.play('fanfare'); const r = dayReport(S); ui.showHud(false); ui.overlay('ov-paper', box => reportWindow(box, r, S, W.playerPhoto, () => location.reload()), { closable: false });
  }
  return {
    run, openMail, openResume, get state() { return S; }, get current() { return cur; },
    update(dt, t) { if (cur?.live) { cur.person.update(dt, t); cur.call?.update?.(dt); if (cur.walking) { stage.wake(0.2); if ((stepT += dt) > 0.46) { stepT = 0; audio.play('footstep', { gain: 0.8 }); } } } if (S) { S.shown = S.shown == null ? 9 : S.shown + (S.hour - S.shown) * Math.min(1, dt * 0.25); const m = Math.floor(S.shown * 60); if (m !== S.shownM) { S.shownM = m; ui.setClock(S.shown); W.decor.setClock?.(S.shown); const k = (S.shown - 9) / 9; W.room.setDayTime?.(k); W.lights.setDayTime?.(k); } } },
  };
}
