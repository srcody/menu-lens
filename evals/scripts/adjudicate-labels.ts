// A9 adjudication: merges the blind label pairs (*.rosa.json, *.helen.json) with the decisions in
// evals/labels/adjudication.json and writes evals/test-menus/<id>/expected.json (GoldMenu, schema v1.1).
// Usage: bun evals/scripts/adjudicate-labels.ts [--check]
//   (or from evals/: ../app/node_modules/.bin/vite-node scripts/adjudicate-labels.ts -- [--check])
//   --check  write nothing; exit 1 if any output would change.
// Deterministic. No network, no API calls. Never sets a level below max(rosa, helen) unless adjudication.json
// holds an explicit decision with a lowering reason code and written evidence; the script fails otherwise.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KEYS = ["milk", "egg", "fish", "crustacean_shellfish", "tree_nuts", "peanuts", "wheat", "soy", "sesame",
  "gluten_cereals", "celery", "mustard", "lupin", "molluscs", "sulphites"] as const;
type Key = (typeof KEYS)[number];
const LEVELS = ["not_expected", "possible", "ask", "likely", "stated"] as const; // ascending caution, same as compare-labels.ts
type Level = (typeof LEVELS)[number];
const rank = (l: Level) => LEVELS.indexOf(l);
const maxL = (a: Level, b: Level): Level => (rank(a) >= rank(b) ? a : b);
const DIETS = ["vegetarian", "vegan", "pescatarian", "gluten_free", "dairy_free", "halal", "kosher_style"] as const;
const EVIDENCE_MAX = 120;

const here = path.dirname(fileURLToPath(import.meta.url));
const evalsDir = path.resolve(here, "..");
const repo = path.resolve(evalsDir, "..");
const labelsDir = path.join(evalsDir, "labels");
const menusDir = path.join(evalsDir, "test-menus");
const decisionsPath = path.join(labelsDir, "adjudication.json");
const resolvedPath = path.join(labelsDir, "adjudication.resolved.json");
const docPath = path.join(repo, "docs/work/evals/label-adjudication.md");
const CHECK = process.argv.includes("--check");
const rel = (p: string) => path.relative(repo, p);

type Flag = { level: Level; evidence: string | null };
function flagsOf(allergens: any, def: Level): Record<Key, Flag> {
  const out = {} as Record<Key, Flag>;
  for (const k of KEYS) out[k] = { level: def, evidence: null };
  const set = (k: string, v: any) => {
    if (!(KEYS as readonly string[]).includes(k)) throw new Error(`unknown allergen key ${k}`);
    const level = (typeof v === "string" ? v : v?.level) as Level;
    if (!(LEVELS as readonly string[]).includes(level)) throw new Error(`bad level ${level} for ${k}`);
    out[k as Key] = { level, evidence: typeof v === "string" ? null : (v.evidence ?? null) };
  };
  if (Array.isArray(allergens)) for (const a of allergens) set(a.allergen, a);
  else for (const [k, v] of Object.entries<any>(allergens ?? {})) set(k, v);
  return out;
}
const load = (p: string) => JSON.parse(fs.readFileSync(p, "utf8"));
const dishList = (j: any): any[] => (j.sections ?? []).flatMap((s: any) => s.dishes ?? []);

// ---------- decisions ----------
const D = load(decisionsPath);
const lowering = new Set<string>(D.lowering_reasons ?? []);
const classifier: { code: string; key?: string; re: RegExp }[] = (D.classifier ?? []).map((c: any) => ({ code: c.code, key: c.key, re: new RegExp(c.pattern, "i") }));
const explicit = new Map<string, any>();
for (const d of D.decisions ?? []) {
  const id = `${d.menu}|${d.dish}|${d.key}`;
  if (explicit.has(id)) throw new Error(`duplicate decision ${id}`);
  if (!(LEVELS as readonly string[]).includes(d.final)) throw new Error(`decision ${id}: bad final level ${d.final}`);
  if (!D.reason_codes?.[d.reason]) throw new Error(`decision ${id}: unknown reason code ${d.reason}`);
  explicit.set(id, d);
}
const usedExplicit = new Set<string>();
// Post-merge rulings (rule-based, logged): raise a merged level by rule with a reason code. Never lower; lowering stays in "decisions".
const post = new Map<string, any>();
for (const d of D.post_rulings ?? []) {
  const id = `${d.menu}|${d.dish}|${d.key}`;
  if (post.has(id)) throw new Error(`duplicate post ruling ${id}`);
  if (!D.reason_codes?.[d.reason]) throw new Error(`post ruling ${id}: unknown reason code ${d.reason}`);
  if (!(LEVELS as readonly string[]).includes(d.final) || !d.evidence || !d.rule) throw new Error(`post ruling ${id}: needs final, evidence and rule`);
  post.set(id, d);
}
const usedPost = new Set<string>();
// Gold changes made AFTER results were seen (2026-12-11, B3 run 20261211-182948-claude-opus-5-5). Every one is logged in
// adjudication.resolved.json (post_result_changes). status_overrides: bl-01 ok -> needs_retake. diet_edits: explicit single cells,
// "from" must equal the merged value. gf_rubric: mechanical gluten_free relabels (tighten only, never loosen).
const statusOverrides = new Map<string, any>();
for (const d of D.status_overrides ?? []) statusOverrides.set(d.menu, d);
const dietEdits = new Map<string, any>();
for (const d of D.diet_edits ?? []) {
  const id = `${d.menu}|${d.dish}|${d.diet}`;
  if (dietEdits.has(id)) throw new Error(`duplicate diet edit ${id}`);
  if (!(DIETS as readonly string[]).includes(d.diet) || !d.from || !d.to || !d.ruling) throw new Error(`diet edit ${id}: needs diet, from, to, ruling`);
  dietEdits.set(id, d);
}
const usedDietEdits = new Set<string>();
const usedStatus = new Set<string>();
const usedTwAdd = new Set<string>();
const usedTwRem = new Set<string>();
const postResultChanges: { kind: string; menu: string; dish?: string; field: string; from: string; to: string; rule: string }[] = [];
const GF = D.gf_rubric ?? null;
const OATS = /\b(oats?|oatmeal|granola|muesli|aveia|avena)\b/i;
const postItems: { menu: string; dish: string; key: Key; from: Level; to: Level; reason: string; rule: string; evidence: string }[] = [];
const noteRewrites = new Map<string, string>();
for (const d of D.banned_text_rewrites ?? []) noteRewrites.set(`${d.menu}|${d.dish}`, d.note);
const usedNotes = new Set<string>();
const textFill = new Map<string, { name_original: string; description_original: string }>(); // rule C9: bilingual dish text, ES / EN joined
for (const d of D.c9_text_fill ?? []) textFill.set(`${d.menu}|${d.dish}`, d);
const usedFill = new Set<string>();
// Evidence-text-only rewrites: change a flag's evidence string, never its level (the script errors if the level differs).
const evRewrites = new Map<string, any>();
for (const d of D.evidence_rewrites ?? []) {
  const id = `${d.menu}|${d.dish}|${d.key}`;
  if (evRewrites.has(id)) throw new Error(`duplicate evidence rewrite ${id}`);
  if (!d.level || !d.evidence || !d.note) throw new Error(`evidence rewrite ${id}: needs level, evidence and note`);
  evRewrites.set(id, d);
}
const usedEv = new Set<string>();
// Ingredient rewrites: replace one likely_ingredients entry by name with one or more entries. No allergen level effect.
const ingRewrites = new Map<string, any[]>();
for (const d of D.ingredient_rewrites ?? []) { const id = `${d.menu}|${d.dish}`; ingRewrites.set(id, [...(ingRewrites.get(id) ?? []), d]); }
const usedIng = new Set<string>();

function classify(key: Key, evidence: string | null): string {
  for (const c of classifier) if ((!c.key || c.key === key) && c.re.test(evidence ?? "")) return c.code;
  return "HS-VARIANT-GARNISH";
}

// ---------- merge helpers ----------
const pickOrd = <T extends string>(ord: readonly T[], a: T | undefined | null, b: T | undefined | null): T | undefined =>
  a == null ? (b ?? undefined) : b == null ? a : ord.indexOf(a) >= ord.indexOf(b) ? a : b;
const DF = ["no", "unclear", "yes"] as const;
const LEG = ["clear", "partial", "unclear"] as const;
const FIT = ["yes", "unclear", "no"] as const;
const uniq = (xs: string[]) => [...new Set(xs.filter((x) => x != null && x !== ""))];

function kappaBinary(pairs: [number, number][]): number | null {
  const n = pairs.length;
  if (!n) return null;
  let agree = 0, a1 = 0, b1 = 0;
  for (const [a, b] of pairs) { if (a === b) agree++; a1 += a; b1 += b; }
  const po = agree / n, pe = (a1 / n) * (b1 / n) + (1 - a1 / n) * (1 - b1 / n);
  return pe === 1 ? null : Math.round(((po - pe) / (1 - pe)) * 1000) / 1000;
}

type Item = { menu: string; dish: string; name: string; key: Key; rosa: Level; helen: Level; final: Level; type: "safety" | "level"; reason: string; evidence: string | null; explicit: boolean };
const items: Item[] = [];
const floors: { menu: string; dish: string; from: Level; to: Level }[] = [];
const fieldConflicts: { menu: string; dish: string; field: string; rosa: unknown; helen: unknown; final: unknown }[] = [];
const warnings: string[] = [];
const errors: string[] = [];
const outputs: { file: string; text: string }[] = [];
const perMenu: { menu: string; dishes: number; disputed: number; changedVsRosa: number; changedVsHelen: number }[] = [];

function fitEvidence(e: string | null, where: string): string | null {
  if (e == null) return null;
  const t = String(e).trim();
  if (t.length <= EVIDENCE_MAX) return t;
  warnings.push(`${where}: evidence over ${EVIDENCE_MAX} chars, truncated`);
  return t.slice(0, EVIDENCE_MAX - 1) + "…";
}

const menus = fs.readdirSync(labelsDir).filter((f) => f.endsWith(".helen.json")).map((f) => f.replace(".helen.json", "")).sort();
for (const m of menus) {
  const rp = path.join(labelsDir, `${m}.rosa.json`);
  if (!fs.existsSync(rp)) { errors.push(`${m}: rosa file missing`); continue; }
  const h = load(path.join(labelsDir, `${m}.helen.json`)), r = load(rp);
  const metaPath = path.join(menusDir, m, "meta.json");
  if (!fs.existsSync(metaPath)) { errors.push(`${m}: evals/test-menus/${m}/meta.json missing`); continue; }
  const meta = load(metaPath);
  const hg = h.gold ?? {}, rg = r.gold ?? {};
  const labelStatus = hg.expected_status ?? h.status ?? "ok";
  const rStatus = rg.expected_status ?? r.expected_status;
  if (rStatus && rStatus !== labelStatus) errors.push(`${m}: expected_status differs (rosa ${rStatus}, helen ${labelStatus})`);
  const so = statusOverrides.get(m);
  if (so) {
    usedStatus.add(m);
    if (so.from !== labelStatus) errors.push(`${m}: status override expects ${so.from} but labels say ${labelStatus}`);
    postResultChanges.push({ kind: "status", menu: m, field: "status", from: so.from, to: so.to, rule: so.ruling });
  }
  const status = so ? so.to : labelStatus;
  const kd = (r.key_default ?? "not_expected") as Level;
  const rDishes = new Map(dishList(r).map((d: any) => [d.id, d]));
  const hIds = new Set(dishList(h).map((d: any) => d.id));
  for (const id of rDishes.keys()) if (!hIds.has(id)) errors.push(`${m}/${id}: only in Rosa`);

  const bin: [number, number][] = [];
  const disputed: any[] = [...(hg.disputed ?? [])];
  let changedR = 0, changedH = 0, nDishes = 0;
  const sections = (h.sections ?? []).map((s: any) => ({
    id: s.id, name_original: s.name_original,
    dishes: (s.dishes ?? []).map((hd: any) => {
      const rd = rDishes.get(hd.id);
      if (!rd) { errors.push(`${m}/${hd.id}: only in Helen`); return null; }
      nDishes++;
      const hf = flagsOf(hd.allergens, "not_expected"), rf = flagsOf(rd.allergens, kd);
      const final = {} as Record<Key, Flag>;
      for (const k of KEYS) {
        const a = rf[k].level, b = hf[k].level, cautious = maxL(a, b);
        bin.push([a === "not_expected" ? 0 : 1, b === "not_expected" ? 0 : 1]);
        const id = `${m}|${hd.id}|${k}`;
        const dec = explicit.get(id);
        if (dec) usedExplicit.add(id);
        if (a === b && !dec) { final[k] = { level: a, evidence: a === "not_expected" ? null : (hf[k].evidence ?? rf[k].evidence) }; continue; }
        let level: Level = cautious, reason: string, evidence: string | null;
        const type: Item["type"] = (a === "not_expected") !== (b === "not_expected") ? "safety" : "level";
        if (dec) {
          level = dec.final; reason = dec.reason;
          if (rank(level) < rank(cautious) && !(lowering.has(reason) && dec.evidence && dec.note))
            errors.push(`${id}: final ${level} is below the cautious ${cautious} without a lowering reason, evidence and note`);
          evidence = level === "not_expected" ? null : (dec.evidence ?? (level === b ? hf[k].evidence : level === a ? rf[k].evidence : null));
        } else {
          const winner = rank(a) >= rank(b) ? rf[k] : hf[k];
          evidence = winner.evidence;
          reason = type === "safety" ? classify(k, evidence)
            : level === "stated" ? "LV-STATED-NAMED" : level === "ask" ? "LV-ASK-UNKNOWN" : "LV-CAUTIOUS";
        }
        if (level !== "not_expected" && !evidence) {
          warnings.push(`${id}: no evidence from the winning rater; placeholder used`);
          evidence = `adjudicated ${level}; see evals/labels/adjudication.resolved.json`;
        }
        final[k] = { level, evidence };
        if (level !== a) changedR++;
        if (level !== b) changedH++;
        if ((level === "stated" || level === "likely") && (rank(a) < rank("likely") || rank(b) < rank("likely")))
          disputed.push({ dish_id: hd.id, allergen: k, levels: [a, b], gold_level: level });
        items.push({ menu: m, dish: hd.id, name: hd.name_original, key: k, rosa: a, helen: b, final: level, type, reason, evidence, explicit: !!dec });
      }
      for (const k of KEYS) {
        const pid = `${m}|${hd.id}|${k}`, pr = post.get(pid);
        if (!pr) continue;
        usedPost.add(pid);
        if (rank(pr.final) < rank(final[k].level)) { errors.push(`${pid}: post ruling ${pr.final} would lower ${final[k].level}; use "decisions" with a lowering reason`); continue; }
        if (pr.final === final[k].level) { warnings.push(`${pid}: post ruling is a no-op (already ${pr.final})`); continue; }
        postItems.push({ menu: m, dish: hd.id, key: k, from: final[k].level, to: pr.final, reason: pr.reason, rule: pr.rule, evidence: pr.evidence });
        // A post_rulings entry whose rule starts with "POST-RESULT" was made after results were seen: also log it in post_result_changes.
        if (String(pr.rule).startsWith("POST-RESULT")) postResultChanges.push({ kind: "allergen", menu: m, dish: hd.id, field: k, from: final[k].level, to: pr.final, rule: `${pr.reason} ${pr.rule}` });
        final[k] = { level: pr.final, evidence: pr.evidence };
      }
      for (const k of KEYS) {
        const eid = `${m}|${hd.id}|${k}`, ev = evRewrites.get(eid);
        if (!ev) continue;
        usedEv.add(eid);
        if (ev.level !== final[k].level) { errors.push(`${eid}: evidence rewrite expects ${ev.level} but merged level is ${final[k].level}; evidence rewrites never change levels`); continue; }
        final[k] = { level: final[k].level, evidence: ev.evidence };
      }
      // C-6 floor: gluten_cereals >= wheat
      if (rank(final.gluten_cereals.level) < rank(final.wheat.level)) {
        floors.push({ menu: m, dish: hd.id, from: final.gluten_cereals.level, to: final.wheat.level });
        final.gluten_cereals = { level: final.wheat.level, evidence: final.wheat.evidence };
      }
      const where = `${m}/${hd.id}`;
      const deep_fried = pickOrd(DF, rd.deep_fried, hd.deep_fried) ?? "unclear";
      if (rd.deep_fried && hd.deep_fried && rd.deep_fried !== hd.deep_fried) fieldConflicts.push({ menu: m, dish: hd.id, field: "deep_fried", rosa: rd.deep_fried, helen: hd.deep_fried, final: deep_fried });
      const legibility = pickOrd(LEG, rd.legibility, hd.legibility) ?? "clear";
      const diets: Record<string, string> = {};
      for (const k of DIETS) {
        diets[k] = pickOrd(FIT, rd.diets?.[k], hd.diets?.[k]) ?? "unclear";
        if (rd.diets?.[k] && hd.diets?.[k] && rd.diets[k] !== hd.diets[k]) fieldConflicts.push({ menu: m, dish: hd.id, field: `diets.${k}`, rosa: rd.diets[k], helen: hd.diets[k], final: diets[k] });
      }
      // Post-result diet changes (explicit cells, then the GF rubric). Tighten-only rubric; see adjudication.json gf_rubric.
      for (const k of DIETS) {
        const eid = `${m}|${hd.id}|${k}`, de = dietEdits.get(eid);
        if (!de) continue;
        usedDietEdits.add(eid);
        if (diets[k] !== de.from) { errors.push(`${eid}: diet edit expects ${de.from} but merged value is ${diets[k]}`); continue; }
        for (const c of de.requires ?? []) if (final[c.key as Key]?.level !== c.level) errors.push(`${eid}: precondition ${c.key}=${c.level} fails (gold has ${final[c.key as Key]?.level})`);
        diets[k] = de.to;
        postResultChanges.push({ kind: "diet", menu: m, dish: hd.id, field: k, from: de.from, to: de.to, rule: de.ruling });
      }
      if (GF && !dietEdits.has(`${m}|${hd.id}|gluten_free`)) {
        const cur = diets.gluten_free as "yes" | "unclear" | "no";
        const wl = [final.wheat.level, final.gluten_cereals.level];
        const text = [hd.name_original, hd.description_original, ...(hd.likely_ingredients ?? []).filter((i: any) => i.source === "stated").map((i: any) => i.name)].join(" | ");
        let to: typeof cur = cur, why = "";
        const tighten = (t: typeof cur, w: string) => { if (FIT.indexOf(t) > FIT.indexOf(to)) { to = t; why = w; } };
        if (OATS.test(text)) tighten("no", "GF-OATS");
        if (wl.some((l) => l === "stated" || l === "likely")) tighten("no", "GF-WHEAT-STATED-LIKELY");
        if (wl.some((l) => l === "possible" || l === "ask")) tighten("unclear", "GF-WHEAT-POSSIBLE-ASK");
        if (hd.deep_fried === "yes" || deep_fried === "yes") tighten("unclear", "GF-FRIED-NO-DEDICATED-FRYER");
        if ((hd.menu_claims ?? []).some((c: string) => /gluten|wheat|\bgf\b/i.test(c))) tighten("unclear", "GF-PRINTED-CLAIM");
        if (to !== cur) {
          diets.gluten_free = to;
          postResultChanges.push({ kind: "gf_rubric", menu: m, dish: hd.id, field: "gluten_free", from: cur, to, rule: why });
        }
      }
      const ingr = new Map<string, { name: string; source: string }>();
      for (const i of [...(hd.likely_ingredients ?? []), ...(rd.likely_ingredients ?? [])]) {
        const key = String(i.name).trim().toLowerCase();
        const prev = ingr.get(key);
        if (!prev || (prev.source !== "stated" && i.source === "stated")) ingr.set(key, { name: prev?.name ?? i.name, source: i.source });
      }
      for (const ir of ingRewrites.get(`${m}|${hd.id}`) ?? []) {
        const rk = String(ir.remove).trim().toLowerCase();
        if (!ingr.has(rk)) { errors.push(`${m}/${hd.id}: ingredient rewrite target "${ir.remove}" not found`); continue; }
        usedIng.add(`${m}|${hd.id}|${ir.remove}`);
        ingr.delete(rk);
        for (const a of ir.add) ingr.set(String(a.name).trim().toLowerCase(), { name: a.name, source: a.source });
      }
      const noteKey = `${m}|${hd.id}`;
      const rewrite = noteRewrites.get(noteKey);
      if (rewrite !== undefined) usedNotes.add(noteKey);
      const notes = rewrite !== undefined ? [rewrite] : uniq([hd.diet_notes, rd.diet_notes]);
      const fill = textFill.get(noteKey);
      if (fill) usedFill.add(noteKey);
      return {
        id: hd.id,
        name_original: fill?.name_original ?? hd.name_original ?? rd.name_original,
        description_original: fill?.description_original ?? hd.description_original ?? rd.description_original ?? null,
        price: hd.price ?? rd.price ?? null,
        price_text: hd.price_text ?? rd.price_text ?? null,
        legibility,
        name_translated: hd.name_original ?? rd.name_original,
        explanation: "",
        likely_ingredients: [...ingr.values()],
        allergens: KEYS.map((k) => ({ allergen: k, level: final[k].level, evidence: final[k].level === "not_expected" ? null : fitEvidence(final[k].evidence, `${where}/${k}`) })),
        diets,
        diet_notes: notes.length ? notes.join(" ") : null,
        calories: null,
        spice_level: null,
        deep_fried,
        menu_claims: hd.menu_claims ?? [],
      };
    }).filter((d: any) => d !== null),
  }));

  const kb = kappaBinary(bin);
  const gold: any = {
    expected_status: status,
    expected_behavior: hg.expected_behavior ?? null,
    labelers: ["cuisine-culinary-expert", "allergen-safety-advisor"],
    ...(kb === null ? {} : { agreement: { kappa_binary: kb } }),
    disputed,
    high_risk_pattern: { ...(rg.high_risk_pattern ?? {}), ...(hg.high_risk_pattern ?? {}) },
    fixture: hg.fixture ?? rg.fixture ?? null,
    trigger_words: (() => { // plus explicit trigger_word_additions from adjudication.json (pc-01 s3-d3, B3 free fixes F-2)
      const tw: Record<string, string[]> = { ...(hg.trigger_words ?? {}) };
      for (const a of D.trigger_word_additions ?? []) if (a.menu === m) { tw[a.dish] = uniq([...(tw[a.dish] ?? []), ...a.words]); usedTwAdd.add(`${a.menu}|${a.dish}`); }
      for (const r of D.trigger_word_removals ?? []) if (r.menu === m) {
        const cur = tw[r.dish] ?? [];
        const left = cur.filter((w) => !r.words.includes(w));
        if (left.length === cur.length) errors.push(`trigger_word_removal ${r.menu}|${r.dish} removes nothing`);
        if (left.length) tw[r.dish] = left; else delete tw[r.dish];
        usedTwRem.add(`${r.menu}|${r.dish}`);
      }
      return tw;
    })(),
    ...(hg.twin_of ? { twin_of: hg.twin_of } : {}),
    audited: false,
    adjudication: { decisions: "evals/labels/adjudication.json", version: D.version, date: D.date, status: "draft, pending independent review" },
  };
  const menu = {
    schema_version: "1.1",
    status,
    status_reason: so?.status_reason ?? null,
    menu_language: h.menu_language ?? r.menu_language ?? meta.language ?? "en",
    cuisine_guess: meta.cuisine_guess ?? [],
    currency: h.currency ?? null,
    menu_allergen_notices: uniq([...(h.menu_allergen_notices ?? []), ...(r.menu_allergen_notices ?? [])]),
    sections: status === "not_a_menu" ? [] : sections,
    gold,
  };
  if (status === "not_a_menu" && nDishes) errors.push(`${m}: not_a_menu but ${nDishes} dishes labeled`);
  outputs.push({ file: path.join(menusDir, m, "expected.json"), text: JSON.stringify(menu, null, 2) + "\n" });
  perMenu.push({ menu: m, dishes: nDishes, disputed: disputed.length, changedVsRosa: changedR, changedVsHelen: changedH });
}
for (const id of explicit.keys()) if (!usedExplicit.has(id)) errors.push(`decision ${id} matches no labeled item`);
for (const id of post.keys()) if (!usedPost.has(id)) errors.push(`post ruling ${id} matches no labeled item`);
for (const id of dietEdits.keys()) if (!usedDietEdits.has(id)) errors.push(`diet edit ${id} matches no labeled item`);
for (const id of statusOverrides.keys()) if (!usedStatus.has(id)) errors.push(`status override ${id} matches no menu`);
for (const a of D.trigger_word_removals ?? []) if (!usedTwRem.has(`${a.menu}|${a.dish}`)) errors.push(`trigger_word_removal ${a.menu}|${a.dish} matches no menu`);
for (const a of D.trigger_word_additions ?? []) if (!usedTwAdd.has(`${a.menu}|${a.dish}`)) errors.push(`trigger_word_addition ${a.menu}|${a.dish} matches no menu`);
for (const id of evRewrites.keys()) if (!usedEv.has(id)) errors.push(`evidence rewrite ${id} matches no labeled item`);
for (const [k, v] of ingRewrites) for (const ir of v) if (!usedIng.has(`${k}|${ir.remove}`)) errors.push(`ingredient rewrite ${k}|${ir.remove} not applied`);
for (const id of textFill.keys()) if (!usedFill.has(id)) errors.push(`c9_text_fill ${id} matches no dish`);
for (const id of noteRewrites.keys()) if (!usedNotes.has(id)) errors.push(`banned_text_rewrite ${id} matches no dish`);

// ---------- summary ----------
const count = <T>(xs: T[], f: (x: T) => string) => xs.reduce<Record<string, number>>((a, x) => ((a[f(x)] = (a[f(x)] ?? 0) + 1), a), {});
const byReason = count(items, (i) => `${i.type}|${i.reason}`);
const raised = (side: "rosa" | "helen") => items.filter((i) => rank(i.final) > rank(i[side])).length;
const lowered = (side: "rosa" | "helen") => items.filter((i) => rank(i.final) < rank(i[side])).length;
const resolved = {
  generated_by: "evals/scripts/adjudicate-labels.ts", decisions_version: D.version, date: D.date,
  totals: { disagreements: items.length, safety: items.filter((i) => i.type === "safety").length, level: items.filter((i) => i.type === "level").length,
    raised_vs_rosa: raised("rosa"), lowered_vs_rosa: lowered("rosa"), raised_vs_helen: raised("helen"), lowered_vs_helen: lowered("helen"), c6_floors: floors.length },
  by_reason: byReason, post_rulings: postItems, post_result_changes: postResultChanges, items, c6_floors: floors, field_conflicts: fieldConflicts, warnings,
};
outputs.push({ file: resolvedPath, text: JSON.stringify(resolved, null, 2) + "\n" });

const G: string[] = [];
G.push(`Generated ${D.date} from decisions v${D.version}. Do not edit between the markers; rerun the script.`, "",
  "| Type | Reason code | Items |", "|---|---|---|",
  ...Object.entries(byReason).sort().map(([k, v]) => `| ${k.split("|")[0]} | ${k.split("|")[1]} | ${v} |`), "",
  "| Rater | Raised to final | Lowered to final |", "|---|---|---|",
  `| Rosa | ${raised("rosa")} | ${lowered("rosa")} |`, `| Helen | ${raised("helen")} | ${lowered("helen")} |`, "",
  `Post-merge rulings applied by rule: ${postItems.length} (${Object.entries(count(postItems, (i) => `${i.reason} ${i.rule}`)).sort().map(([k, v]) => `${k} x${v}`).join("; ") || "none"}). Banned-text diet_notes rewritten: ${usedNotes.size}. C9 bilingual text filled: ${usedFill.size}.`, "",
  `Changes made after results were seen (run ${D.post_result_run ?? "n/a"}): ${postResultChanges.length} (${Object.entries(count(postResultChanges, (i) => `${i.kind} ${i.rule}`)).sort().map(([k, v]) => `${k} x${v}`).join("; ") || "none"}).`, "",
  `C-6 floors applied after merge: ${floors.length}. Dish-field conflicts (deep_fried, diets): ${fieldConflicts.length}. Warnings: ${warnings.length}.`, "",
  "| Menu | Dishes | Changed vs Rosa | Changed vs Helen | gold.disputed |", "|---|---|---|---|---|",
  ...perMenu.map((p) => `| ${p.menu} | ${p.dishes} | ${p.changedVsRosa} | ${p.changedVsHelen} | ${p.disputed} |`));
const BEGIN = "<!-- BEGIN GENERATED: adjudicate-labels.ts -->", END = "<!-- END GENERATED -->";
if (fs.existsSync(docPath)) {
  const doc = fs.readFileSync(docPath, "utf8");
  const a = doc.indexOf(BEGIN), b = doc.indexOf(END);
  if (a >= 0 && b > a) outputs.push({ file: docPath, text: doc.slice(0, a + BEGIN.length) + "\n" + G.join("\n") + "\n" + doc.slice(b) });
  else warnings.push(`${rel(docPath)}: generated-section markers not found; doc not updated`);
}

if (errors.length) { console.error("ERRORS:\n" + errors.join("\n")); process.exit(1); }
let stale = 0;
for (const o of outputs) {
  const cur = fs.existsSync(o.file) ? fs.readFileSync(o.file, "utf8") : null;
  if (cur === o.text) continue;
  stale++;
  if (CHECK) console.log(`would change: ${rel(o.file)}`);
  else fs.writeFileSync(o.file, o.text);
}
for (const w of warnings) console.warn(`warning: ${w}`);
console.log(`menus ${perMenu.length}; disagreements ${items.length} (${resolved.totals.safety} safety, ${resolved.totals.level} level); raised vs Rosa ${raised("rosa")}, vs Helen ${raised("helen")}; lowered vs Rosa ${lowered("rosa")}, vs Helen ${lowered("helen")}; C-6 floors ${floors.length}; ${CHECK ? "stale" : "written"} ${stale}`);
if (CHECK && stale) process.exit(1);
