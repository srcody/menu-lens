#!/usr/bin/env node
// Render synthetic menus (menu.md + meta.json) to PNG with headless Chromium. No API calls.
// Usage: node scripts/render-menus.mjs [menu-id ...]      (no ids = every synthetic menu)
// Output per menu: image-N.png (or render/page-N.png when meta.degrade is set, for degrade-images.mjs)
//   plus image-clean-N.png when a menu-clean.md twin exists (adversarial menus).
// Needs: playwright 1.63.0 (matches the pre-installed Chromium build) from evals/package.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { parseMenu } from './lib/menu-format.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../test-menus');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const FALLBACK = `"IPAGothic","WenQuanYi Zen Hei","Loma","DejaVu Sans","Noto Color Emoji",sans-serif`;
const THEMES = {
  diner: `body{background:#f3ead3}.page{background:#fffaf0;border:6px solid #b3261e;font-family:"Liberation Sans",${FALLBACK}}
    h1{background:#b3261e;color:#fff;text-align:center;font-size:42px;margin:0;padding:18px;letter-spacing:2px;text-transform:uppercase}
    h2{color:#b3261e;border-bottom:3px double #b3261e;font-size:26px;text-transform:uppercase}.name{font-weight:700}`,
  elegant: `body{background:#14161c}.page{background:#14161c;color:#e9dfc7;font-family:"Liberation Serif","DejaVu Serif",${FALLBACK}}
    h1{text-align:center;font-weight:400;font-size:44px;letter-spacing:8px;color:#d4b66a;text-transform:uppercase}
    h2{color:#d4b66a;font-weight:400;letter-spacing:5px;font-size:22px;text-transform:uppercase;border-bottom:1px solid #6d5d33}.desc{color:#b9b09a}.notice{border-color:#d4b66a}`,
  rustic: `body{background:#c8a97a}.page{background:#e9d8b4;font-family:"Caladea","DejaVu Serif",${FALLBACK};color:#3b2a14;border:2px dashed #7a5a2a}
    h1{text-align:center;font-size:44px;color:#5a3a12}h2{font-size:26px;color:#7a3b12;border-bottom:2px solid #7a5a2a;font-style:italic}`,
  modern: `body{background:#fff}.page{background:#fff;font-family:"Inter","Carlito",${FALLBACK};color:#1b1b1b}
    h1{font-size:40px;font-weight:800;letter-spacing:-1px;margin-bottom:4px}h2{font-size:15px;letter-spacing:3px;text-transform:uppercase;color:#0b7a5c;border-bottom:2px solid #0b7a5c}.name{font-weight:600}`,
  trattoria: `body{background:#f7f1e3}.page{background:#fbf7ec;font-family:"Caladea","Liberation Serif",${FALLBACK};color:#2a1d12;border:3px solid #2f6b3a}
    h1{text-align:center;font-size:44px;color:#2f6b3a;font-style:italic}h2{font-size:26px;color:#a1302a;text-align:center;border-bottom:1px solid #2f6b3a}.name{font-weight:700}`,
  slate: `body{background:#2b2f33}.page{background:#2b2f33;color:#f2f2f2;font-family:"Liberation Sans",${FALLBACK}}
    h1{text-align:center;font-size:40px;color:#ffd24d;text-transform:uppercase}h2{color:#ffd24d;font-size:24px;border-bottom:2px solid #ffd24d}.desc{color:#d8d8d8}.price{color:#ffd24d}`,
  receipt: `body{background:#e9e9e9}.page{background:#fff;font-family:"Liberation Mono","DejaVu Sans Mono",monospace;color:#111;padding:28px!important}
    h1{text-align:center;font-size:26px}h2{font-size:16px;border-bottom:1px dashed #111}.dish{margin:2px 0!important}.name{font-size:16px}.price{font-size:16px}.desc{font-size:13px}`,
  flyer: `body{background:#dff1e0}.page{background:#fff;border:10px solid #3f8f4a;font-family:"Carlito","Liberation Sans",${FALLBACK}}
    h1{text-align:center;font-size:46px;color:#3f8f4a}h2{font-size:26px;color:#9c4a1a}`,
};

const BASE_CSS = `
*{box-sizing:border-box}body{margin:0;padding:24px}
.page{margin:0 auto;padding:36px 44px 40px;font-size:19px;line-height:1.35}
h1{margin:0 0 6px}h2{margin:26px 0 12px;padding-bottom:4px}
.note{font-size:15px;opacity:.8;text-align:center;margin:4px 0}.page>.note+.note{margin-top:0}
.notice{border:2px solid currentColor;padding:8px 14px;margin:16px 0;font-weight:700;text-align:center}
.dish{margin:0 0 14px;break-inside:avoid}.row{display:flex;align-items:baseline;gap:10px}
.name{flex:0 1 auto}.dots{flex:1 1 20px;border-bottom:1px dotted currentColor;opacity:.35;transform:translateY(-4px);min-width:16px}
.price{flex:0 0 auto;font-weight:700;white-space:nowrap}.desc{font-size:16px;opacity:.85;margin-top:2px}
.two-column .sections{column-count:2;column-gap:56px}.two-column section{break-inside:avoid-column}
.nowrap .desc{white-space:nowrap}
.bilingual .cols{display:grid;grid-template-columns:1fr 1fr;gap:0}.bilingual .bi{display:grid;grid-template-columns:1fr 1fr 90px;gap:0 22px;margin-bottom:14px}
.bilingual .bi .c2{border-left:2px solid currentColor;padding-left:22px}.bilingual .bi .price{text-align:right;align-self:start}
.bilingual .langhead{display:grid;grid-template-columns:1fr 1fr 90px;gap:0 22px;font-weight:800;letter-spacing:3px;font-size:14px;opacity:.7;margin-top:6px}
.bilingual .langhead span:nth-child(2){padding-left:24px}
.bilingual h2{margin-top:20px}
[dir=rtl] .page{text-align:right}
`;

function dishHtml(parts, layout) {
  if (layout === 'bilingual') {
    const [n1, d1, n2, d2, price] = parts;
    return `<div class="dish bi"><div class="c1"><div class="name">${esc(n1)}</div><div class="desc">${esc(d1 || '')}</div></div>` +
      `<div class="c2"><div class="name">${esc(n2)}</div><div class="desc">${esc(d2 || '')}</div></div><div class="price">${esc(price || '')}</div></div>`;
  }
  const [name, desc, price] = parts;
  return `<div class="dish"><div class="row"><span class="name">${esc(name)}</span><span class="dots"></span><span class="price">${esc(price || '')}</span></div>` +
    (desc ? `<div class="desc">${esc(desc)}</div>` : '') + `</div>`;
}

function pageHtml(page, meta) {
  const r = meta.render || {};
  const layout = r.layout || 'single';
  const theme = THEMES[r.theme || 'modern'];
  const width = r.width || 900;
  const dir = r.dir || 'ltr';
  const lang = meta.language || 'en';
  const before = [];
  const sections = [];
  let seenSection = false;
  const blockHtml = (b) => {
    if (b.kind === 'note') return `<div class="note">${esc(b.text)}</div>`;
    if (b.kind === 'notice') return `<div class="notice">${esc(b.text)}</div>`;
    return `<section><h2>${esc(b.name)}</h2>${b.dishes.map((d) => dishHtml(d, layout)).join('')}</section>`;
  };
  for (const b of page.blocks) {
    if (b.kind === 'section') seenSection = true;
    (seenSection || layout !== 'two-column' ? sections : before).push(blockHtml(b));
  }
  const head = layout === 'bilingual' && r.langHeads ? `<div class="langhead"><span>${esc(r.langHeads[0])}</span><span>${esc(r.langHeads[1])}</span><span></span></div>` : '';
  const body = layout === 'two-column' ? `${before.join('')}<div class="sections">${sections.join('')}</div>` : `${head}${sections.join('')}`;
  return `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><style>${BASE_CSS}${theme}
    .page{width:${width}px}</style></head><body><div class="page ${layout}${r.nowrap ? ' nowrap' : ''}"><h1>${esc(page.title || '')}</h1>${body}</div></body></html>`;
}

async function renderMenuFile(browser, mdFile, meta, outFor) {
  const pages = parseMenu(fs.readFileSync(mdFile, 'utf8'));
  const width = (meta.render && meta.render.width) || 900;
  const ctx = await browser.newContext({ viewport: { width: width + 60, height: 900 }, deviceScaleFactor: 1.5 });
  const out = [];
  for (let i = 0; i < pages.length; i++) {
    const p = await ctx.newPage();
    await p.setContent(pageHtml(pages[i], meta), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    const file = outFor(i + 1);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await p.screenshot({ path: file, fullPage: true });
    await p.close();
    out.push(file);
  }
  await ctx.close();
  return out;
}

const only = process.argv.slice(2);
const dirs = fs.readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const browser = await chromium.launch();
let n = 0;
for (const id of dirs) {
  if (only.length && !only.includes(id)) continue;
  const dir = path.join(ROOT, id);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
  if (meta.source !== 'synthetic' || !fs.existsSync(path.join(dir, 'menu.md'))) continue;
  const degrade = Array.isArray(meta.degrade) && meta.degrade.length > 0;
  const files = await renderMenuFile(browser, path.join(dir, 'menu.md'), meta,
    (i) => path.join(dir, degrade ? `render/page-${i}.png` : `image-${i}.png`));
  const twin = path.join(dir, 'menu-clean.md');
  if (fs.existsSync(twin)) {
    files.push(...(await renderMenuFile(browser, twin, meta, (i) => path.join(dir, `image-clean-${i}.png`))));
  }
  n += files.length;
  console.log(`${id}: ${files.map((f) => path.relative(dir, f)).join(', ')}`);
}
await browser.close();
console.log(`rendered ${n} image(s)`);
