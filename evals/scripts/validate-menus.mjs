#!/usr/bin/env node
// Consistency check for evals/test-menus (no API calls). Exit 1 on any problem.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMenuFile, countDishes } from './lib/menu-format.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../test-menus');
const problems = [];
const rows = [];
const sources = fs.readFileSync(path.join(ROOT, 'SOURCES.md'), 'utf8');
for (const id of fs.readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const dir = path.join(ROOT, id);
  const mf = path.join(dir, 'meta.json');
  if (!fs.existsSync(mf)) { problems.push(`${id}: no meta.json`); continue; }
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  if (m.id !== id) problems.push(`${id}: meta.id mismatch`);
  if (!sources.includes(`\`${id}\``)) problems.push(`${id}: missing from SOURCES.md`);
  if (fs.existsSync(path.join(dir, 'expected.json'))) problems.push(`${id}: expected.json exists (gold labels belong to A9, not A8)`);
  let dishes = 0;
  if (m.status === 'PENDING_OWNER_PHOTO') {
    if (fs.readdirSync(dir).some((f) => /\.(png|jpe?g)$/i.test(f))) problems.push(`${id}: pending slot contains an image; set status photo-received and fill licence`);
  } else {
    if (m.source !== 'synthetic') problems.push(`${id}: unexpected source ${m.source}`);
    for (const k of ['licence', 'split', 'language', 'cuisine_guess', 'conditions']) if (!m[k]) problems.push(`${id}: meta.${k} missing`);
    const pages = readMenuFile(path.join(dir, 'menu.md'));
    dishes = countDishes(pages);
    if (pages.length !== (m.pages || 1)) problems.push(`${id}: pages in menu.md (${pages.length}) != meta.pages`);
    for (let i = 1; i <= pages.length; i++) if (!fs.existsSync(path.join(dir, `image-${i}.png`))) problems.push(`${id}: image-${i}.png missing`);
    if (m.clean_twin) {
      if (!fs.existsSync(path.join(dir, 'menu-clean.md'))) problems.push(`${id}: menu-clean.md missing`);
      if (!fs.existsSync(path.join(dir, 'image-clean-1.png'))) problems.push(`${id}: image-clean-1.png missing`);
    }
  }
  rows.push({ id, status: m.status, split: m.split, slice: m.slice, dishes, source: m.source });
}
const by = (f) => rows.reduce((a, r) => ((a[f(r)] = (a[f(r)] || 0) + 1), a), {});
const authored = rows.filter((r) => r.status !== 'PENDING_OWNER_PHOTO');
console.log('slots:', rows.length, '| synthetic (rendered):', authored.length, '| pending owner photos:', rows.length - authored.length);
console.log('split (all slots):', JSON.stringify(by((r) => r.split)));
console.log('held-out:', rows.filter((r) => r.split === 'held_out').map((r) => r.id).join(', '));
console.log('by slice (all slots):', JSON.stringify(by((r) => r.slice)));
console.log('authored dishes:', authored.reduce((a, r) => a + r.dishes, 0));
if (rows.filter((r) => r.split === 'held_out').length !== 7) problems.push('held-out count != 7');
if (problems.length) { console.error('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
console.log('OK');
