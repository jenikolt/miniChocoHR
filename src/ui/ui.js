// Интерфейс поверх сцены: реплики, выбор действий, подсказки, окна.
import { wait } from '../core/tween.js';
export function el(tag, cls, text, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.append(e); return e; }
export const button = (cls, text, fn, parent) => { const b = el('button', cls, text, parent); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); fn(e); }); return b; };

export function createUI(ctx) {
  const root = document.getElementById('ui'), hud = el('div', 'hud', null, root), left = el('div', 'hud-l', null, hud), right = el('div', 'hud-r', null, hud);
  const clock = el('b', 'clock', '09:00', left), who = el('span', 'who', '', left), dots = el('div', 'dots', null, left);
  const bubble = el('div', 'bubble', null, root), bName = el('b', '', '', bubble), bText = el('p', '', '', bubble); bubble.hidden = true;
  const dock = el('div', 'dock', null, root), thought = el('div', 'thought', null, root), tipEl = el('div', 'tip', null, root), live = el('div', 'sr', null, root); live.setAttribute('aria-live', 'polite'); thought.hidden = tipEl.hidden = dock.hidden = true; hud.hidden = true;
  let skip = null, anchor = null, choice = null, thoughtId = 0; const click = () => ctx.audio.play('click'); const overlays = [];

  const ui = {
    root, hud, el, button,
    showHud(b) { hud.hidden = !b; }, setClock(h) { const m = Math.floor(h * 60); clock.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; },
    setWho(t) { who.textContent = t; }, setDots(list) { dots.replaceChildren(...list.map(s => el('i', s))); },
    addHudButton(label, fn) { const b = button('hbtn', label, () => { click(); fn(); }, right); return b; },

    /** Реплика: печатается под «голос», ждёт чтения или касания. anchorFn → {x, y} в пикселях */
    async speak(line, { name = '', voice, anchorFn, kind = 'cand', instant = false } = {}) {
      bubble.className = 'bubble ' + kind; bName.textContent = name; bName.hidden = !name; bText.textContent = ''; bubble.hidden = false; anchor = anchorFn ?? null; live.textContent = `${name}: ${line.text}`;
      const text = line.text, ghost = el('span', 'ghost', text), typed = el('span', 'typed'); bText.append(ghost, typed); place();
      const b = voice && !instant ? ctx.audio.babble(voice, text) : { duration: Math.min(3, 0.3 + text.length * 0.02), stop() {} }; let done = false, resolveSkip; const skipped = () => new Promise(r => (resolveSkip = r)); skip = () => resolveSkip?.('skip');
      const typing = ctx.tween(b.duration, k => { typed.textContent = text.slice(0, Math.round(text.length * k)); }, ctx.ease.linear);
      if (await Promise.race([typing, skipped()]) === 'skip') { typing.cancel(); b.stop(); typed.textContent = text; }
      ui.onSpeechEnd?.(); const hold = wait(0.9 + text.length * 0.024); await Promise.race([hold, skipped()]); hold.cancel(); skip = null; done = true; return done;
    },
    hideBubble() { bubble.hidden = true; anchor = null; },

    /** Выбор действия. options: [{id, label, sub?, kind?: 'main'|'yes'|'no'|'quiet', disabled?}] */
    choose(options, title = '') {
      choice?.(null); dock.replaceChildren(); dock.hidden = false; if (title) el('div', 'dock-t', title, dock); const big = el('div', 'opts', null, dock), small = el('div', 'opts small', null, dock);
      return new Promise(res => {
        choice = v => { choice = null; dock.hidden = true; res(v); };
        options.forEach((o, i) => { const b = button('opt ' + (o.kind ?? ''), null, () => { click(); choice?.(o.id); }, o.kind === 'quiet' ? small : big); el('kbd', '', String(i + 1), b); const s = el('span', '', o.label, b); if (o.sub) el('small', '', o.sub, s); b.disabled = !!o.disabled; });
        if (!small.children.length) small.remove(); if (!big.children.length) big.remove();
      });
    },
    get choosing() { return !!choice; }, pick(id) { choice?.(id); },
    say(text) { const id = ++thoughtId; thought.textContent = text; thought.hidden = false; thought.classList.remove('in'); void thought.offsetWidth; thought.classList.add('in'); live.textContent = text; wait(1.8 + text.length * 0.045).then(() => { if (id === thoughtId) thought.hidden = true; }); },
    tip(t) { tipEl.hidden = !t; if (!t) return; tipEl.textContent = t.text; const w = tipEl.offsetWidth; tipEl.style.transform = `translate(${Math.min(Math.max(8, t.x + 14), innerWidth - w - 8)}px, ${Math.max(8, t.y - 38)}px)`; },

    /** Окно поверх игры. fill(body, close) наполняет; возвращает промис закрытия */
    overlay(cls, fill, { onClose, closable = true } = {}) {
      const w = el('div', 'overlay ' + cls, null, root), box = el('div', 'sheet', null, w); let resolve; const done = new Promise(r => (resolve = r));
      const close = v => { if (!w.isConnected) return; w.remove(); overlays.splice(overlays.indexOf(entry), 1); onClose?.(); resolve(v); }; const entry = { close, closable }; overlays.push(entry);
      w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.addEventListener('pointerdown', e => { if (e.target === w && closable) close(); }); fill(box, close); if (closable) { const x = button('close', '×', () => { click(); close(); }, box); x.setAttribute('aria-label', 'Закрыть'); } done.close = close; return done;
    },
    get overlayOpen() { return overlays.length > 0; }, closeTop() { const o = overlays[overlays.length - 1]; if (o?.closable) o.close(); return !!o; },
    advance() { if (skip) { skip(); return true; } return false; }, update: place,
  };
  function place() {
    if (bubble.hidden) return; const w = bubble.offsetWidth, h = bubble.offsetHeight, a = anchor?.(), top = 62; if (!a || a.behind) { bubble.style.transform = `translate(${(innerWidth - w) / 2}px, ${top}px)`; bubble.classList.add('free'); return; }
    const x = Math.min(Math.max(10, a.x - w / 2), innerWidth - w - 10), y = Math.max(top, a.y - h - 18); bubble.classList.toggle('free', a.y - h - 18 < top - 40); bubble.style.transform = `translate(${x}px, ${y}px)`; bubble.style.setProperty('--tail', `${Math.min(Math.max(26, a.x - x), w - 26)}px`);
  }
  bubble.addEventListener('click', () => ui.advance());
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { ui.closeTop(); return; } if (ui.overlayOpen) return;
    if ((e.key === ' ' || e.key === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)) { if (ui.advance()) e.preventDefault(); return; }
    const n = +e.key; if (n >= 1 && choice) { const b = dock.querySelectorAll('.opt')[n - 1]; if (b && !b.disabled) b.click(); }
  });
  return ui;
}
