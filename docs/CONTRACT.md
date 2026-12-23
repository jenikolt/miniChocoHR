# ТВИПС: отдел кадров. Контракт модулей

Шуточная 3D-миниатюра от первого лица. Игрок — кадровик завода ПРАВЫХ палочек шоколадного батончика «ТВИПС». Конкурент за забором делает ЛЕВЫЕ палочки. Игрок сидит за столом (видно руки и грудь), на столе ноутбук с почтой. Кандидаты входят в дверь или звонят по видеосвязи, протягивают резюме, что-то говорят. Игрок спрашивает, проводит тест, ставит штамп.

Платформы: Chrome, Safari iOS 15+ (телефон вертикально и горизонтально), открытие `index.html` двойным щелчком. Всё вшито в один JS. Сеть во время игры не используется.

## Стиль
Кондитерский заводской модернизм 1970-х: мягкие скруглённые формы, крупные понятные силуэты, гротеск, как кукольная мультипликация. Не пиксельный, не low-poly, не «белые кубики». Цвета: какао `#35190e`, карамель `#d9902f`, вафля `#e0b169`, сливки `#f0dfbd`, мята `#7fae9b`, красная обёртка `#c5281f`. Свет тёплый. Шрифты (уже подключены, есть кириллица): вывески `Dela Gothic One`, документы `Golos Text` 400/600, рукопись `Caveat` 600.
Юмор: добрый абсурд, канцелярит всерьёз, шутки про правое и левое — только про палочки и руки, НЕ про политику. Без мата, без шуток о национальности, внешности, инвалидности. Весь текст на грамотном русском.
Не использовать реальные бренды.

## Координаты (метры, Y вверх, игрок смотрит в −Z)
```
 z=-4.2 ┌───[ окно в цех x −2.2..0.35 ]──[ ДВЕРЬ x 1.0..1.9 ]─┐  задняя стена, высота 2.9
        │                                                      │
 x=-2.8 │              стул посетителя (0, 0, −1.55)           │ x=2.8
        │      ┌──────────── стол ────────────┐                │
        │      │ x −0.95..0.95, z −0.9..−0.05 │ верх y=0.76    │
        │      └──────────────────────────────┘                │
        │              игрок, глаза (0, 1.3, 0.42)             │
 z=1.4  └──────────────────────────────────────────────────────┘
```
Путь кандидата: коридор (1.45,0,−5.0) → дверь (1.45,0,−4.2) → (1.05,0,−2.6) → (0.5,0,−1.75) → стул (0,0,−1.55), лицом в +Z. Этот путь должен быть свободен от мебели.
Окно в цех: низ y=1.0, верх y=2.35. Проём двери: высота 2.1. За ними — цех и коридор.

Места на столе (центр основания, y=0.76): ноутбук (−0.45, −0.47), место для резюме (0.13, −0.33) размером A4 0.21×0.297 — ОСТАВИТЬ ПУСТЫМ, вместе с зоной рук x −0.35..0.35, z −0.2..−0.05. Площадка тестов: x −0.12..0.38, z −0.88..−0.62 — ОСТАВИТЬ ПУСТОЙ (там тестовый поднос). Штампы (0.40, −0.42) и (0.49, −0.42). Телефон (0.74, −0.32). Кружка (0.40, −0.2). Лампа (−0.82, −0.72). Лоток образцов ТВИПС (0.62, −0.72). Табличка с именем (−0.1, −0.86) лицом к посетителю.

## Общие правила
- ES-модули. `src/core/*` писал ведущий: используйте `kit.js` (box, cyl, lathe, tube, card, canvasTex, wrapText, mergeStatic, dynamic…), `tween.js`, `rng.js`, `models.js`. Чужие файлы не менять. Нужна правка — напишите в отчёте.
- Файл не длиннее 600 строк и 30 тысяч токенов; делить по смыслу. Комментарии по-русски, краткие, только про неочевидное.
- Материалы только через `mat('имя')` из `src/world/mats.js` (список MAT_NAMES), они общие: не менять их поля. Для уникальных картинок — `canvasMat`. UV в метрах: `box()` делает это сам.
- Модели из Blender: `model('имя')` из `models.js`, габариты и начало координат в `SPEC`. Пока файла нет, приходит коробка того же размера. Не ждите моделей, работайте с заглушкой.
- Подвижное помечать `dynamic(obj)`; остальное склеит `mergeStatic(group)`, вызовите его в конце сборки сами. Бюджет кадра: ВСЯ сцена ≤ 160 вызовов отрисовки и ≤ 350 тысяч треугольников. Никаких выделений памяти в `update`.
- Источники света ставит только архитектор. Тень даёт один источник, карта обновляется каждый кадр; мелочи `cast:false`.
- Без анонимных `setTimeout`/`setInterval`: только `ctx.wait`, `ctx.tween`, `update(dt, t)`.
- iOS Safari: никаких lookbehind в regex, `OffscreenCanvas`, верхнеуровневого await.
- Не делать `git add/commit/push`, не менять `package.json`: коммиты делает ведущий.

`ctx` = `{stage, scene, audio, rng, tween, to, wait, ease, say(text), emit(event, data)}`. `say` показывает реплику-мысль игрока внизу экрана.

Модуль декора возвращает `{group, items, update?(dt, t), ...}`; группу в сцену добавляет ведущий.
`items`: `[{id, object, label, use(ctx) → Promise|void}]` — предмет, по которому можно щёлкнуть. `label` — короткая подсказка («Погладить кактус»). Повторные щелчки во время анимации игнорируйте. Минимальный размер зоны щелчка 6 см (при нужде добавьте невидимый меш с `visible=true` и `material.colorWrite=false, depthWrite=false`).

## Просмотр
`node tools/shot.mjs --view=ИМЯ [--cam=x,y,z,tx,ty,tz --fov=45] [--t=сек] [--size=1280x720] [--eval="JS"] [--arg=...] [--out=qa/shots/x.png]` собирает `qa/views/ИМЯ.js` и снимает настоящим Chrome. Создайте свой файл вида по образцу `qa/views/models.js`. В `--eval` доступны `CTX`, `THREE`, `await ADVANCE(сек)` (для async оборачивайте в `(async()=>{...})()`). Скрипт сам стоит в очереди: браузер один на всех. НЕ запускайте Playwright MCP, свои браузеры, серверы и бесконечные циклы: бережём CPU. Обязательно СМОТРИТЕ снимки через Read, критикуйте их и исправляйте. Готово — это когда красиво, а не когда нет ошибок.

---
## Владельцы и интерфейсы

### Художник — `src/world/mats.js`, `src/world/textures/*.js`, `src/assets/tex/*`
Сохранить экспорт `mat, hasMat, MAT_NAMES, loadTextures` и все имена. `loadTextures()` ждёт декодирования картинок. Файл всё время должен оставаться рабочим: им пользуются все.

### Архитектор — `src/world/room.js`, `src/world/factory.js`, `src/world/lights.js`
```js
createRoom(ctx) → {group, items, update, door:{open(s=.6) → Promise, close(s=.5) → Promise, knock()}, seatAnchor:Object3D, setDayTime(k)} // k 0..1 утро→вечер
createLights(ctx) → {group, update, lampOn(bool), setDayTime(k)}
createFactory(ctx) → {group, items, update, setMood('norm'|'party'|'alarm')}  // цех за стеклом
```
Комната: стены, пол, потолок, дверь с коробкой, окно в цех, стол, кресло игрока (за камерой, можно без него), стул посетителя, коридор.

### Декоратор стола — `src/world/desk-*.js`, `src/world/tests.js`
```js
createDesk(ctx) → {group, items, update, laptop:{screen:Mesh /*UV 0..1, материал меняет ведущий*/, glow(bool)}, ringPhone() → {stop()},
  stamps:{approve:Object3D, reject:Object3D}, resumeAnchor:Object3D, setNameplate(text)}
createTests(ctx) → {group, run(vacancyId, score /*0..1*/) → Promise<{caption:string}>, clear()} // мини-представление на подносе, 4–7 с
```

### Декоратор комнаты — `src/world/decor-*.js`
```js
createDecor(ctx) → {group, items, update, onEvent(name, data)} // 'hire','reject','spy','dayEnd'
```

### Аниматор — `src/people/*.js`
```js
randomLook(rng, {sex:'f'|'m', age, archetype}) → look // простой JSON
createPerson(ctx, look) → {
  group, update(dt, t), dispose(),
  walk(points /*[[x,z],...]*/, speed?) → Promise, sit(anchor) → Promise, stand() → Promise,   // место на полу; поза и разворот плавные
  talk(on:boolean), mood(name), gesture(name) → Promise, lookAt(Vector3|null), hold(name|null),
  headAnchor:Object3D /* над головой, для облачка реплики */, handAnchor:Object3D /* правая кисть */ }
createVideoCall(ctx, person, {bg}) → {texture, start(), stop(), update(dt)} // отдельная сцена 512×320 в RenderTarget, ≤15 к/с, фон-шутка
MOODS = neutral, happy, nervous, proud, angry, sad, sly, shocked
GESTURES = wave, nod, shake, shrug, point, facepalm, think, bow, giveResume, thumbsUp, stretch, sneeze, victory, leftHand /*подозрительно тянет ЛЕВУЮ руку и прячет*/, dance, showStick
```
`giveResume` тянет правую руку с листом к (0.13, 0.95, −0.85). Рост 1.5–2.0 м. Сидя голова на y≈1.15–1.35.

### Звукорежиссёр — `src/audio/*.js`
```js
createAudio() → {unlock(), play(name, {gain=1, rate=1, pan=0}={}), ambience(level 0..1), music('title'|'day'|'end'|null), babble({pitch, rate, timbre}, text) → {duration, stop()}, setMuted(bool), muted, suspend(), resume()}
SOUNDS = click, paper, paperSlide, stampOk, stampNo, knock, doorOpen, doorClose, footstep, chair, ringVideo, ringPhone, pickup, hangup, mail, typing, pop, crunch, slurp, sizzle, drip, crumble, brush, beep, buzz, robot, ding, fanfare, fail, alarm, whoosh, boing, squeak, lampSwitch, printer, sneeze, laugh, gasp, coin, tick, conveyor
```
Неизвестное имя — тишина и одно предупреждение, не исключение. Декораторы вызывают `ctx.audio.play(имя)` из этого списка.

### 3D-модельер — `assets/models/*.glb`, `tools/blender/*`
Модели из `SPEC` в `models.js`.

### Геймдизайнер — `src/content/*.js`, `qa/content.test.mjs`, `docs/GAME.md`
Чистые функции без three.js и DOM. Проверка: `node --test qa/`.
```js
VACANCIES = [{id, title, short, duty, stat}] // id: melter топильщик шоколада, taster дегустатор, painter раскрашиватель этикеток, sifter проверяльщик сыпучести вафли, straight проверяльщик степени правости палочки, robot настройщик программ робота-отбраковщика слишком левых палочек
Line = {text, mood?, gesture?, who?:'cand'|'me'|'sys'}      // text ≤ 140 знаков
makeCandidate(rng, {day, index, channel?}) → {
  id, seed, channel:'door'|'video', sex, name, age, archetype, trait, voice:{pitch 0.6..1.6, rate 0.7..1.4, timbre:'warm'|'nasal'|'gruff'|'squeaky'|'robot'},
  applied:vacancyId, stats:{melter,taster,painter,sifter,straight,robot /*0..1*/}, lefty:0..1, spy:boolean, videoBg:string,
  resume:{title, sections:[{h, items:[string]}], stampNote?, photoCaption}, mail:{from, subject, body}, arrival:[Line], greeting:[Line], idle:[Line] }
questionsFor(c, asked:[id]) → [{id, label, kind:'work'|'life'|'trick'}] // 3 штуки, без повторов
answer(c, qid) → {lines:[Line], clue?:{good:boolean, text ≤ 70 знаков}}
testIntro(c, vacancyId) → [Line];  testReaction(c, vacancyId, score) → [Line]
decide(c, {type:'hire', vacancy}|{type:'reject'}, state) → {lines:[Line], score:-2..3, verdict:string, mails:[mail], effects:{sticks:number, order:number, mood:number}}
eventFor(rng, state) → null | {id, title, lines:[Line], mail?, sound?, factoryMood?}   // случайные происшествия между кандидатами
startState(rng, sex) → state; introMails(state) → [mail]; dayReport(state) → {title, rank, paragraphs:[string], stats:[{label, value}]}
mail = {id, from, subject, body, kind:'cand'|'boss'|'spam'|'result'|'rival', replies?:[{label, response:mail}]}
```
