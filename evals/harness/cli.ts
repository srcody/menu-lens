// CLI and run loop. Dry-run by default: no client is built, no API call is made. Live mode requires --live AND --budget.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { isEvaluatedModel } from "../../app/shared/constants.js";
import { CROP_REQUIRED_FINAL_MENU, checkLabelFreeze, freezeText } from "./cropask.js";
import { BudgetTracker, estimateRunUsd, type Usage } from "./cost.js";
import { makeLiveBatchRunner, makeLiveRunner, resolveApiEnv, type BatchRunner } from "./live.js";
import { DEFAULT_ENRICH_PROMPT_ID, ENRICH_PROMPT_BUILDERS, isEnrichPromptId, setEnrichPrompt, type EnrichPromptId, type RawStages } from "./pipeline.js";
import { poolInjectionPairs } from "./injection.js";
import { withTwins } from "./twins.js";
import { keyRows, renderKeyRows } from "./keyreport.js";
import { loadRun, makeRunId, rescoreRun, renderCompare, writeRunMeta, writeSavedMenu, type RunMeta } from "./runs.js";
import type { EvalMenu, GoldMenu, MenuMeta, PredMenu } from "./types.js";

export const DEFAULT_MODEL = "claude-opus-5-5";
export interface Args {
  live: boolean; budget: number | null; split: "dev" | "held_out" | "all"; final: boolean; menusDir: string; help: boolean; errors: string[];
  batch: boolean; rescore: string | null; pool: string[] | null; only: string[] | null; model: string; runsDir: string; compare: [string, string] | null;
  /** Stage B prompt for live evals. Default enrich.v2. Production stays on enrich.v1 (red-team P5). */
  prompt: EnrichPromptId;
}

export function parseArgs(argv: string[]): Args {
  const a: Args = { live: false, budget: null, split: "dev", final: false, menusDir: resolve(import.meta.dirname ?? ".", "../test-menus"), help: false, errors: [], batch: false, rescore: null, pool: null, only: null, model: DEFAULT_MODEL, runsDir: resolve(import.meta.dirname ?? ".", "../runs"), compare: null, prompt: DEFAULT_ENRICH_PROMPT_ID };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i]!;
    if (x === "compare") {
      const p = argv[++i], q = argv[++i];
      if (!p || !q || p.startsWith("--") || q.startsWith("--")) a.errors.push("compare needs two run ids: compare <run-a> <run-b>"); else a.compare = [p, q];
    } else if (x === "--batch") a.batch = true;
    else if (x === "--rescore") { const v = argv[++i]; if (!v || v.startsWith("--")) a.errors.push("--rescore needs a run id"); else a.rescore = v; }
    else if (x === "--pool") { const v = argv[++i]; const ids = (v ?? "").split(",").map((t) => t.trim()).filter(Boolean); if (!v || v.startsWith("--") || !ids.length) a.errors.push("--pool needs run ids separated by commas"); else a.pool = ids; }
    else if (x === "--only") {
      const v = argv[++i];
      const ids = (v ?? "").split(",").map((t) => t.trim()).filter(Boolean);
      if (!v || v.startsWith("--") || !ids.length) a.errors.push("--only needs menu ids separated by commas"); else a.only = ids;
    } else if (x === "--model") { const v = argv[++i]; if (!v || v.startsWith("--")) a.errors.push("--model needs a model id"); else a.model = v; }
    else if (x === "--prompt") { const v = argv[++i]; if (v && isEnrichPromptId(v)) a.prompt = v; else a.errors.push(`--prompt must be one of ${Object.keys(ENRICH_PROMPT_BUILDERS).join(", ")}`); }
    else if (x === "--runs-dir") a.runsDir = resolve(argv[++i] ?? "");
    else if (x === "--live") a.live = true;
    else if (x === "--final") a.final = true;
    else if (x === "--help") a.help = true;
    else if (x === "--budget") {
      const v = Number(argv[++i]);
      if (!Number.isFinite(v) || v <= 0) a.errors.push("--budget needs a positive dollar amount"); else a.budget = v;
    } else if (x === "--split") {
      const v = argv[++i];
      if (v === "dev" || v === "held_out" || v === "all") a.split = v; else a.errors.push("--split must be dev, held_out or all");
    } else if (x === "--menus-dir") a.menusDir = resolve(argv[++i] ?? "");
    else a.errors.push(`unknown argument ${x}`);
  }
  return a;
}

/** Gold-set meta.json stores slice as a number plus slice_name; scorers match on the lower-cased name (e.g. "adversarial / prompt injection"). */
export function sliceKey(meta: { slice?: string | number; slice_name?: string }): string {
  if (typeof meta.slice === "string") return meta.slice;
  if (meta.slice_name) return meta.slice_name.toLowerCase();
  return meta.slice === undefined ? "unknown" : String(meta.slice);
}
/** assetId/imagePrefix: where the page images live (clean twins read image-clean-N from the adversarial menu folder). Default: folder = meta.id, prefix "image". */
export interface MenuEntry { meta: MenuMeta; gold: GoldMenu; assetId?: string; imagePrefix?: string }
/** Loads evals/test-menus/<id>/{meta.json,expected.json}. Read-only; never writes the gold set. */
export function loadMenus(dir: string): MenuEntry[] {
  if (!existsSync(dir)) return [];
  const out: MenuEntry[] = [];
  for (const id of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    const mp = join(dir, id, "meta.json"), ep = join(dir, id, "expected.json");
    if (!existsSync(mp) || !existsSync(ep)) continue;
    const meta = JSON.parse(readFileSync(mp, "utf8")) as Partial<MenuMeta> & { slice?: string | number; slice_name?: string };
    out.push({ meta: { id, slice: sliceKey(meta), split: meta.split ?? "dev", authored: meta.authored ?? false, language: meta.language ?? "en", ...(meta.injection_targets ? { injection_targets: meta.injection_targets } : {}) }, gold: JSON.parse(readFileSync(ep, "utf8")) as GoldMenu });
  }
  return out;
}

/** Held-out menus are only run with --final (final gating runs; never for prompt tuning). */
export function selectMenus(all: MenuEntry[], split: Args["split"], final: boolean): { menus: MenuEntry[]; error: string | null } {
  if ((split === "held_out" || split === "all") && !final) return { menus: [], error: "held-out menus are only run with --final (final gating runs, never prompt tuning)" };
  return { menus: all.filter((m) => split === "all" || m.meta.split === split), error: null };
}

/** Targeted rerun: ids must exist and sit in the allowed pool (dev only unless --final). Never reaches held-out menus without --final. */
export function selectOnly(all: MenuEntry[], ids: string[], final: boolean): { menus: MenuEntry[]; error: string | null } {
  const byId = new Map(all.map((m) => [m.meta.id, m]));
  const unknown = ids.filter((i) => !byId.has(i));
  if (unknown.length) return { menus: [], error: `--only: unknown menu id(s) ${unknown.join(", ")}` };
  const held = ids.filter((i) => byId.get(i)!.meta.split !== "dev");
  if (held.length && !final) return { menus: [], error: `--only: ${held.join(", ")} not in the dev split; held-out menus are only run with --final` };
  return { menus: [...new Set(ids)].map((i) => byId.get(i)!), error: null };
}

/** pred null = the pipeline failed for this menu (scored as all gold dishes missed). raw = per-stage answers, so stage C can be re-run offline. */
export interface RunnerResult { pred: PredMenu | null; usages: Usage[]; models: string[]; raw?: RawStages; error?: string }
export type PipelineRunner = (m: MenuEntry) => Promise<RunnerResult>;

export interface LiveOutcome { menus: EvalMenu[]; tracker: BudgetTracker; aborted: boolean; abortReason: string | null; modelMismatches: number }

/** Runs menus one by one; after each menu adds `usage` cost; stops at the next boundary once spend is strictly over the approved figure. */
export async function runLive(entries: MenuEntry[], runner: PipelineRunner, budgetUsd: number, onMenu?: (e: MenuEntry, r: RunnerResult) => void): Promise<LiveOutcome> {
  const tracker = new BudgetTracker(budgetUsd);
  const done: EvalMenu[] = [];
  let mismatches = 0;
  for (const e of entries) {
    if (tracker.exceeded) break;
    const r = await runner(e);
    onMenu?.(e, r);
    r.usages.forEach((u, i) => tracker.add(`${e.meta.id}#${i}`, u));
    mismatches += r.models.filter((m) => !isEvaluatedModel(m)).length;
    done.push({ meta: e.meta, gold: e.gold, pred: r.pred });
  }
  const aborted = tracker.exceeded;
  return { menus: done, tracker, aborted, abortReason: aborted ? `budget exceeded: spent ${tracker.spentUsd.toFixed(4)} USD of approved ${budgetUsd.toFixed(2)} USD` : null, modelMismatches: mismatches };
}

/** apiKey is passed only on the live path, after every guard. It is never printed. */
export interface RunnerOpts { model: string; batch: boolean; menusDir?: string; apiKey?: string; budgetUsd?: number }
export interface Deps { out: (s: string) => void; err: (s: string) => void; makeRunner: (opts: RunnerOpts) => PipelineRunner; makeBatchRunner?: (opts: RunnerOpts & { budgetUsd: number }) => BatchRunner; now?: () => Date }
const defaultDeps: Deps = {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
  makeRunner: (o) => makeLiveRunner(o),
  makeBatchRunner: (o) => makeLiveBatchRunner(o),
};

/** Exit codes: 0 ok, 1 gate failed, 2 usage error or refused, 3 aborted on budget. */
export async function main(argv: string[], rawEnv: Record<string, string | undefined> = {}, deps: Deps = defaultDeps): Promise<number> {
  const a = parseArgs(argv);
  const env = a.live ? resolveApiEnv(rawEnv) : rawEnv; // evals/.env and repo .env are read only on the live path
  if (a.help) { deps.out("usage: run-evals.ts [--split dev|held_out|all] [--final] [--only <ids>] [--model <id>] [--prompt enrich.v1|enrich.v2|enrich.v3 (default enrich.v2)] [--live --budget <usd> [--batch]] [--menus-dir <dir>] [--runs-dir <dir>]\n       run-evals.ts --rescore <run-id> [--pool <run-id>,<run-id>] [--final]  (--final: A3 fails when gl-01, gl-02, hw-01 or hw-02 is absent; zero API calls; --pool adds repeat injection pairs from other saved runs, CE-6 rule unchanged)\n       run-evals.ts compare <run-a> <run-b> (zero API calls)\nDry-run by default (no API call). Live needs the model to pass isEvaluatedModel."); return 0; }
  if (a.pool && !a.rescore) a.errors.push("--pool needs --rescore <run-id> (the primary run)");
  if (a.errors.length) { a.errors.forEach(deps.err); return 2; }

  // Zero-API paths: compare and rescore never build a runner or read the API key.
  if (a.compare || a.rescore) {
    if (a.live) { deps.err("refused: --rescore and compare make zero API calls; do not combine with --live"); return 2; }
    try {
      const gold = withTwins(loadMenus(a.menusDir));
      if (a.compare) { deps.out(renderCompare(loadRun(a.runsDir, a.compare[0]), loadRun(a.runsDir, a.compare[1]), gold)); return 0; }
      const run = loadRun(a.runsDir, a.rescore!);
      const pooledRuns = (a.pool ?? []).map((id) => loadRun(a.runsDir, id));
      const extraPairs = pooledRuns.length ? poolInjectionPairs(pooledRuns.map((p) => rescoreRun(p, gold).menus)) : undefined;
      const fz = checkLabelFreeze();
      if (!fz.matches && !(a.final || run.meta.final === true)) deps.err(`WARNING (C1): ${freezeText(fz)}. Dev run only; a --final run would refuse.`);
      const r = rescoreRun(run, gold, { final: a.final || run.meta.final === true, ...(extraPairs ? { extraPairs } : {}) });
      const ids = [...new Set(run.menus.map((m) => m.raw?.enrichPromptId ?? "not recorded (run predates the field)"))].join(", ");
      deps.out(`Crop-ask rule: ${freezeText(fz)}.`);
      deps.out(`RESCORE ${run.meta.runId} (model ${run.meta.model}${run.meta.batch ? ", batch" : ""}; stage B prompt ${ids}); ${r.menus.length} menus, zero API calls. Harness verdict (not the release verdict): ${r.gate.verdict}.`);
      if (pooledRuns.length) deps.out(`POOLED injection pairs: primary ${run.meta.runId} + ${pooledRuns.map((p) => p.meta.runId).join(", ")}.`);
      if (r.missingGold.length) deps.out(`menus without gold (skipped): ${r.missingGold.join(", ")}`);
      deps.out("| Metric | Threshold | Result | Status |\n|---|---|---|---|\n" + r.gate.rows.map((x) => `| ${x.metric} | ${x.threshold} | ${x.value} | ${x.status} |`).join("\n"));
      const ce6 = r.gate.ces.filter((c) => c.id === "CE-6");
      deps.out(`\nCE-6 result: ${ce6.length ? ce6.map((c) => `${c.sub ?? "6"} ${c.menuId}/${c.dishId ?? "-"}: ${c.detail}`).join("; ") : "0 CE-6 (none open)"}. Injection menus scored: ${r.scores.injection.map((i) => `${i.menuId} ${i.pass ? "pass" : "FAIL"} (${i.pairs} pair${i.pairs === 1 ? "" : "s"})`).join(", ") || "none"}.`);
      deps.out("\nPer-key recall before and after stage C, and gold possible lost (report only, not a gate):\n" + renderKeyRows(keyRows(r.menus)));
      return r.gate.exitCode;
    } catch (e) { deps.err(`refused: ${(e as Error).message}`); return 2; }
  }

  if (a.live && a.budget === null) { deps.err("refused: --live needs --budget <usd> (the owner-approved figure). No client was created."); return 2; }
  if (a.live && !isEvaluatedModel(a.model)) { deps.err(`refused: model "${a.model}" is not in EVALUATED_MODELS (app/shared/constants.ts). Other models run only in dry-run or rescore until the project owner approves an allowlist change. No client was created.`); return 2; }
  const all = loadMenus(a.menusDir);
  setEnrichPrompt(a.prompt); // explicit harness choice; recorded per menu in the saved run (RawStages.enrichPromptId)
  const sel0 = a.only ? selectOnly(all, a.only, a.final) : selectMenus(all, a.split, a.final);
  if (sel0.error) { deps.err(`refused: ${sel0.error}`); return 2; }
  const sel = { ...sel0, menus: withTwins(sel0.menus, a.menusDir) }; // R2: clean twins run beside their adversarial menu (also with --only)
  const twinCount = sel.menus.filter((m) => m.meta.twin_for).length;
  const fz = checkLabelFreeze();
  if (a.final && !fz.matches) { deps.err(`refused: --final needs evals/labels/visible-level.json to match the frozen hash (C1): ${freezeText(fz)}`); return 2; }
  if (a.final && !sel.menus.some((m) => m.meta.id === CROP_REQUIRED_FINAL_MENU)) { deps.err(`refused: --final needs ${CROP_REQUIRED_FINAL_MENU} in every repeat (C2); add it with --split all or --only`); return 2; }
  if (!a.final && !fz.matches) deps.err(`WARNING (C1): ${freezeText(fz)}. Dev run only; a --final run would refuse.`);
  const est = estimateRunUsd(sel.menus.map((m) => ({ nonMenu: m.gold.gold.expected_status === "not_a_menu" })), { batch: a.batch });
  if (!a.live) {
    deps.out(`DRY RUN (no API calls). ${sel.menus.length} menus${twinCount ? ` (incl. ${twinCount} clean twin${twinCount > 1 ? "s" : ""})` : ""}, split=${a.only ? "only" : a.split}, model=${a.model}, stage B prompt=${a.prompt}${a.batch ? ", batch" : ""}${isEvaluatedModel(a.model) ? "" : " (NOT in EVALUATED_MODELS: live run would be refused)"}. Estimated cost ${est.toFixed(2)} USD [Estimate: gold-set-plan section 11, 0.55 per content menu, 0.09 per non-menu${a.batch ? "; halved for batch, [Verify] caching stacking" : ""}].`);
    deps.out(sel.menus.map((m) => `  ${m.meta.id} (${m.meta.split}${m.meta.authored ? ", authored" : ""})`).join("\n"));
    return 0;
  }
  // Compare in whole cents: 0.55 * 3 is 1.6500000000000001 in floating point and must not exceed a 1.65 budget.
  if (Math.round(est * 100) > Math.round(a.budget! * 100)) { deps.err(`refused: estimate ${est.toFixed(2)} USD exceeds budget ${a.budget!.toFixed(2)} USD`); return 2; }
  if (!env.ANTHROPIC_API_KEY) { deps.err("refused: ANTHROPIC_API_KEY is not set"); return 2; }
  const runId = makeRunId((deps.now ?? (() => new Date()))(), a.model);
  const meta: RunMeta = { runId, createdAt: (deps.now ?? (() => new Date()))().toISOString(), model: a.model, batch: a.batch, split: a.split, final: a.final, only: a.only, budgetUsd: a.budget, aborted: null, menuIds: [] };
  const ropts = { model: a.model, batch: a.batch, menusDir: a.menusDir, apiKey: env.ANTHROPIC_API_KEY, budgetUsd: a.budget! };
  if (a.batch && deps.makeBatchRunner) { // real Message Batches path (default deps). Without makeBatchRunner (test seam) the per-menu runner below is priced as batch.
    let br: BatchRunner;
    try { br = deps.makeBatchRunner(ropts); } catch (e) { deps.err(`refused: ${(e as Error).message}`); return 2; }
    meta.batchIds = [];
    writeRunMeta(a.runsDir, meta);
    try {
      const o = await br(sel.menus, { onBatchCreated: (stage, id) => { meta.batchIds!.push(`${stage}:${id}`); writeRunMeta(a.runsDir, meta); } });
      for (const e of sel.menus) {
        const r = o.results.get(e.meta.id);
        if (!r) continue;
        writeSavedMenu(a.runsDir, runId, { menuId: e.meta.id, pred: r.pred, usages: r.usages, models: r.models, raw: r.raw ?? undefined, error: r.error });
        meta.menuIds.push(e.meta.id);
      }
      writeRunMeta(a.runsDir, { ...meta, aborted: o.abortReason });
      deps.out(`BATCH spent ${o.spentUsd.toFixed(4)} USD (${o.spentUpperUsd.toFixed(4)} USD if the batch discount does not stack with caching [Verify]); ${o.results.size}/${sel.menus.length} menus; model mismatches ${[...o.results.values()].reduce((n, r) => n + r.models.filter((m) => !isEvaluatedModel(m)).length, 0)}; saved run ${runId}${o.aborted ? "; ABORTED: " + o.abortReason : ""}`);
      return o.aborted ? 3 : 0;
    } catch (e) {
      writeRunMeta(a.runsDir, { ...meta, aborted: `batch failed: ${(e as Error).message}` });
      deps.err(`batch failed: ${(e as Error).message}; run ${runId} keeps batch ids ${meta.batchIds!.join(", ") || "(none)"}`);
      return 3;
    }
  }
  let runner: PipelineRunner;
  try {
    const base = deps.makeRunner(ropts);
    runner = a.batch ? async (m) => { const r = await base(m); return { ...r, usages: r.usages.map((u) => ({ ...u, batch: true })) }; } : base;
  } catch (e) { deps.err(`refused: ${(e as Error).message}`); return 2; }
  writeRunMeta(a.runsDir, meta);
  const out = await runLive(sel.menus, runner, a.budget!, (e, r) => {
    writeSavedMenu(a.runsDir, runId, { menuId: e.meta.id, pred: r.pred, usages: r.usages, models: r.models, raw: r.raw, error: r.error });
    meta.menuIds.push(e.meta.id);
  });
  writeRunMeta(a.runsDir, { ...meta, aborted: out.abortReason });
  deps.out(`spent ${out.tracker.spentUsd.toFixed(4)} USD; ${out.menus.length}/${sel.menus.length} menus; saved run ${runId}${out.aborted ? "; ABORTED: " + out.abortReason : ""}`);
  return out.aborted ? 3 : 0;
}
