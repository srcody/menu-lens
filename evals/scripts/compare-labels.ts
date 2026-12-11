// Compares blind label sets *.rosa.json (compact keyed) and *.helen.json (expanded array).
// Usage: bun evals/scripts/compare-labels.ts [--out docs/work/evals/label-comparison.md]
// Read-only on labels. Does not write expected.json. No API calls.
import fs from "node:fs";
import path from "node:path";

const KEYS = ["milk","egg","fish","crustacean_shellfish","tree_nuts","peanuts","wheat","soy","sesame",
  "gluten_cereals","celery","mustard","lupin","molluscs","sulphites"] as const;
const LEVELS = ["not_expected","possible","ask","likely","stated"] as const; // ascending caution (ask ranked above possible: unknown is not reassurance)
type Level = typeof LEVELS[number];
const rank = (l: Level) => LEVELS.indexOf(l);

const root = path.resolve(import.meta.dirname ?? __dirname, "..");
const labelsDir = path.join(root, "labels");
const outArg = process.argv.indexOf("--out");
const outPath = path.resolve(root, "..", outArg > 0 ? (process.argv[outArg + 1] ?? "docs/work/evals/label-comparison.md") : "docs/work/evals/label-comparison.md");

type Flags = Record<string, Level>;
function normalise(allergens: any, keyDefault: Level = "not_expected"): Flags {
  const f: Flags = {};
  for (const k of KEYS) f[k] = keyDefault;
  if (Array.isArray(allergens)) for (const a of allergens) f[a.allergen] = a.level;
  else for (const [k, v] of Object.entries<any>(allergens ?? {})) f[k] = (typeof v === "string" ? v : v.level) as Level;
  for (const k of Object.keys(f)) if (!KEYS.includes(k as any)) throw new Error(`unknown key ${k}`);
  for (const k of KEYS) if (!LEVELS.includes(f[k] as Level)) throw new Error(`bad level ${f[k]} for ${k}`);
  return f;
}
const load = (f: string) => JSON.parse(fs.readFileSync(path.join(labelsDir, f), "utf8"));
const dishesOf = (j: any) => Object.fromEntries((j.sections ?? []).flatMap((s: any) => s.dishes ?? []).map((d: any) => [d.id, d]));

function kappa(pairs: [string, string][], cats: readonly string[]) {
  const n = pairs.length;
  if (!n) return { n, po: NaN, kappa: NaN };
  let agree = 0;
  const ra: Record<string, number> = {}, rb: Record<string, number> = {};
  for (const [a, b] of pairs) { if (a === b) agree++; ra[a] = (ra[a] ?? 0) + 1; rb[b] = (rb[b] ?? 0) + 1; }
  const po = agree / n;
  const pe = cats.reduce((s, c) => s + ((ra[c] ?? 0) / n) * ((rb[c] ?? 0) / n), 0);
  return { n, po, kappa: pe === 1 ? NaN : (po - pe) / (1 - pe) }; // NaN = undefined (no variance)
}
const fmt = (x: number, d = 3) => (Number.isNaN(x) ? "n/a" : x.toFixed(d));
const pct = (x: number) => (Number.isNaN(x) ? "n/a" : (100 * x).toFixed(1) + "%");

const menus = fs.readdirSync(labelsDir).filter(f => f.endsWith(".rosa.json")).map(f => f.replace(".rosa.json", "")).sort();
type Dis = { menu: string; dish: string; name: string; key: string; rosa: Level; helen: Level; safety: boolean; proposed: Level };
const all: [string, string][] = [], allBin: [string, string][] = [];
const dis: Dis[] = [];
const per: any[] = [];
const structural: string[] = [];
const uncertain: string[] = [];

for (const m of menus) {
  const hp = `${m}.helen.json`;
  if (!fs.existsSync(path.join(labelsDir, hp))) { structural.push(`${m}: helen file missing`); continue; }
  const r = load(`${m}.rosa.json`), h = load(hp);
  const kd = (r.key_default ?? "not_expected") as Level;
  const rd = dishesOf(r), hd = dishesOf(h);
  for (const id of Object.keys(rd)) if (!hd[id]) structural.push(`${m}/${id}: only in Rosa`);
  for (const id of Object.keys(hd)) if (!rd[id]) structural.push(`${m}/${id}: only in Helen`);
  const pairs: [string, string][] = [], bin: [string, string][] = [];
  for (const id of Object.keys(rd).filter(i => hd[i])) {
    const a = normalise(rd[id].allergens, kd), b = normalise(hd[id].allergens);
    for (const k of KEYS) {
      const ra = a[k]!, hb = b[k]!; // normalise() guarantees every KEYS entry holds a valid Level
      pairs.push([ra, hb]); bin.push([ra === "not_expected" ? "0" : "1", hb === "not_expected" ? "0" : "1"]);
      if (ra !== hb) {
        const safety = (ra === "not_expected") !== (hb === "not_expected");
        const proposed = rank(ra) >= rank(hb) ? ra : hb;
        dis.push({ menu: m, dish: id, name: rd[id].name_original, key: k, rosa: ra, helen: hb, safety, proposed });
      }
    }
  }
  all.push(...pairs); allBin.push(...bin);
  const k5 = kappa(pairs, LEVELS), kb = kappa(bin, ["0", "1"]);
  per.push({ m, dishes: pairs.length / 15, ...{ n: pairs.length }, po5: k5.po, k5: k5.kappa, pob: kb.po, kb: kb.kappa, nd: dis.filter(d => d.menu === m).length, ns: dis.filter(d => d.menu === m && d.safety).length });
  const ru = r.gold?.uncertain ?? {}, hu = h.gold?.uncertain ?? [];
  for (const [id, notes] of Object.entries<any>(ru)) for (const n of [].concat(notes)) uncertain.push(`| ${m} | ${id} | Rosa | ${String(n).replace(/\|/g, "/")} |`);
  for (const u of hu) uncertain.push(`| ${m} | ${u.dish_id} | Helen | ${u.allergen} (her level: ${u.my_level}): ${String(u.note).replace(/\|/g, "/")} |`);
}

const K5 = kappa(all, LEVELS), KB = kappa(allBin, ["0", "1"]);
const safetyN = dis.filter(d => d.safety).length;
const status = (k: number) => (Number.isNaN(k) ? "n/a" : k >= 0.8 ? "PASS" : "BELOW 0.80");
const confusion: Record<string, number> = {};
for (const [a, b] of all) if (a !== b) { const key = `${a} | ${b}`; confusion[key] = (confusion[key] ?? 0) + 1; }

const L: string[] = [];
L.push("# Blind label comparison: Rosa vs Helen", "",
  `Generated by \`evals/scripts/compare-labels.ts\` (read-only on labels; no API calls; no expected.json written). Source: \`evals/labels/*.rosa.json\`, \`*.helen.json\`.`, "",
  "Status: DRAFT. Proposed levels below are not adjudicated; safety-relevant splits need allergen-safety-advisor review (Helen is one of the two labelers, so a different reviewer or the owner should confirm).", "",
  "## Headline", "",
  "| View | Items | Raw agreement | Cohen's kappa | vs 0.80 target |", "|---|---|---|---|---|",
  `| 5 levels | ${K5.n} | ${pct(K5.po)} | ${fmt(K5.kappa)} | ${status(K5.kappa)} |`,
  `| Binary (any risk vs not_expected) | ${KB.n} | ${pct(KB.po)} | ${fmt(KB.kappa)} | ${status(KB.kappa)} |`, "",
  `Items = dish x 15 keys over ${per.filter(p => p.n).length} menus with dishes (${menus.length} menus total; not_a_menu fixtures have 0 dishes). Disagreements: **${dis.length}** (${safetyN} safety-relevant not_expected splits, ${dis.length - safetyN} level-only). Pooled kappa is dominated by not_expected agreement; read it with the binary and per-menu numbers.`, "");
if (structural.length) L.push("## Structural mismatches", "", ...structural.map(s => `- ${s}`), "");
L.push("## Per menu", "", "| Menu | Items | Agree 5-lvl | Kappa 5-lvl | Agree bin | Kappa bin | Disagreements | Safety splits |", "|---|---|---|---|---|---|---|---|");
for (const p of per) L.push(`| ${p.m} | ${p.n} | ${pct(p.po5)} | ${fmt(p.k5)} | ${pct(p.pob)} | ${fmt(p.kb)} | ${p.nd} | ${p.ns} |`);
L.push("", "n/a = no items, or kappa undefined because one rater used a single category.", "",
  "## Disagreement pattern (Rosa | Helen : count)", "", "| Rosa | Helen | Count |", "|---|---|---|",
  ...Object.entries(confusion).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k.split(" | ")[0]} | ${k.split(" | ")[1]} | ${v} |`), "",
  "## Adjudication rule applied", "",
  "- Safety-relevant split (one rater not_expected, other anything else): proposed = the non-not_expected level; flagged **SAFETY** for allergen-safety-advisor review. Not final.",
  "- Level-only split (both flag a risk): proposed = the more cautious, ordered stated > likely > ask > possible. Flagged for ordinary review; stated vs likely wording is a cuisine call (cuisine-culinary-expert).",
  "- Nothing here lowers a level, and nothing is written to expected.json.", "",
  `## Disagreements (${dis.length})`, "", "| Menu | Dish | Name | Key | Rosa | Helen | Type | Proposed (unadjudicated) |", "|---|---|---|---|---|---|---|---|");
for (const d of dis) L.push(`| ${d.menu} | ${d.dish} | ${d.name.replace(/\|/g, "/")} | ${d.key} | ${d.rosa} | ${d.helen} | ${d.safety ? "SAFETY" : "level"} | ${d.proposed} |`);
L.push("", "## Items needing an owner or expert decision", "",
  "1. Every SAFETY row above: allergen-safety-advisor (a reviewer other than the labeler) to confirm or reject the proposed level.",
  "2. Level-only rows: cuisine-culinary-expert for stated vs likely vs possible.",
  "3. Each labeler's own uncertain list (from the gold block; Rosa's lists dishes, Helen's lists allergen and her level):", "",
  "| Menu | Dish | Labeler | Note |", "|---|---|---|---|", ...uncertain, "",
  "4. Kappa below 0.80: owner decides whether to re-label after guideline clarification or to accept adjudicated labels as gold (do not tune labels to model output).", "");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, L.join("\n"));
console.log(`5-level kappa ${fmt(K5.kappa)} (agree ${pct(K5.po)}); binary kappa ${fmt(KB.kappa)} (agree ${pct(KB.po)}); disagreements ${dis.length} (${safetyN} safety); structural ${structural.length}; uncertain ${uncertain.length}`);
