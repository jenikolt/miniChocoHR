// Рабочие предметы: ноутбук, телефон, лампа, штампы, табличка, личные дела, календарь, звонок, ручки.
import * as THREE from 'three';
import { box, canvasMat, canvasTex, card, cyl, dynamic, group, mesh, sphere, tube } from '../core/kit.js';
import { model } from '../core/models.js';
import { mat } from './mats.js';
import { print, printBand, printBox, printDisc } from './desk-print.js';
import { dyn, picker, softTexture } from './desk-util.js';

const DELA = '"Dela Gothic One", sans-serif', GOLOS = '"Golos Text", sans-serif', HAND = 'Caveat, cursive';

export function buildLaptop({ root }) {
  const g = group({ pos: [-0.45, 0, -0.47], rot: [0, 0.25, 0], parent: root }); g.add(model('laptop_base'));
  const lid = group({ pos: [0, 0.018, -0.118], rot: [-0.314, 0, 0], parent: g }); lid.add(model('laptop_lid'));
  const screen = dynamic(card(0.325, 0.2, new THREE.MeshBasicMaterial({ color: '#16202a' }), { pos: [0, 0.122, 0.0075], parent: lid, receive: false, name: 'laptop-screen' }));
  print('sticky', 0.042, 0.042, { pos: [-0.142, 0.0214, 0.092], rot: [-Math.PI / 2, 0, 0.12], parent: g });
  const haloMat = new THREE.MeshBasicMaterial({ map: softTexture(), color: 0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const halo = dynamic(card(0.52, 0.42, haloMat, { pos: [0, 0.024, 0.05], rot: [-Math.PI / 2, 0, 0], parent: g, receive: false })); halo.visible = false;
  let on = false, k = 0; const warm = new THREE.Color('#ffb24a');
  return {
    laptop: { screen, glow(v) { on = !!v; } },
    update(dt, t) { k += ((on ? 1 : 0) - k) * Math.min(1, dt * 5); halo.visible = k > 0.01; if (halo.visible) haloMat.color.copy(warm).multiplyScalar(k * (0.11 + 0.08 * Math.sin(t * 5))); },
  };
}

export function buildPhone({ root, add, rng }) {
  const g = group({ pos: [0.74, 0, -0.32], rot: [0, -0.2, 0], parent: root }), body = model('desk_phone'); g.add(body);
  const own = body.getObjectByName('dial'), dial = own ? dyn(own, false) : dynamic(group({ pos: [0, 0.122, 0.03], rot: [-Math.PI / 2, 0, 0], parent: g }));
  const axis = 'z'; if (!own) printDisc('dial', 0.055, { parent: dial });
  const rest = new THREE.Vector3(0, 0.1, -0.055), hs = group({ pos: rest.toArray(), parent: g }); hs.add(model('phone_handset')); dyn(hs);
  // Витой шнур: пружина единичной длины вдоль Z, растягивается между корпусом и трубкой
  const pts = []; for (let i = 0; i <= 150; i++) { const a = i / 150 * Math.PI * 2 * 15; pts.push([Math.cos(a) * 0.0055, Math.sin(a) * 0.0055, i / 150]); }
  const cord = dynamic(tube(pts, 0.0017, mat('plastic_black'), { steps: 200, seg: 3, parent: g, cast: false })), A = new THREE.Vector3(-0.1, 0.02, 0.01), Bv = new THREE.Vector3(), w = new THREE.Vector3();
  const pull = () => { Bv.set(-0.095, 0.012, 0.012).applyEuler(hs.rotation).add(hs.position); cord.position.copy(A); cord.lookAt(g.localToWorld(w.copy(Bv))); cord.scale.z = A.distanceTo(Bv); };
  root.updateMatrixWorld(true); pull();
  let ringing = false, tick = 0;
  const calls = picker(rng, [
    'Цех топлёного шоколада: «У нас всё под контролем. Пришлите спасательный круг».', 'Гудок. Очень правый, ровный гудок.', 'Ошиблись номером. Спрашивали завод левых палочек. Я не [поддался|поддалась].',
    'Бухгалтерия просит не считать съеденные образцы. Совсем не считать.', 'Автоответчик: «Вы восьмой в очереди. Седьмой уже растаял».', 'Мама спрашивает, ем ли я нормально. [Сказал|Сказала], что ем на работе.',
  ]), dials = picker(rng, ['[Набрал|Набрала] ноль. На том конце тоже никого.', 'Диск крутится только вправо. Завод гордится.', '[Набирал|Набирала] столовую, [попал|попала] в вафельный. Обед состоялся.', 'Если набрать 7-7-7, приедет вафля. Проверено один раз.', 'Крутить диск успокаивает. Пункт 4 инструкции по стрессу.']);
  const stop = () => { ringing = false; hs.position.copy(rest); hs.rotation.set(0, 0, 0); pull(); };
  add('phone', 'Снять трубку', [0.23, 0.07, 0.09], [0, 0.085, -0.055], async ctx => {
    const was = ringing; stop(); ctx.audio.play('pickup'); ctx.emit('phone', { answered: was });
    const move = (a, b) => k => { hs.position.set(rest.x - 0.4 * (a + (b - a) * k), rest.y + 0.33 * (a + (b - a) * k), rest.z + 0.42 * (a + (b - a) * k)); hs.rotation.set(0.5 * (a + (b - a) * k), 0.5 * (a + (b - a) * k), -1.1 * (a + (b - a) * k)); pull(); };
    await ctx.tween(0.5, move(0, 1)); if (!was) ctx.say(calls()); await ctx.wait(was ? 0.9 : 2.1); await ctx.tween(0.45, move(1, 0)); stop(); ctx.audio.play('hangup');
  }, g);
  add('dial', 'Покрутить диск', [0.12, 0.06, 0.1], [0, 0.05, 0.05], async ctx => { ctx.audio.play('tick'); const a0 = dial.rotation[axis], n = 1.4 + rng.next() * 2.6; await ctx.tween(0.45, k => { dial.rotation[axis] = a0 - n * k; }); ctx.audio.play('tick', { rate: 0.8 }); ctx.say(dials()); await ctx.tween(0.8, k => { dial.rotation[axis] = a0 - n * (1 - k); }, ctx.ease.linear); ctx.audio.play('click'); }, g);
  return {
    ringPhone(ctx) { ringing = true; tick = 0; return { stop: () => { if (ringing) stop(); } }; },
    update(dt, t, ctx) {
      if (!ringing) return; if (tick <= 0) { ctx.audio.play('ringPhone'); tick = 2.4; } tick -= dt;
      const on = tick > 1.1 ? 1 : 0; hs.position.y = rest.y + on * (0.006 + 0.005 * Math.abs(Math.sin(t * 38))); hs.rotation.z = on * 0.07 * Math.sin(t * 46); hs.rotation.y = on * 0.04 * Math.sin(t * 31); pull();
    },
  };
}

export function buildLamp({ root, add, rng }) {
  const g = group({ pos: [-0.82, 0, -0.72], rot: [0, 0.75, 0], parent: root }), lamp = model('desk_lamp'); g.add(lamp);
  const bulb = lamp.getObjectByName('bulb'), at = new THREE.Vector3(0, 0.33, 0.05); if (bulb) { root.updateMatrixWorld(true); bulb.getWorldPosition(at); g.worldToLocal(at); }
  const glowMat = new THREE.MeshBasicMaterial({ map: softTexture(), color: '#ffcf87', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const spot = dynamic(card(0.5, 0.42, glowMat, { pos: [at.x, 0.003, at.z + 0.04], rot: [-Math.PI / 2, 0, 0], parent: g, receive: false })); glowMat.color.multiplyScalar(0.35);
  const says = picker(rng, ['Щёлк. Экономия электроэнергии: 0,0002 рубля.', 'Лампа проверяет кандидатов на просвет.', 'Свет мягкий, как карамель при 38 градусах.', 'Щёлк-щёлк. Начальник говорит, что лампа не игрушка. Начальник не щёлкал.', 'В темноте левую палочку от правой не отличить. Опасно.']);
  let on = true;
  add('lamp', 'Щёлкнуть лампой', [0.2, 0.42, 0.2], [0, 0, 0], async ctx => { on = !on; spot.visible = on; ctx.audio.play('lampSwitch'); ctx.emit('lamp', on); ctx.say(says()); await ctx.wait(0.25); }, g);
  return { spot };
}

export function buildStamps({ root, add, rng }) {
  const out = {}, says = { approve: picker(rng, ['Штамп «ПРИНЯТ». Зелёный, как надежда отдела кадров.', 'Рука сама тянется принимать. Держу её другой рукой.', 'Перед печатью подышать на штамп. ГОСТ требует.']), reject: picker(rng, ['Штамп «НЕ НАШ». Самый занятый сотрудник отдела.', 'Красные чернила кончаются первыми. Статистика.', '«Не наш» — не обидно. Просто он где-то чей-то.']) };
  for (const [key, x, plate, ink, label] of [['approve', 0.4, 'ok', 'inkOk', 'Штамп «ПРИНЯТ»'], ['reject', 0.49, 'no', 'inkNo', 'Штамп «НЕ НАШ»']]) {
    box(0.084, 0.012, 0.078, mat('metal_dark'), { r: 0.005, pos: [x, 0.006, -0.42], parent: root }); print(ink, 0.072, 0.066, { pos: [x, 0.0126, -0.42], rot: [-Math.PI / 2, 0, 0], parent: root });
    const s = group({ rot: [-0.95, 0, 0], pos: [x, 0.0125, -0.367], parent: root }); box(0.084, 0.031, 0.005, mat('wood_dark'), { r: 0.002, parent: s }); print(plate, 0.08, 0.026, { pos: [0, 0, 0.0028], parent: s });
    const st = group({ pos: [x, 0.013, -0.42], parent: root, name: 'stamp-' + key }); st.add(model('stamp')); box(0.02, 0.009, 0.002, mat(key === 'approve' ? 'leaf' : 'plastic_red'), { r: 0.0008, pos: [0, 0.0115, 0.0278], parent: st }); dyn(st); out[key] = st;
    add('stamp-' + key, label, [0.08, 0.12, 0.08], [x, 0.01, -0.42], async ctx => {
      const p = st.position, y = p.y; if (Math.abs(y - 0.013) > 0.002) return; // ведущий сейчас им ставит печать
      ctx.audio.play('squeak'); ctx.say(says[key]()); await ctx.tween(0.22, k => { p.y = 0.013 + 0.05 * k; st.rotation.z = 0.2 * k; }, ctx.ease.out); await ctx.tween(0.16, k => { p.y = 0.013 + 0.05 * (1 - k); st.rotation.z = 0.2 * (1 - k); }, ctx.ease.in); ctx.audio.play('click');
    });
  }
  return out;
}

export function buildNameplate({ root, add, rng }) {
  const g = group({ pos: [-0.1, 0, -0.872], parent: root }), T = 0.42; let text = 'Отдел кадров';
  const m = canvasMat(512, 128, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f0cd7c'); q.addColorStop(0.5, '#dba848'); q.addColorStop(1, '#b9832c'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = '#6b3d16'; c.lineWidth = 4; c.strokeRect(9, 9, w - 18, h - 18);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#35190e'; let s = 54; do c.font = `${s}px ${DELA}`; while (c.measureText(text).width > w - 50 && --s > 16); c.fillText(text, w / 2, h * 0.45); c.font = `600 21px ${GOLOS}`; c.fillText('ведущий специалист по правоте', w / 2, h * 0.8);
  }, { roughness: 0.4 });
  box(0.2, 0.012, 0.046, mat('wood_dark'), { r: 0.004, pos: [0, 0.006, 0], parent: g });
  // Две грани домиком: одинаковая надпись видна и посетителю, и кадровику
  for (const s of [-1, 1]) { const f = group({ pos: [0, 0.033, s * 0.0105], rot: [0, s < 0 ? Math.PI : 0, 0], parent: g }); f.rotation.order = 'YXZ'; f.rotation.x = -T; box(0.194, 0.048, 0.003, mat('brass'), { r: 0.001, parent: f }); card(0.186, 0.0425, m, { pos: [0, 0, 0.0018], parent: f }); }
  const says = picker(rng, ['Это я. По документам, по крайней мере.', 'Табличку отлили из первой бракованной партии фольги.', 'Протёр рукавом. Авторитет заблестел.', 'Посетитель видит моё имя. Я вижу посетителя. Силы неравны.']);
  add('nameplate', 'Протереть табличку', [0.2, 0.06, 0.05], [-0.1, 0, -0.872], async ctx => { ctx.audio.play('squeak'); ctx.say(says()); await ctx.wait(0.5); });
  return { setNameplate(t) { text = String(t || 'Отдел кадров'); m.map.redraw(); } };
}

export function buildDossiers({ root, add, rng }) {
  const g = group({ pos: [-0.79, 0, -0.215], rot: [0, 0.22, 0], parent: root }), W = 0.215, D = 0.29; let y = 0;
  for (const [m, a, dx] of [['cardboard', 0.07, 0.004], ['fabric_mint', -0.06, -0.006], ['cardboard', 0.03, 0.003], ['leather', -0.02, 0]]) { const f = group({ pos: [dx, y, 0], rot: [0, a, 0], parent: g }); box(W, 0.002, D, mat(m), { r: 0, pos: [0, 0.001, 0], parent: f }); box(W - 0.012, 0.009, D - 0.01, mat('paper'), { r: 0, pos: [0.002, 0.0065, 0], parent: f, cast: false }); if (m !== 'leather') box(W, 0.002, D, mat(m), { r: 0, pos: [0, 0.012, 0], parent: f }); box(0.002, 0.013, D, mat(m), { r: 0, pos: [-W / 2, 0.0065, 0], parent: f }); y += 0.0132; }
  y -= 0.0022; print('dossier', W - 0.014, D - 0.014, { pos: [0.002, y + 0.0005, 0], rot: [-Math.PI / 2, 0, -0.02], parent: g });
  const cover = group({ pos: [-W / 2, y + 0.0015, 0], rot: [0, -0.02, 0], parent: g }), hinge = group({ parent: cover }); printBox('cover', W, 0.002, D, { pos: [W / 2, 0, 0], parent: hinge }); dyn(hinge);
  const says = picker(rng, [
    'Дело Крошкина. Увлечения: еда. Опыт: еда. Слабые стороны: не нашёл, доел.', 'В графе «кем видите себя через пять лет» написано: «сытым».', 'Приложение 3: отпечаток правой ладони в шоколаде.', 'Справка: «Леворукость не обнаружена. Искали левой рукой».', 'Между страниц крошки. Улика или перекус?', 'Выговор за опоздание. Объяснительная: «прилип к полу».',
  ]);
  add('dossier', 'Полистать личные дела', [W, 0.06, D], [0, 0, 0], async ctx => { ctx.audio.play('paper'); await ctx.to(hinge.rotation, { z: 2.0 }, 0.5); ctx.say(says()); await ctx.wait(1.7); await ctx.to(hinge.rotation, { z: 0 }, 0.4, ctx.ease.in); ctx.audio.play('paperSlide'); }, g);
}

const DAYS = [['23', 'День правой руки', 'поздравить обе'], ['32', 'Лишний рабочий день', 'приказ директора'], ['7', 'День тишины', 'хрустеть в подушку'], ['14', 'Переучёт вафель', 'опять не сошлось'], ['1', 'Аванс', 'выдаётся крошками'], ['29', 'Субботник в среду', 'явка с тряпкой'], ['13', 'Пятница', 'палочки не ломать'], ['40', 'Дедлайн', 'уже прошёл, поздно']];
export function buildCalendar({ root, add, rng }) {
  const g = group({ pos: [-0.19, 0, -0.7], rot: [0, 0.16, 0], parent: root }), W = 0.112, H = 0.094, tilt = -0.42; let i = 0;
  const page = n => (c, w, h) => { const [num, a, b] = DAYS[n % DAYS.length]; c.fillStyle = '#f8f1e0'; c.fillRect(0, 0, w, h); c.fillStyle = '#c5281f'; c.fillRect(0, 0, w, 40); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff3d6'; c.font = `20px ${DELA}`; c.fillText('ПРАВАБРЬ', w / 2, 25); c.fillStyle = '#35190e'; c.font = `84px ${DELA}`; c.fillText(num, w / 2, 98); c.font = `600 22px ${GOLOS}`; c.fillText(a, w / 2, 158); c.fillStyle = '#27408b'; c.font = `600 27px ${HAND}`; c.fillText(b, w / 2, 188); };
  const mk = () => new THREE.MeshStandardMaterial({ map: canvasTex(256, 212, page(0)), roughness: 0.9, side: THREE.DoubleSide }), under = mk(), top = mk();
  for (const s of [1, -1]) { const f = group({ pos: [0, 0.052, s * 0.022], parent: g }); f.rotation.x = tilt * s; box(W + 0.012, 0.108, 0.003, mat('leather'), { r: 0.001, parent: f }); if (s > 0) dynamic(card(W, H, under, { pos: [0, -0.002, 0.0024], parent: f })); }
  for (let k = 0; k < 7; k++) mesh(new THREE.TorusGeometry(0.006, 0.0011, 5, 12), mat('chrome'), { pos: [(k - 3) * 0.016, 0.101, 0], rot: [0, Math.PI / 2, 0], parent: g, cast: false });
  const piv = dynamic(group({ pos: [0, 0.1, 0.004], parent: g })); card(W, H, top, { pos: [0, -H / 2 - 0.003, 0.0026], parent: piv }); piv.visible = false;
  const says = picker(rng, ['Время летит. Конвейер летит быстрее.', 'Месяц правабрь. В нём нет левых дней.', 'Оторвать бы ещё листок, и сразу зарплата.', 'Сегодня по плану нанимать. Завтра по плану жалеть.', 'Календарь прошлогодний, но смелый.']);
  add('calendar', 'Перевернуть календарь', [0.12, 0.11, 0.06], [0, 0, 0.01], async ctx => {
    top.map.redraw(page(i)); piv.rotation.x = tilt; piv.visible = true; under.map.redraw(page(++i)); ctx.audio.play('paper'); await ctx.to(piv.rotation, { x: tilt - 2.45 }, 0.55); piv.visible = false; ctx.say(rng.chance(0.4) ? `${DAYS[i % DAYS.length][0]} правабря. ${DAYS[i % DAYS.length][1]}: ${DAYS[i % DAYS.length][2]}.` : says());
  }, g);
}

export function buildBell({ root, add, rng }) {
  const g = group({ pos: [0.3, 0, -0.545], parent: root }); cyl(0.036, 0.039, 0.009, mat('wood_dark'), { pos: [0, 0.0045, 0], parent: g });
  const dome = sphere(0.031, mat('brass'), { seg: 28, rings: 12, pos: [0, 0.011, 0], scale: [1, 0.86, 1], parent: g }); dome.geometry = new THREE.SphereGeometry(0.031, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const btn = group({ pos: [0, 0.037, 0], parent: g }); cyl(0.0028, 0.0028, 0.012, mat('plastic_red'), { seg: 10, pos: [0, 0.004, 0], parent: btn }); sphere(0.0085, mat('plastic_red'), { seg: 16, rings: 10, scale: [1, 0.6, 1], pos: [0, 0.012, 0], parent: btn }); dyn(btn, false);
  print('bell', 0.066, 0.0225, { pos: [0, 0.0125, 0.047], rot: [-0.75, 0, 0], parent: g }); box(0.069, 0.025, 0.003, mat('wood_dark'), { r: 0.001, pos: [0, 0.0108, 0.0455], rot: [-0.75, 0, 0], parent: g });
  const says = picker(rng, ['Дзынь! В цеху кто-то обрадовался: решил, что обед.', 'Звонок для вызова следующего. Предыдущий тоже вздрагивает.', 'Дзынь. Просто [проверил|проверила], что я здесь [главный|главная].', 'Нота «ля». Правая «ля».']);
  add('bell', 'Позвонить', [0.08, 0.07, 0.09], [0, 0, 0.01], async ctx => { await ctx.to(btn.position, { y: 0.031 }, 0.06); ctx.audio.play('ding'); ctx.emit('bell'); ctx.say(says()); await ctx.to(btn.position, { y: 0.037 }, 0.35, ctx.ease.elastic); }, g);
}

export function buildPens({ root, add, rng }) {
  const g = group({ pos: [0.445, 0, -0.565], parent: root }); mesh(new THREE.CylinderGeometry(0.031, 0.028, 0.082, 26, 1, true), mat('wood_dark'), { pos: [0, 0.041, 0], parent: g }); cyl(0.0285, 0.0285, 0.006, mat('wood_dark'), { pos: [0, 0.003, 0], parent: g }); cyl(0.0295, 0.0295, 0.001, mat('choco_dark'), { pos: [0, 0.07, 0], parent: g, cast: false });
  mesh(new THREE.TorusGeometry(0.0305, 0.0022, 8, 26), mat('brass'), { pos: [0, 0.082, 0], rot: [Math.PI / 2, 0, 0], parent: g }); printBand('pens', 0.0314, 0.0292, 0.055, 2.6, { pos: [0, 0.042, 0], parent: g });
  const pen = (m, tip, x, z, rx, rz, L = 0.13) => { const p = group({ pos: [x, 0.02, z], rot: [rx, 0, rz], parent: g }); cyl(0.0038, 0.0038, L, mat(m), { seg: 8, pos: [0, L / 2, 0], parent: p }); cyl(0.001, 0.0038, 0.013, mat(tip), { seg: 8, pos: [0, L + 0.0065, 0], parent: p }); return p; };
  pen('enamel_mint', 'plastic_black', 0.012, -0.008, -0.1, -0.2); pen('plastic_red', 'plastic_black', -0.013, -0.006, -0.12, 0.2, 0.12); pen('plastic_black', 'brass', 0.004, 0.012, 0.13, -0.06, 0.118);
  const p = pen('caramel', 'choco_dark', -0.004, -0.012, -0.16, 0.05, 0.128); dyn(p, false); const home = p.position.clone();
  const says = picker(rng, ['Ручка правая. Пишет направо, как положено.', 'Карандаш сделал сальто. Квалификация выше моей.', 'Левую ручку изъяли в прошлом квартале.', 'Погрыз карандаш. На вкус как вторник.']);
  add('pens', 'Подбросить карандаш', [0.07, 0.15, 0.07], [0, 0, 0], async ctx => { ctx.audio.play('whoosh'); const a = p.rotation.x; await ctx.tween(0.95, k => { p.position.y = home.y + 0.22 * 4 * k * (1 - k); p.rotation.x = a + Math.PI * 2 * ctx.ease.inOut(k); }, ctx.ease.linear); p.rotation.x = a; p.position.copy(home); ctx.audio.play('click'); ctx.say(says()); }, g);
}
