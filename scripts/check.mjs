import { readdir, readFile, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
async function walk(dir) {
  const all = [];
  for (const entry of await readdir(dir, { withFileTypes:true })) {
    if (['node_modules','.git','dist','test-results','playwright-report','vendor'].includes(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) all.push(...await walk(file)); else all.push(file);
  }
  return all;
}
const files = await walk('.');
let checked = 0;
for (const file of files) {
  if (/\.(js|mjs)$/.test(file)) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding:'utf8' });
    if (result.status) throw new Error(`${file}: ${result.stderr}`);
    checked++;
  }
  if (file.endsWith('.html')) {
    const html = await readFile(file, 'utf8');
    for (const match of html.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)) {
      if (/^(https?:|mailto:|data:)/.test(match[1])) continue;
      await stat(path.resolve(path.dirname(file), match[1]));
    }
  }
}
console.log(`${checked} scripts válidos. Enlaces locales HTML verificados.`);
