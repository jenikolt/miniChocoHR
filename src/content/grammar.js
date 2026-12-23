// Склонение, согласование и шаблоны.
// Разметка текстов: [м|ж] — род героя, <м|ж> — род игрока, {ключ.падеж} — подстановка, {#2-9 год|года|лет} — число.
// Реплики: «*sys/*me :mood @gesture Текст // следующая реплика».
import { makeRng } from '../core/rng.js';

export const MOODS = ['neutral', 'happy', 'nervous', 'proud', 'angry', 'sad', 'sly', 'shocked'];
export const GESTURES = ['wave', 'nod', 'shake', 'shrug', 'point', 'facepalm', 'think', 'bow', 'giveResume', 'thumbsUp', 'stretch', 'sneeze', 'victory', 'leftHand', 'dance', 'showStick'];

export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
}

export function hash(...parts) {
  let h = 2166136261;
  for (const ch of parts.join('¦')) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return h >>> 0;
}

const CASES = 'ирдвтп';
const row = (stem, ends) => ends.map(e => stem + e);
const SIBILANT = /[гкхжшчщ]$/;

// Имя или отчество → шесть падежей.
export function declName(n) {
  const odd = { 'Пётр': 'Петр', 'Лев': 'Льв', 'Павел': 'Павл' }[n];
  let f;
  if (odd) f = [n, ...row(odd, ['а', 'у', 'а', 'ом', 'е'])];
  else if (n.endsWith('ич')) f = row(n, ['', 'а', 'у', 'а', 'ем', 'е']);
  else if (n.endsWith('ий')) f = row(n.slice(0, -1), ['й', 'я', 'ю', 'я', 'ем', 'и']);
  else if (n.endsWith('й')) f = row(n.slice(0, -1), ['й', 'я', 'ю', 'я', 'ем', 'е']);
  else if (n.endsWith('ь')) f = row(n.slice(0, -1), ['ь', 'я', 'ю', 'я', 'ем', 'е']);
  else if (n.endsWith('ия')) f = row(n.slice(0, -1), ['я', 'и', 'и', 'ю', 'ей', 'и']);
  else if (n.endsWith('я')) f = row(n.slice(0, -1), ['я', 'и', 'е', 'ю', 'ей', 'е']);
  else if (n.endsWith('а')) { const s = n.slice(0, -1); f = row(s, ['а', SIBILANT.test(s) ? 'и' : 'ы', 'е', 'у', 'ой', 'е']); }
  else f = row(n, ['', 'а', 'у', 'а', 'ом', 'е']);
  return f;
}

// Фамилия в мужской форме → шесть падежей нужного рода.
export function declSurname(m, sex) {
  if (/[ыи]й$/.test(m)) {
    const s = m.slice(0, -2), i = m.at(-2);
    return sex === 'f' ? row(s, ['ая', 'ой', 'ой', 'ую', 'ой', 'ой']) : [m, ...row(s, ['ого', 'ому', 'ого', i + 'м', 'ом'])];
  }
  return sex === 'f' ? row(m, ['а', 'ой', 'ой', 'у', 'ой', 'ой']) : row(m, ['', 'а', 'у', 'а', 'ым', 'е']);
}

// «^» — строка только для кабинета, «~» — только для видеосвязи; у писем то же значит door: true.
export const suits = (pool, c) => pool.filter(t => (typeof t === 'string' ? t[0] !== (c.channel === 'video' ? '^' : '~') : !(t.door && c.channel === 'video'))).map(t => (typeof t === 'string' ? t.replace(/^[~^]/, '') : t));

// Выбор без повторов внутри смены: общая для смены перестановка, номер кандидата — сдвиг по ней.
export function pickVar(pool, key, c) {
  pool = suits(pool, c);
  if (c.facts.quirk === 'noyes') { const p = pool.filter(t => typeof t !== 'string' || !/(^|[^а-яё])да([^а-яё]|$)/i.test(t)); if (p.length) pool = p; }
  if (pool.length === 1) return pool[0];
  return makeRng(hash(c.facts.shift, key)).shuffle(pool)[c.facts.turn % pool.length];
}

// env: {sex, me, vars, rng}
export function fill(text, env) {
  const out = text
    .replace(/\{#(\d+)-(\d+) ([^|}]*)\|([^|}]*)\|([^}]*)\}/g, (_, lo, hi, a, b, d) => { const n = env.rng.int(+lo, +hi); return `${n} ${plural(n, a, b, d)}`; })
    .replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (_, m, f) => (env.sex === 'f' ? f : m))
    .replace(/<([^<>|]*)\|([^<>|]*)>/g, (_, m, f) => (env.me === 'f' ? f : m))
    .replace(/\{([А-Яа-яёЁ]+)(?:\.([ирдвтп]))?\}/g, (_, key, cs) => {
      const low = key.toLowerCase();
      let v = env.vars[low];
      if (v === undefined) throw new Error(`Нет подстановки {${key}} в «${text}»`);
      if (Array.isArray(v)) v = v[cs ? CASES.indexOf(cs) : 0];
      return key[0] === key[0].toUpperCase() ? cap(String(v)) : String(v);
    });
  return out;
}

export function parseLines(text, env) {
  return text.split(' // ').map(part => {
    const m = /^(?:\*(me|sys) )?(?::(\w+) )?(?:@(\w+) )?([^]*)$/.exec(part.trim());
    const line = { text: fill(m[4], env) };
    if (m[2]) line.mood = m[2];
    if (m[3]) line.gesture = m[3];
    if (m[1]) line.who = m[1]; else line.who = 'cand';
    return line;
  });
}
