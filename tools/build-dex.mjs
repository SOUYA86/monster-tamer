// Builds the list pages from the game's data: tools/dex.html (monsters) and tools/skills.html (skills).
// node tools/build-dex.mjs  (the pictures beside them, tools/pics, are made by tools/build-pics.py)
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';

for (const name of ['dex', 'skills']) {
  const tmp = `tools/.${name}.bundle.js`;
  execSync(`npx rolldown tools/${name}.ts --format iife --minify -o ${tmp}`, { stdio: 'inherit' });
  const js = readFileSync(tmp, 'utf8').replace(/<\/script/gi, '<\\/script');
  rmSync(tmp);
  const html = readFileSync(`tools/${name}.template.html`, 'utf8').replace('<script>/*DEX*/</script>', () => `<script>${js}</script>`);
  writeFileSync(`tools/${name}.html`, html);
  console.log(`tools/${name}.html ${(html.length / 1024).toFixed(0)} KB`);
}
// What draws the moving figures of the monster page, on the side.
execSync('npx rolldown src/engine/Fine.worker.ts --format iife --minify -o tools/dex.worker.js', { stdio: 'inherit' });
