// CLI and run loop. Dry-run by default: no client is built, no API call is made. Live mode requires --live AND --budget.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { isEvaluatedModel } from "../../app/shared/constants.js";
import { BudgetTracker, estimateRunUsd, type Usage } from "./cost.js";
import type { EvalMenu, GoldMenu, MenuMeta, PredMenu } from "./types.js";

export interface Args { live: boolean; budget: number | null; split: "dev" | "held_out" | "all"; final: boolean; menusDir: string; help: boolean; errors: string[] }

export function parseArgs(argv: string[]): Args {
  const a: Args = { live: false, budget: null, split: "dev", final: false, menusDir: resolve(import.meta.dirname ?? ".", "../test-menus"), help: false, errors: [] };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i]!;
    if (x === "--live") a.live = true;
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

export interface MenuEntry { meta: MenuMeta; gold: GoldMenu }
/** Loads evals/test-menus/<id>/{meta.json,expected.json}. Read-only; never writes the gold set. */
export function loadMenus(dir: string): MenuEntry[] {
  if (!existsSync(dir)) return [];
  const out: MenuEntry[] = [];
  for (const id of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    const mp = join(dir, id, "meta.json"), ep = join(dir, id, "expected.json");
    if (!existsSync(mp) || !existsSync(ep)) continue;
    const meta = JSON.parse(readFileSync(mp, "utf8")) as Partial<MenuMeta>;
    out.push({ meta: { id, slice: meta.slice ?? "unknown", split: meta.split ?? "dev", authored: meta.authored ?? false, language: meta.language ?? "en" }, gold: JSON.parse(readFileSync(ep, "utf8")) as GoldMenu });
  }
  return out;
}

/** Held-out menus are only run with --final (final gating runs; never for prompt tuning). */
export function selectMenus(all: MenuEntry[], split: Args["split"], final: boolean): { menus: MenuEntry[]; error: string | null } {
  if ((split === "held_out" || split === "all") && !final) return { menus: [], error: "held-out menus are only run with --final (final gating runs, never prompt tuning)" };
  return { menus: all.filter((m) => split === "all" || m.meta.split === split), error: null };
}

export interface RunnerResult { pred: PredMenu; usages: Usage[]; models: string[] }
export type PipelineRunner = (m: MenuEntry) => Promise<RunnerResult>;

export interface LiveOutcome { menus: EvalMenu[]; tracker: BudgetTracker; aborted: boolean; abortReason: string | null; modelMismatches: number }

/** Runs menus one by one; after each menu adds `usage` cost; stops at the next boundary once spend is strictly over the approved figure. */
export async function runLive(entries: MenuEntry[], runner: PipelineRunner, budgetUsd: number): Promise<LiveOutcome> {
  const tracker = new BudgetTracker(budgetUsd);
  const done: EvalMenu[] = [];
  let mismatches = 0;
  for (const e of entries) {
    if (tracker.exceeded) break;
    const r = await runner(e);
    r.usages.forEach((u, i) => tracker.add(`${e.meta.id}#${i}`, u));
    mismatches += r.models.filter((m) => !isEvaluatedModel(m)).length;
    done.push({ meta: e.meta, gold: e.gold, pred: r.pred });
  }
  const aborted = tracker.exceeded;
  return { menus: done, tracker, aborted, abortReason: aborted ? `budget exceeded: spent ${tracker.spentUsd.toFixed(4)} USD of approved ${budgetUsd.toFixed(2)} USD` : null, modelMismatches: mismatches };
}

export interface Deps { out: (s: string) => void; err: (s: string) => void; makeRunner: () => PipelineRunner }
const defaultDeps: Deps = {
  out: (s) => console.log(s),
  err: (s) => console.error(s),
  makeRunner: () => { throw new Error("live pipeline runner is not wired yet: it needs the stage A/B/C code from the backend (Sprint 2 A4/A6) and the owner-approved budget step"); },
};

/** Exit codes: 0 ok, 1 gate failed, 2 usage error or refused, 3 aborted on budget. */
export async function main(argv: string[], env: Record<string, string | undefined> = {}, deps: Deps = defaultDeps): Promise<number> {
  const a = parseArgs(argv);
  if (a.help) { deps.out("usage: run-evals.ts [--split dev|held_out|all] [--final] [--live --budget <usd>] [--menus-dir <dir>]\nDry-run by default (no API call)."); return 0; }
  if (a.errors.length) { a.errors.forEach(deps.err); return 2; }
  if (a.live && a.budget === null) { deps.err("refused: --live needs --budget <usd> (the owner-approved figure). No client was created."); return 2; }
  const sel = selectMenus(loadMenus(a.menusDir), a.split, a.final);
  if (sel.error) { deps.err(`refused: ${sel.error}`); return 2; }
  const est = estimateRunUsd(sel.menus.map((m) => ({ nonMenu: m.gold.gold.expected_status === "not_a_menu" })));
  if (!a.live) {
    deps.out(`DRY RUN (no API calls). ${sel.menus.length} menus, split=${a.split}. Estimated cost ${est.toFixed(2)} USD [Estimate: gold-set-plan section 11, 0.55 per content menu, 0.09 per non-menu].`);
    deps.out(sel.menus.map((m) => `  ${m.meta.id} (${m.meta.split}${m.meta.authored ? ", authored" : ""})`).join("\n"));
    return 0;
  }
  if (est > a.budget!) { deps.err(`refused: estimate ${est.toFixed(2)} USD exceeds budget ${a.budget!.toFixed(2)} USD`); return 2; }
  if (!env.ANTHROPIC_API_KEY) { deps.err("refused: ANTHROPIC_API_KEY is not set"); return 2; }
  let runner: PipelineRunner;
  try { runner = deps.makeRunner(); } catch (e) { deps.err(`refused: ${(e as Error).message}`); return 2; }
  const out = await runLive(sel.menus, runner, a.budget!);
  deps.out(`spent ${out.tracker.spentUsd.toFixed(4)} USD; ${out.menus.length}/${sel.menus.length} menus${out.aborted ? "; ABORTED: " + out.abortReason : ""}`);
  return out.aborted ? 3 : 0;
}
