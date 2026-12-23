// Общие настройки esbuild: шрифты, картинки и модели вшиваются внутрь.
import { build } from 'esbuild'; import { existsSync, readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
export const ROOT = fileURLToPath(new URL('../', import.meta.url));
const models = { name: 'models', setup(b) {
  b.onResolve({ filter: /^virtual:models$/ }, () => ({ path: 'models', namespace: 'models' }));
  b.onLoad({ filter: /.*/, namespace: 'models' }, () => { const dir = path.join(ROOT, 'assets/models'), l = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.glb')) : [];
    return { contents: l.map((f, i) => `import m${i} from ${JSON.stringify('./' + f)};`).join('\n') + `\nexport default {${l.map((f, i) => `${JSON.stringify(f.slice(0, -4))}:m${i}`)}}`, resolveDir: dir }; });
} };
export const bundle = (entry, opt = {}) => build({ absWorkingDir: ROOT, entryPoints: { app: entry }, outdir: 'dist', bundle: true, format: 'iife', target: ['es2020', 'safari15'], charset: 'utf8', legalComments: 'none', logLevel: 'warning', plugins: [models],
  loader: { '.jpg': 'dataurl', '.png': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl', '.glb': 'binary' }, ...opt });
