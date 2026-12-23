// Скриншот вида из qa/views в настоящем Chrome на видеокарте. Кадры считаются вручную, цикл не крутится: нагрузка на CPU минимальна.
// node tools/shot.mjs --view=room --cam=0,1.3,.4,0,1,-1.5 --fov=50 --t=2 --size=1280x720 --out=qa/shots/room.png --eval="..."
import { chromium } from 'playwright-core'; import { mkdirSync, openSync, closeSync, rmSync, statSync } from 'node:fs'; import path from 'node:path'; import { bundle, ROOT } from './bundle.mjs';
const a = Object.fromEntries(process.argv.slice(2).map(s => { const m = s.match(/^--([^=]+)=?([\s\S]*)$/); return [m[1], m[2] || '1']; }));
const view = a.view ?? 'room', [w, h] = (a.size ?? '1280x720').split('x').map(Number), out = path.resolve(ROOT, a.out ?? `qa/shots/${view}.png`), lock = path.join(ROOT, '.shot.lock');
const res = await bundle(`qa/views/${view}.js`, { write: false, sourcemap: 'inline' }); const get = e => res.outputFiles.find(f => f.path.endsWith(e))?.text ?? '';
// Один браузер на всю команду одновременно
for (let i = 0; ; i++) { try { closeSync(openSync(lock, 'wx')); break; } catch { try { if (Date.now() - statSync(lock).mtimeMs > 90e3) { rmSync(lock, { force: true }); continue; } } catch { continue; } if (i > 900) throw new Error('очередь скриншотов не двигается'); await new Promise(r => setTimeout(r, 300)); } }
let b; try {
  b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('ОШИБКА', e.stack)); p.on('console', m => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text()));
  await p.route('http://qa.local/**', r => r.fulfill(r.request().url().endsWith('app.js') ? { contentType: 'text/javascript; charset=utf-8', body: get('app.js') } : { contentType: 'text/html; charset=utf-8', body: `<!doctype html><meta name="viewport" content="width=device-width"><style>${get('app.css')}html,body{margin:0;overflow:hidden}canvas#c{position:fixed;inset:0;width:100%;height:100%;display:block}</style><canvas id="c"></canvas><script src="app.js"></script>` }));
  await p.goto(`http://qa.local/?${new URLSearchParams({ cam: a.cam ?? '', fov: a.fov ?? '', t: a.t ?? '0.5', arg: a.arg ?? '' })}`);
  await p.waitForFunction(() => window.READY, null, { timeout: 30000 });
  if (a.eval) { const r = await p.evaluate(a.eval); if (r !== undefined) console.log('eval →', JSON.stringify(r)); }
  await p.evaluate(() => window.FRAME?.()); mkdirSync(path.dirname(out), { recursive: true }); await p.screenshot({ path: out });
  console.log(out, JSON.stringify(await p.evaluate(() => window.INFO?.())));
} catch (e) { console.log('СБОЙ', e.message); process.exitCode = 1; } finally { await b?.close(); rmSync(lock, { force: true }); }
