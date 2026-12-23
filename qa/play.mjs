// Автоигрок по готовой сборке: node qa/play.mjs --n=7 --speed=8 --size=1280x720 --seed=5 --tag=d [--sex=m] [--channel=video] [--perf]
import { chromium } from 'playwright-core'; import { readFile, mkdir } from 'node:fs/promises'; import path from 'node:path'; import { ROOT } from '../tools/bundle.mjs';
const a = Object.fromEntries(process.argv.slice(2).map(s => { const m = s.match(/^--([^=]+)=?(.*)$/); return [m[1], m[2] || '1']; })), [w, h] = (a.size ?? '1280x720').split('x').map(Number), N = +(a.n ?? 7), tag = a.tag ?? 'p', phone = w < 700 || h < 480;
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webmanifest: 'application/manifest+json' }; let errors = 0;
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1, serviceWorkers: 'block' }), p = await cx.newPage(); await mkdir(path.join(ROOT, 'qa/shots'), { recursive: true });
  p.on('pageerror', e => { errors++; console.log('ОШИБКА', e.stack.slice(0, 700)); }); p.on('console', m => { if (['error', 'warning'].includes(m.type())) { if (m.type() === 'error') errors++; console.log(m.type(), m.text().slice(0, 300)); } });
  await p.route('http://qa.local/**', async r => { let u = new URL(r.request().url()).pathname; if (u === '/') u = '/index.html'; try { await r.fulfill({ contentType: T[u.split('.').pop()] + '; charset=utf-8', body: await readFile(path.join(ROOT, u)) }); } catch { await r.fulfill({ status: 404 }); } });
  const t0 = Date.now(), shot = async n => { await p.screenshot({ path: path.join(ROOT, `qa/shots/${tag}-${n}.png`) }); }; await p.goto(`http://qa.local/?debug&seed=${a.seed ?? 5}${a.channel ? '&channel=' + a.channel : ''}`); await p.waitForSelector('.pass'); console.log('загрузка, мс', Date.now() - t0); await p.waitForTimeout(900); await shot('title');
  await p.locator('.pass').nth(a.sex === 'm' ? 1 : 0).click(); await p.evaluate(s => GAME.stage.setSpeed(s), +(a.speed ?? 8));
  const seen = new Set(), snap = async k => { if (seen.has(k)) return; seen.add(k); await shot(k); }; let last = Date.now(), cand = 0, asked = 0, tests = 0;
  const VAC = ['melter', 'taster', 'painter', 'sifter', 'straight', 'robot'], end = Date.now() + +(a.max ?? 100) * 1000;
  while (Date.now() < end) {
    const s = await p.evaluate(() => { const vis = e => e && !e.closest('[hidden]'); return { opts: [...document.querySelectorAll('.dock .opt')].filter(vis).map(e => e.textContent), title: document.querySelector('.dock-t')?.textContent, ov: document.querySelector('.overlay')?.className, bubble: vis(document.querySelector('.bubble')), video: GAME.flow.current?.video, walking: GAME.flow.current?.walking, view: GAME.stage.view, who: document.querySelector('.who').textContent }; });
    if (s.ov?.includes('paper')) { await p.waitForTimeout(400); await shot('report'); console.log('смена завершена'); break; }
    if (s.ov?.includes('ov-dec')) { await p.waitForTimeout(250); if (await p.locator('.rejects').count()) { await snap('decision'); const k = cand % 4; if (k === 3) await p.locator('.rejects .btn.no').click(); else if (k === 2 && cand > 3) await p.locator('.rejects .btn').nth(1).click(); else await p.locator('.vac button').nth(cand % 6).click(); cand++; asked = 0; if (cand >= N && N < 7) { await p.waitForTimeout(700); await snap('stamp'); await p.waitForTimeout(2500); break; } } else { await snap('testpick'); await p.locator('.vac button').nth(tests++ % 6).click(); } last = Date.now(); continue; }
    if (s.ov) { await p.waitForTimeout(300); await snap(s.ov.replace('overlay ov-', '')); await p.locator('.close').click(); last = Date.now(); continue; }
    if (s.walking) await snap('walk'); if (s.view === 'tray') { await snap('tray' + tests); }
    if (s.bubble) await snap(s.video ? 'talk-video' : 'talk-door');
    if (s.opts.length) {
      last = Date.now(); const by = async t => { await p.locator('.dock .opt', { hasText: t }).first().click(); };
      if (s.opts.some(o => o.includes('Пригласить'))) { if (!seen.has('mail')) await by('Прочитать'); else { console.log(s.who); await by('Пригласить'); } }
      else if (s.opts.some(o => o.includes('Войдите'))) { await snap('door'); await by('Войдите'); } else if (s.opts.some(o => o.includes('Ответить'))) { await snap('ring'); await by('Ответить'); } else if (s.opts.some(o => o.includes('Сдать'))) await by('Сдать');
      else { await snap(s.video ? 'ask-video' : 'ask-door'); if (a.perf) { await perf(p, cx); break; } if (!seen.has('resume')) await by('Резюме'); else if (asked < 2) { asked++; await p.locator('.dock .opt').first().click(); } else if (s.opts.some(o => o.includes('Проверка'))) await by('Проверка'); else await by('Решение'); }
    }
    if (Date.now() - last > 25000) { console.log('ЗАВИСЛО', JSON.stringify(s)); await shot('stuck'); errors++; break; } await p.waitForTimeout(60);
  }
  console.log('кандидатов', cand, 'ошибок', errors, JSON.stringify(await p.evaluate(() => ({ mem: GAME.stage.renderer.info.memory, dpr: GAME.stage.dpr, late: GAME.flow.state?.later?.length, mails: GAME.flow.state?.mails.length }))));
} catch (e) { errors++; console.log('СБОЙ', e.message.slice(0, 500)); } finally { await b.close(); } process.exitCode = errors ? 1 : 0;
/** Доля времени главного потока и частота кадров за 6 с в покое */
async function perf(p, cx) {
  await p.evaluate(() => GAME.stage.setSpeed(1)); await p.waitForTimeout(1500); const c = await cx.newCDPSession(p); await c.send('Performance.enable'); const get = async () => Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  await p.evaluate(() => { window.__n = 0; const f = GAME.stage.renderer.render.bind(GAME.stage.renderer); GAME.stage.renderer.render = (...x) => { window.__n++; f(...x); }; }); const x = await get(); await p.waitForTimeout(6000); const y = await get(), dt = y.Timestamp - x.Timestamp;
  console.log('покой: главный поток', ((y.TaskDuration - x.TaskDuration) / dt * 100).toFixed(1) + '%', 'JS', ((y.ScriptDuration - x.ScriptDuration) / dt * 100).toFixed(1) + '%', 'отрисовок/с', (await p.evaluate(() => window.__n) / dt).toFixed(1), 'память МБ', (y.JSHeapUsedSize / 1e6).toFixed(0), 'вызовов', await p.evaluate(() => GAME.stage.renderer.info.render.calls));
}
