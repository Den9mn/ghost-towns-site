// Fails the build if internal drafting notes would reach the published site.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PATTERNS = [/\[(borrador|draft|nota|note|todo|tbd|pendiente|pending)\b[^\]]*\]/i, /\bTODO:/, /\bFIXME\b/, /pendiente de revisar/i, /to be reviewed/i];
const ROOTS = ['src/content', 'src/components', 'src/layouts', 'src/pages', 'src/lib'];
const hits = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(md|mdx|astro|ts)$/.test(name)) {
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        if (PATTERNS.some((re) => re.test(line))) hits.push(`${p}:${i + 1}: ${line.trim().slice(0, 120)}`);
      });
    }
  }
};
ROOTS.forEach(walk);
if (hits.length) {
  console.error('Internal notes found in publishable files:\n' + hits.join('\n'));
  process.exit(1);
}
