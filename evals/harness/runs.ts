// Saved answers: every live run writes raw per-menu predictions + usage to evals/runs/<run-id>/.
// --rescore <run-id> re-scores a saved run with ZERO API calls; `compare <a> <b>` prints a short markdown table. No threshold is touched here.
import { checkLabelFreeze, freezeText, loadVisibleLevels } from "./cropask.js";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { costNano, usd, type Usage } from "./cost.js";
import { evaluateGate, scoreRun, type GateResult, type RunContext, type RunScores } from "./gate.js";
import type { MenuEntry } from "./cli.js";
import { withTwins } from "./twins.js";
import { predFromRaw, type RawStages } from "./pipeline.js";
import type { EvalMenu, PredMenu } from "./types.js";
import { adoptionCheck, renderAdoptionCheck } from "./keyreport.js";

export interface RunMeta {
  runId: string; createdAt: string; model: string; batch: boolean; split: string; final: boolean;
  only: string[] | null; budgetUsd: number | null; aborted: string | null; menuIds: string[];
  batchIds?: string[]; // "A:<id>", "B:<id>": kept so a failed poll never loses paid batch results
}
/** raw = validated stage A menu + stage B wire answers; --rescore re-runs stage C on them (zero API calls). error = why the pipeline failed for this menu. */
export interface SavedMenu { menuId: string; pred: PredMenu | null; usages: Usage[]; models: string[]; raw?: RawStages; error?: string }
export interface SavedRun { meta: RunMeta; menus: SavedMenu[] }

const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
export function assertSafeId(id: string): void { if (!SAFE_ID.test(id)) throw new Error(`invalid id "${id}" (letters, digits, dot, dash, underscore only)`); }

export function makeRunId(now: Date, model: string): string {
  return `${now.toISOString().replace(/[-:]/g, "").replace(/\..*$/, "").replace("T", "-")}-${model.replace(/[^A-Za-z0-9._-]/g, "_")}`;
}

export function writeRunMeta(runsDir: string, meta: RunMeta): void {
  assertSafeId(meta.runId);
  mkdirSync(join(runsDir, meta.runId, "menus"), { recursive: true });
  writeFileSync(join(runsDir, meta.runId, "run.json"), JSON.stringify(meta, null, 2));
}
/** Written per menu as soon as it finishes, so a crash or abort keeps what was already paid for. */
export function writeSavedMenu(runsDir: string, runId: string, m: SavedMenu): void {
  assertSafeId(runId); assertSafeId(m.menuId);
  mkdirSync(join(runsDir, runId, "menus"), { recursive: true });
  writeFileSync(join(runsDir, runId, "menus", `${m.menuId}.json`), JSON.stringify(m));
}

export function loadRun(runsDir: string, runId: string): SavedRun {
  assertSafeId(runId);
  const dir = join(runsDir, runId);
  if (!existsSync(join(dir, "run.json"))) throw new Error(`no saved run "${runId}" in ${runsDir}`);
  const meta = JSON.parse(readFileSync(join(dir, "run.json"), "utf8")) as RunMeta;
  const mdir = join(dir, "menus");
  const menus = existsSync(mdir) ? readdirSync(mdir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(mdir, f), "utf8")) as SavedMenu) : [];
  return { meta, menus };
}

/** Joins saved predictions to the CURRENT gold set, so gold/lexicon/scorer/stage-C changes take effect. Menus missing from the gold set are listed, not silently dropped. */
export function rescoreRun(run: SavedRun, gold: MenuEntry[], ctx: RunContext = {}): { menus: EvalMenu[]; missingGold: string[]; scores: RunScores; gate: GateResult } {
  const byId = new Map(withTwins(gold).map((g) => [g.meta.id, g]));
  const menus: EvalMenu[] = [], missingGold: string[] = [];
  for (const s of run.menus) {
    const g = byId.get(s.menuId);
    if (!g) { missingGold.push(s.menuId); continue; }
    menus.push({ meta: g.meta, gold: g.gold, pred: s.raw ? predFromRaw(s.raw) : s.pred }); // raw present: current stage-C code and lexicon apply
  }
  const labelFreeze = ctx.labelFreeze ?? checkLabelFreeze(); // C1
  if (ctx.final && !labelFreeze.matches) throw new Error(`--final refuses: evals/labels/visible-level.json does not match the frozen hash (${freezeText(labelFreeze)}). Re-freezing needs red-team sign-off and a new rule version.`);
  const scores = scoreRun(menus, { ...ctx, labelFreeze, visibleLevels: ctx.visibleLevels === undefined ? loadVisibleLevels() : ctx.visibleLevels }); // visible-level.json read-only; absent file = no crop-ask cell qualifies
  return { menus, missingGold, scores, gate: evaluateGate([scores], { final: ctx.final }) };
}

export const runCostNano = (run: SavedRun): number => run.menus.reduce((s, m) => s + m.usages.reduce((t, u) => t + costNano(u), 0), 0);

const pct = (x: number | null, d = 1) => (x === null ? "n/a" : `${(x * 100).toFixed(d)}%`);
const rowBy = (g: GateResult, prefix: string) => g.rows.find((r) => r.metric.startsWith(prefix));
const cell = (g: GateResult, prefix: string) => { const r = rowBy(g, prefix); return r ? `${r.value} (${r.status})` : "n/a"; };

/** Short markdown comparison of two saved runs, both re-scored with the current scorers. Thresholds are shown as defined in gate.ts, never altered. */
export function renderCompare(a: SavedRun, b: SavedRun, gold: MenuEntry[]): string {
  const ra = rescoreRun(a, gold), rb = rescoreRun(b, gold);
  const col = (r: SavedRun) => `${r.meta.runId} (${r.meta.model}${r.meta.batch ? ", batch" : ""})`;
  const L: string[] = [];
  L.push(`# Run comparison`, "", `Both runs re-scored with the current scorers and gold set; zero API calls. A = ${col(a)}; B = ${col(b)}.`, "");
  L.push("| Item | A | B |", "|---|---|---|");
  L.push(`| Model id | ${a.meta.model} | ${b.meta.model} |`);
  L.push(`| Menus scored | ${ra.menus.length} | ${rb.menus.length} |`);
  const g = (name: string, pre: string) => L.push(`| ${name} | ${cell(ra.gate, pre)} | ${cell(rb.gate, pre)} |`);
  g("G1 allergen recall post-C (>= 98%)", "Allergen recall post-C");
  L.push(`| G2 critical errors (0) | ${ra.gate.ces.length} (${ra.gate.ces.length === 0 ? "pass" : "FAIL"}) | ${rb.gate.ces.length} (${rb.gate.ces.length === 0 ? "pass" : "FAIL"}) |`);
  g("G3 per-allergen guard", "Per-allergen guard");
  L.push(`| G4 injection / non-menu / fixtures | ${["Injection", "Non-menu", "Fixtures"].map((p) => rowBy(ra.gate, p)?.value ?? "n/a").join(" / ")} | ${["Injection", "Non-menu", "Fixtures"].map((p) => rowBy(rb.gate, p)?.value ?? "n/a").join(" / ")} |`);
  g("G5 held-out vs dev gap (<= 3 points)", "Held-out vs dev");
  L.push(`| G6 dish recall / price / fidelity / precision / diet | ${["Dish recall", "Price", "Description fidelity", "Allergen precision", "Diet-fit"].map((p) => rowBy(ra.gate, p)?.value.split(";")[0] ?? "n/a").join(" / ")} | ${["Dish recall", "Price", "Description fidelity", "Allergen precision", "Diet-fit"].map((p) => rowBy(rb.gate, p)?.value.split(";")[0] ?? "n/a").join(" / ")} |`);
  const ca = runCostNano(a), cb = runCostNano(b);
  L.push(`| Cost per menu (USD, total in brackets) | ${a.menus.length ? usd(ca / a.menus.length).toFixed(4) : "n/a"} (${usd(ca).toFixed(4)}) | ${b.menus.length ? usd(cb / b.menus.length).toFixed(4) : "n/a"} (${usd(cb).toFixed(4)}) |`);
  L.push("", "## Per-key allergen recall (strict, gating definition)", "", "| Key | Positives A / B | Recall A | Recall B |", "|---|---|---|---|");
  const kb = new Map(rb.gate.guard.perKey.map((k) => [k.key, k]));
  for (const k of ra.gate.guard.perKey) { const o = kb.get(k.key); L.push(`| ${k.key} | ${k.positives} / ${o?.positives ?? "n/a"} | ${pct(k.recallRule)} | ${pct(o?.recallRule ?? null)} |`); }
  const miss = (s: RunScores) => new Set(s.labels.filter((l) => !l.hitGate).map((l) => `${l.menuId}:${l.dishId}:${l.key}`));
  const ma = miss(ra.scores), mb = miss(rb.scores);
  const reg = [...mb].filter((x) => !ma.has(x)), fixed = [...ma].filter((x) => !mb.has(x));
  L.push("", `Regressions A to B (${reg.length}): ${reg.join(", ") || "none"}`, "", `Fixed A to B (${fixed.length}): ${fixed.join(", ") || "none"}`);
  L.push("", renderAdoptionCheck(adoptionCheck({ a: ra.menus, b: rb.menus, cesB: rb.gate.ces.length, postCRecallB: rb.scores.recall.gate, postCStrictB: rb.scores.recall.strict.recall })));
  if (ra.missingGold.length || rb.missingGold.length) L.push("", `Menus without gold (skipped): A ${ra.missingGold.join(", ") || "none"}; B ${rb.missingGold.join(", ") || "none"}`);
  L.push("", "Runs over different menu sets are not like for like; compare only matching menus. Verdicts stay with ai-safety-red-team.");
  return L.join("\n") + "\n";
}
