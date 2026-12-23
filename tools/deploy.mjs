// Публикация: сборка → отдельный коммит с файлами сайта в ветку gh-pages. Рабочую ветку и индекс не трогает.
import { execFileSync } from 'node:child_process'; import { rmSync } from 'node:fs'; import { ROOT } from './bundle.mjs';
process.chdir(ROOT); execFileSync(process.execPath, ['tools/build.mjs'], { stdio: 'inherit' });
const env = { ...process.env, GIT_INDEX_FILE: '.git/index-pages' }, git = (...a) => execFileSync('git', a, { env, encoding: 'utf8' }).trim();
const files = { 'index.html': 'index.html', 'manifest.webmanifest': 'manifest.webmanifest', 'sw.js': 'dist/sw.js', 'dist/app.js': 'dist/app.js', 'dist/app.css': 'dist/app.css', ...Object.fromEntries(['icon-192', 'icon-512', 'icon-maskable', 'apple-touch-icon'].map(n => [`icons/${n}.png`, `icons/${n}.png`])) };
rmSync(env.GIT_INDEX_FILE, { force: true }); for (const [to, from] of Object.entries(files)) git('update-index', '--add', '--cacheinfo', `100644,${git('hash-object', '-w', from)},${to}`);
const empty = execFileSync('git', ['hash-object', '-w', '--stdin'], { input: '', encoding: 'utf8' }).trim(); git('update-index', '--add', '--cacheinfo', `100644,${empty},.nojekyll`);
const tree = git('write-tree'); rmSync(env.GIT_INDEX_FILE, { force: true }); let parent = []; try { git('fetch', '-q', 'origin', 'gh-pages'); parent = ['-p', git('rev-parse', 'FETCH_HEAD')]; } catch { /* первая публикация */ }
const c = git('commit-tree', tree, ...parent, '-m', `Публикация ${git('rev-parse', '--short', 'HEAD')}`); git('push', 'origin', `${c}:refs/heads/gh-pages`); console.log('gh-pages →', c.slice(0, 8));
