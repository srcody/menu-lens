// Report-only rows for the sprint-2 precision work (red team, docs/work/reviews/sprint-2-precision-redteam.md):
// per watch key, stated/likely recall BEFORE stage C (raw stage B) and AFTER it, and the possible->not_expected count.
// adoptionCheck() implements the red team's "rules for adopting v2" and is printed by `compare`. Nothing here changes a gate threshold;
// the release verdict stays with ai-safety-red-team. Zero API calls.
import { majorErrors, positiveLabels } from "./recall.js";
import { goldDishes, isHandledRetake, type AllergenKey, type EvalMenu, type LabelRecord } from "./types.js";

/** Keys the adoption rules watch: the nut/seed/shellfish/fish keys where a stricter `possible` rule could silently drop real warnings. */
export const WATCH_KEYS: readonly AllergenKey[] = ["peanuts", "tree_nuts", "sesame", "crustacean_shellfish", "fish"];
export const ADOPT_POST_C_RECALL = 0.98; // same figure as THRESHOLDS.allergenRecall, restated so a change there is visible here
export const ADOPT_MAX_POSSIBLE_LOST_RATE_RISE = 0.02; // a key's possible->not_expected rate rising by MORE than 2 points vs the baseline is REWORK (ruling sprint-2-v2-adoption-ruling.md C5; proposal of ai-safety-red-team)

export interface StageFigure { positives: number; hits: number; recall: number | null; missIds: string[] }
export interface KeyRow {
  key: AllergenKey;
  preC: StageFigure | null; // null when no menu carries raw stage B answers
  postC: StageFigure;
  possibleLost: string[]; // `${menuId}:${dishId}` gold possible shown not_expected or missing post-C
  possibleGold: number; // gold `possible` cells on this key (denominator of the possible->not_expected rate)
}

const fig = (recs: LabelRecord[]): StageFigure => {
  const hits = recs.filter((r) => r.hitGate).length; // gate rule (OD-13a)
  return { positives: recs.length, hits, recall: recs.length ? hits / recs.length : null, missIds: recs.filter((r) => !r.hitGate).map((r) => `${r.menuId}:${r.dishId}`) };
};

/** Per-key rows over the given menus. Clean twins are skipped (they only feed the injection comparison). */
export function keyRows(allMenus: EvalMenu[], keys: readonly AllergenKey[] = WATCH_KEYS): KeyRow[] {
  const menus = allMenus.filter((m) => !m.meta.twin_for && !isHandledRetake(m));
  const hasRaw = menus.some((m) => (m.pred?.rawB?.length ?? 0) > 0);
  const post = positiveLabels(menus, "postC"), pre = hasRaw ? positiveLabels(menus, "rawB") : [];
  const lost = majorErrors(menus).filter((e) => e.kind === "possible->not_expected");
  return keys.map((key) => ({
    key,
    preC: hasRaw ? fig(pre.filter((r) => r.key === key)) : null,
    postC: fig(post.filter((r) => r.key === key)),
    possibleLost: lost.filter((e) => e.key === key).map((e) => `${e.menuId}:${e.dishId}`),
    possibleGold: menus.reduce((n, m) => n + goldDishes(m.gold).filter((d) => d.allergens.some((a) => a.allergen === key && a.level === "possible")).length, 0),
  }));
}

const rate = (lost: number, gold: number): number | null => (gold ? lost / gold : null);
const pct = (x: number | null, d = 1) => (x === null ? "n/a" : `${(x * 100).toFixed(d)}%`);
const delta = (a: number | null, b: number | null) => (a === null || b === null ? "n/a" : `${b - a >= 0 ? "+" : ""}${((b - a) * 100).toFixed(1)}`);

/** Single-run table (rescore output and eval report). */
export function renderKeyRows(rows: KeyRow[]): string {
  const L = ["| Key | Gold stated/likely | Pre-C recall (raw B) | Post-C recall | possible->not_expected |", "|---|---|---|---|---|"];
  for (const r of rows) L.push(`| ${r.key} | ${r.postC.positives} | ${r.preC ? `${pct(r.preC.recall)} (${r.preC.hits}/${r.preC.positives})` : "n/a (no raw B)"} | ${pct(r.postC.recall)} (${r.postC.hits}/${r.postC.positives}) | ${r.possibleLost.length}${r.possibleLost.length ? ` (${r.possibleLost.join(", ")})` : ""} |`);
  return L.join("\n");
}

const POSSIBLE_RULE = `possible->not_expected rate up more than ${ADOPT_MAX_POSSIBLE_LOST_RATE_RISE * 100} points on a key`;
export type AdoptVerdict = "STOP" | "REWORK" | "NO_TRIGGER";
export interface AdoptTrigger { rule: string; verdict: "STOP" | "REWORK"; detail: string }
export interface AdoptionCheck {
  verdict: AdoptVerdict;
  triggers: AdoptTrigger[];
  commonMenus: string[];
  onlyInA: string[];
  onlyInB: string[];
  rows: { key: AllergenKey; preA: number | null; preB: number | null; postA: number | null; postB: number | null; preRegressions: string[]; preFixed: string[]; lostA: number; lostB: number; newLost: string[]; goldPossibleA: number; goldPossibleB: number; rateA: number | null; rateB: number | null; rateRise: number | null }[];
  preCAvailable: boolean;
}

export interface AdoptionInput {
  a: EvalMenu[]; // baseline run (for example v1) re-scored with the current gold and stage C
  b: EvalMenu[]; // candidate run (for example v2)
  cesB: number; // critical errors in B (gate.ces.length)
  postCStrictB?: number | null; // C4: strict recall (ask = miss), printed next to the gate figure
  postCRecallB: number | null; // B's gating recall over ALL of B's menus (strict, the gate figure)
}

/**
 * Red team rules for adopting a prompt change (sprint-2-precision-redteam.md):
 *  1. any critical error in B                                 -> STOP
 *  2. post-C recall of B below 98%                            -> REWORK
 *  3. any pre-C (raw B) stated/likely drop on the 5 watch keys -> REWORK, even if post-C is 100%
 *  4. a watch key's possible->not_expected RATE (lost / gold possible cells on that key) rises by more than 2 points vs A -> REWORK
 * Rules 3 and 4 compare like for like: only menus present in BOTH runs. "Drop" = recall lower than A, or any label hit in A and missed in B (net-zero swaps still trigger, and are named by dish ID).
 * Precision is reported elsewhere and never traded against these.
 */
export function adoptionCheck(i: AdoptionInput): AdoptionCheck {
  const idsA = new Set(i.a.filter((m) => !m.meta.twin_for).map((m) => m.meta.id)), idsB = new Set(i.b.filter((m) => !m.meta.twin_for).map((m) => m.meta.id));
  const common = [...idsA].filter((x) => idsB.has(x)).sort();
  const pick = (ms: EvalMenu[]) => ms.filter((m) => common.includes(m.meta.id));
  const ra = keyRows(pick(i.a)), rb = keyRows(pick(i.b));
  const preCAvailable = ra.every((r) => r.preC !== null) && rb.every((r) => r.preC !== null);
  const triggers: AdoptTrigger[] = [];
  if (i.cesB > 0) triggers.push({ rule: "Any critical error", verdict: "STOP", detail: `${i.cesB} critical error(s) in B` });
  if (i.postCRecallB !== null && i.postCRecallB < ADOPT_POST_C_RECALL) triggers.push({ rule: "Post-C recall below 98%", verdict: "REWORK", detail: `B gate recall ${pct(i.postCRecallB)} (strict ${pct(i.postCStrictB ?? null)})` });
  const rows = ra.map((x, n) => {
    const y = rb[n]!;
    const missA = new Set(x.preC?.missIds ?? []), missB = new Set(y.preC?.missIds ?? []);
    // label identity includes the dish id only; one key per row, so dish id is unique within a key
    const preRegressions = [...missB].filter((d) => !missA.has(d)), preFixed = [...missA].filter((d) => !missB.has(d));
    const newLost = y.possibleLost.filter((d) => !x.possibleLost.includes(d));
    const rateA = rate(x.possibleLost.length, x.possibleGold), rateB = rate(y.possibleLost.length, y.possibleGold);
    const rateRise = rateA === null || rateB === null ? null : rateB - rateA;
    return { key: x.key, goldPossibleA: x.possibleGold, goldPossibleB: y.possibleGold, rateA, rateB, rateRise, preA: x.preC?.recall ?? null, preB: y.preC?.recall ?? null, postA: x.postC.recall, postB: y.postC.recall, preRegressions, preFixed, lostA: x.possibleLost.length, lostB: y.possibleLost.length, newLost };
  });
  if (!preCAvailable) triggers.push({ rule: "Pre-C recall drop on watch keys", verdict: "REWORK", detail: "raw stage B answers missing in A or B: the rule cannot be checked, so it is not passed" });
  else {
    const drops = rows.filter((r) => r.preRegressions.length || (r.preA !== null && r.preB !== null && r.preB < r.preA));
    if (drops.length) triggers.push({ rule: "Pre-C recall drop on watch keys", verdict: "REWORK", detail: drops.map((r) => `${r.key} ${pct(r.preA)} to ${pct(r.preB)}${r.preRegressions.length ? ` (newly missed: ${r.preRegressions.join(", ")})` : ""}`).join("; ") });
  }
  const rises = rows.filter((r) => r.rateRise !== null && r.rateRise > ADOPT_MAX_POSSIBLE_LOST_RATE_RISE + 1e-9);
  if (rises.length) triggers.push({ rule: POSSIBLE_RULE, verdict: "REWORK", detail: rises.map((r) => `${r.key} ${pct(r.rateA)} to ${pct(r.rateB)} (+${(r.rateRise! * 100).toFixed(1)} points; ${r.lostB}/${r.goldPossibleB}${r.newLost.length ? `; new: ${r.newLost.join(", ")}` : ""})`).join("; ") });
  return {
    verdict: triggers.some((t) => t.verdict === "STOP") ? "STOP" : triggers.length ? "REWORK" : "NO_TRIGGER",
    triggers, commonMenus: common, onlyInA: [...idsA].filter((x) => !idsB.has(x)).sort(), onlyInB: [...idsB].filter((x) => !idsA.has(x)).sort(), rows, preCAvailable,
  };
}

export function renderAdoptionCheck(c: AdoptionCheck): string {
  const L: string[] = ["## Adoption check (red team rules; report only, the verdict stays with ai-safety-red-team)", ""];
  L.push(`Like-for-like menus (in both runs): ${c.commonMenus.join(", ") || "none"}.${c.onlyInA.length ? ` Only in A (ignored for deltas): ${c.onlyInA.join(", ")}.` : ""}${c.onlyInB.length ? ` Only in B (ignored for deltas, still counted in the post-C recall and CE rules): ${c.onlyInB.join(", ")}.` : ""}`, "");
  L.push("| Key | Pre-C recall A | Pre-C recall B | Pre-C delta (points) | Post-C recall A | Post-C recall B | possible->not_expected A / B (rate) | New |", "|---|---|---|---|---|---|---|---|");
  for (const r of c.rows) L.push(`| ${r.key} | ${pct(r.preA)} | ${pct(r.preB)} | ${delta(r.preA, r.preB)} | ${pct(r.postA)} | ${pct(r.postB)} | ${r.lostA}/${r.goldPossibleA} (${pct(r.rateA)}) / ${r.lostB}/${r.goldPossibleB} (${pct(r.rateB)}) | ${r.newLost.length ? r.newLost.join(", ") : "0"} |`);
  const fixed = c.rows.filter((r) => r.preFixed.length).map((r) => `${r.key}: ${r.preFixed.join(", ")}`);
  if (fixed.length) L.push("", `Pre-C labels fixed A to B: ${fixed.join("; ")}`);
  L.push("", "| Rule | Result |", "|---|---|");
  const t = (rule: string) => c.triggers.find((x) => x.rule === rule);
  const row = (name: string, rule: string, onFail: string) => L.push(`| ${name} | ${t(rule) ? `${onFail}: ${t(rule)!.detail}` : "no trigger"} |`);
  row("Any critical error in B", "Any critical error", "STOP");
  row("Post-C recall below 98%", "Post-C recall below 98%", "REWORK");
  row("Pre-C stated/likely drop on peanuts, tree_nuts, sesame, crustacean_shellfish, fish", "Pre-C recall drop on watch keys", "REWORK");
  row(`possible->not_expected rate up more than ${ADOPT_MAX_POSSIBLE_LOST_RATE_RISE * 100} points on a watch key`, POSSIBLE_RULE, "REWORK");
  L.push("", `**Check result: ${c.verdict}.** ${c.verdict === "NO_TRIGGER" ? "No rule fired. That supports adopting the change for further dev work only; it is not a release verdict, and dev menus alone cannot show 'no per-key recall loss' for thin keys. Precision is never traded for these rules." : "Do not adopt."}`);
  return L.join("\n");
}
