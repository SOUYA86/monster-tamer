// Writes src/engine/sizes.ts: how large each model is in battle, so that the game need not measure it when a battle begins.
// Run by `npm run build`; does nothing while the models are as they were at the last time.
import { execSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';

const OUT = 'src/engine/sizes.ts';
const from = [...readdirSync('src/engine').filter((f) => f.endsWith('.ts') && f !== 'sizes.ts').sort().map((f) => `src/engine/${f}`), 'src/game/data.ts', 'src/game/stand.ts', 'tools/sizes.ts'];
const hash = createHash('sha256');
for (const f of from) hash.update(f).update(readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
const mark = `// made from ${hash.digest('hex').slice(0, 16)}`;
let old = '';
try { old = readFileSync(OUT, 'utf8'); } catch { /* made below */ }
if (old.includes(mark)) {
  console.log(`${OUT} is up to date`);
} else {
  const tmp = 'tools/.sizes.bundle.mjs';
  if (!old) writeFileSync(OUT, 'export const BULKS: Record<string, number> = {};\nexport const EXTENTS: Record<string, number[]> = {};\n');
  execSync(`npx rolldown tools/sizes.ts --format esm -o ${tmp}`, { stdio: ['ignore', 'ignore', 'inherit'] });
  const n = Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2)));
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((done, fail) => {
    const p = spawn(process.execPath, [tmp], { env: { ...process.env, PART: `${i}/${n}` }, stdio: ['ignore', 'pipe', 'inherit'] });
    let text = '';
    p.stdout.on('data', (d) => (text += d));
    p.on('close', (code) => (code ? fail(new Error(`part ${i} failed`)) : done(JSON.parse(text))));
  }))).finally(() => rmSync(tmp));
  const all = (key) => Object.entries(Object.assign({}, ...parts.map((p) => p[key]))).sort(([a], [b]) => (a < b ? -1 : 1));
  const table = (name, type, list) => `export const ${name}: Record<string, ${type}> = {\n${list.map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n')}\n};\n`;
  writeFileSync(OUT, `// How large the models are (see bulk and extent in Sprite.ts). Made by tools/build-sizes.mjs: do not change it by hand.\n${mark}\n${table('BULKS', 'number', all('bulks'))}// width, height, how far to the right its middle is, how far below the ground's middle it reaches\n${table('EXTENTS', 'number[]', all('extents'))}`);
  console.log(`${OUT}: ${all('bulks').length} models`);
}
