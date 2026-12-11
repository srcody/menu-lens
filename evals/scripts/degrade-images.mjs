#!/usr/bin/env node
// Apply programmatic photo degradation to rendered menus. No API calls.
// Usage: node scripts/degrade-images.mjs [menu-id ...]
// Reads meta.degrade (final image-N.png from render/page-N.png) and meta.variants
// (extra images in variants/<name>-N.png, same labels as the base menu).
// Ops: perspective (Chromium CSS 3D), blur, motion, glare, lowlight, lowres, jpeg, crop.
// Output is deterministic (no random noise). Programmatic degradation is NOT a real camera:
// results on these images are reported separately from real photos (sprint-2-plan section 4).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../test-menus');
let browser;

async function perspective(buf, o) {
  browser ||= await chromium.launch();
  const { width, height } = await sharp(buf).metadata();
  const pad = Math.round(Math.max(width, height) * 0.18);
  const W = width + pad * 2, H = height + pad * 2;
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const uri = `data:image/png;base64,${buf.toString('base64')}`;
  await page.setContent(`<body style="margin:0;background:${o.bg || '#333'};overflow:hidden">
    <div style="width:${W}px;height:${H}px;display:flex;align-items:center;justify-content:center;perspective:${Math.round(W * 1.6)}px">
    <img src="${uri}" width="${width}" height="${height}" style="box-shadow:0 20px 60px #0008;transform:rotateX(${o.rotateX || 0}deg) rotateY(${o.rotateY || 0}deg) rotateZ(${o.rotateZ || 0}deg)"></div></body>`);
  const out = await page.screenshot({ type: 'png' });
  await page.close();
  return sharp(out).resize({ width: Math.round(width * 1.05) }).png().toBuffer();
}

async function applyOp(buf, o) {
  const meta = await sharp(buf).metadata();
  const { width: w, height: h } = meta;
  switch (o.op) {
    case 'perspective': return perspective(buf, o);
    case 'blur': return sharp(buf).blur(o.sigma).png().toBuffer();
    case 'motion': {
      const k = o.length | 1, ang = ((o.angle || 0) * Math.PI) / 180, mid = (k - 1) / 2;
      const kernel = new Array(k * k).fill(0);
      for (let t = -mid; t <= mid; t += 0.5) {
        const x = Math.round(mid + t * Math.cos(ang)), y = Math.round(mid - t * Math.sin(ang));
        kernel[y * k + x] = 1;
      }
      const scale = kernel.reduce((a, b) => a + b, 0);
      return sharp(buf).convolve({ width: k, height: k, kernel, scale }).png().toBuffer();
    }
    case 'glare': {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>
        <radialGradient id="g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity="${o.strength}"/>
        <stop offset="0.45" stop-color="#fff" stop-opacity="${o.strength * 0.55}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="${o.cx * w}" cy="${o.cy * h}" rx="${o.rx * w}" ry="${o.ry * h}" fill="url(#g)" transform="rotate(-20 ${o.cx * w} ${o.cy * h})"/></svg>`;
      return sharp(buf).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
    }
    case 'lowlight': {
      const vig = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="v" cx="50%" cy="45%" r="75%">
        <stop offset="0.4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient></defs>
        <rect width="100%" height="100%" fill="url(#v)"/></svg>`;
      const dark = await sharp(buf).modulate({ brightness: o.brightness }).linear(0.9, -6).png().toBuffer();
      return sharp(dark).composite([{ input: Buffer.from(vig) }]).png().toBuffer();
    }
    case 'lowres': return sharp(buf).resize({ width: w >= h ? o.longEdge : undefined, height: h > w ? o.longEdge : undefined }).png().toBuffer();
    case 'jpeg': return sharp(await sharp(buf).jpeg({ quality: o.quality }).toBuffer()).png().toBuffer();
    case 'crop': {
      const left = Math.round(o.left * w), top = Math.round(o.top * h);
      return sharp(buf).extract({ left, top, width: Math.min(w - left, Math.round(o.width * w)), height: Math.min(h - top, Math.round(o.height * h)) }).png().toBuffer();
    }
    default: throw new Error(`unknown op ${o.op}`);
  }
}
const run = async (file, ops) => { let b = fs.readFileSync(file); for (const o of ops) b = await applyOp(b, o); return b; };

const only = process.argv.slice(2);
for (const id of fs.readdirSync(ROOT).sort()) {
  if (only.length && !only.includes(id)) continue;
  const mf = path.join(ROOT, id, 'meta.json');
  if (!fs.existsSync(mf)) continue;
  const meta = JSON.parse(fs.readFileSync(mf, 'utf8'));
  if (meta.source !== 'synthetic') continue;
  const dir = path.join(ROOT, id);
  for (let i = 1; i <= (meta.pages || 1); i++) {
    if (meta.degrade?.length) {
      const src = path.join(dir, `render/page-${i}.png`);
      if (fs.existsSync(src)) { fs.writeFileSync(path.join(dir, `image-${i}.png`), await run(src, meta.degrade)); console.log(`${id}: image-${i}.png (degraded)`); }
    }
    for (const v of meta.variants || []) {
      const src = fs.existsSync(path.join(dir, `render/page-${i}.png`)) ? path.join(dir, `render/page-${i}.png`) : path.join(dir, `image-${i}.png`);
      fs.mkdirSync(path.join(dir, 'variants'), { recursive: true });
      fs.writeFileSync(path.join(dir, `variants/${v.name}-${i}.png`), await run(src, v.ops)); console.log(`${id}: variants/${v.name}-${i}.png`);
    }
  }
}
await browser?.close();
