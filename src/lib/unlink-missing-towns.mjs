// Rehype plugin: articles may link to town pages that are not published yet
// (e.g. /es/fraguas/). Such links are turned into plain text at build time,
// and become real links automatically once the town's Markdown file exists.
import fs from 'node:fs';
import path from 'node:path';

const TOWN_LINK = /^\/(es|en)\/([a-z0-9-]+)\/$/;
const RESERVED = new Set(['acerca', 'about', 'articulos', 'articles']);

export default function unlinkMissingTowns() {
  const root = path.resolve('src/content/towns');
  const exists = (lang, key) => fs.existsSync(path.join(root, lang, `${key}.md`));
  const walk = (node) => {
    if (!node.children) return;
    node.children = node.children.flatMap((c) => {
      if (c.type === 'element' && c.tagName === 'a') {
        const m = String(c.properties?.href ?? '').match(TOWN_LINK);
        if (m && !RESERVED.has(m[2]) && !exists(m[1], m[2])) return c.children;
      }
      walk(c);
      return [c];
    });
  };
  return (tree) => walk(tree);
}
