// Сборка: src → dist/app.js и dist/app.css, версия кэша → sw.js. Сверх этого проверяет размер исходных файлов.
import { createHash } from 'node:crypto'; import { readFile, writeFile, readdir } from 'node:fs/promises'; import path from 'node:path'; import { bundle, ROOT } from './bundle.mjs';
process.chdir(ROOT);
const r = await bundle('src/main.js', { minify: true, metafile: true });
for (const f of await readdir('src', { recursive: true })) if (f.endsWith('.js')) { const s = await readFile(path.join('src', f), 'utf8'), n = s.split('\n').length; if (n > 800 || s.length > 75000) console.warn(`слишком большой файл: src/${f} (${n} строк, ${s.length} знаков)`); }
const hash = createHash('sha256'); for (const f of ['dist/app.js', 'dist/app.css', 'index.html', 'manifest.webmanifest', 'icons/icon-512.png']) hash.update(await readFile(f));
const v = hash.digest('hex').slice(0, 10), sw = await readFile('sw.js', 'utf8'); await writeFile('dist/sw.js', sw.replace(/const VERSION = '.*?'/, `const VERSION = '${v}'`));
for (const [f, o] of Object.entries(r.metafile.outputs)) console.log(f, (o.bytes / 1024).toFixed(0) + ' КБ'); console.log('версия', v);
