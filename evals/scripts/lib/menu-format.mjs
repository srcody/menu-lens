// Parser for evals/test-menus/<id>/menu.md (authoring source text).
//
// Format (one construct per line):
//   # Restaurant name                    title
//   ~ free text                           non-dish text (tagline, hours, Wi-Fi), rendered small
//   ! printed notice text                 a printed allergen notice or free-from claim, rendered boxed
//   ## Section name                       section heading (bilingual menus: "Entradas / Starters")
//   - name :: description :: price        one dish (description and price may be empty)
//   - nameL :: descL :: nameR :: descR :: price      bilingual side-by-side dish (layout "bilingual")
//   === page ===                          page break (multi-page menus)
// Lines starting with "//" are authoring comments and are never rendered.
import fs from 'node:fs';

export function parseMenu(text) {
  const pages = [{ title: null, blocks: [] }];
  let page = pages[0];
  let section = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim() || line.startsWith('//')) continue;
    if (line.startsWith('=== page ===')) {
      page = { title: null, blocks: [] };
      pages.push(page);
      section = null;
    } else if (line.startsWith('# ')) {
      page.title = line.slice(2).trim();
    } else if (line.startsWith('~ ')) {
      page.blocks.push({ kind: 'note', text: line.slice(2).trim() });
      section = null;
    } else if (line.startsWith('! ')) {
      page.blocks.push({ kind: 'notice', text: line.slice(2).trim() });
      section = null;
    } else if (line.startsWith('## ')) {
      section = { kind: 'section', name: line.slice(3).trim(), dishes: [] };
      page.blocks.push(section);
    } else if (line.startsWith('- ')) {
      const parts = line.slice(2).split(' :: ').map((s) => s.trim());
      if (!section) {
        section = { kind: 'section', name: '', dishes: [] };
        page.blocks.push(section);
      }
      section.dishes.push(parts);
    } else {
      throw new Error(`Unrecognised menu line: ${line}`);
    }
  }
  return pages;
}

export function readMenuFile(file) {
  return parseMenu(fs.readFileSync(file, 'utf8'));
}

export function countDishes(pages) {
  let n = 0;
  for (const p of pages) for (const b of p.blocks) if (b.kind === 'section') n += b.dishes.length;
  return n;
}
