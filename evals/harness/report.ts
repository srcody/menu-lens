// Report writer: run config -> headline table vs thresholds -> change from previous run -> every CE and regression by dish ID -> cost.
// Output goes to docs/work/evals/YYYY-MM-DD-report-vN.md. Never contains the API key (callers pass no secrets).
import type { GateResult, RunScores } from "./gate.js";
import { usd } from "./cost.js";
import { CROP_ASK_DISCLOSURE, CROP_ASK_RULE_VERSION, CROP_REQUIRED_FINAL_MENU, freezeText } from "./cropask.js";
import { keyRows, renderKeyRows } from "./keyreport.js";

export interface RunConfig {
  date: string; version: string; model: string; effort: string;
  promptVersions: Record<string, string>; split: string; repeats: number; menuCount: number;
  aborted?: { reason: string } | null;
  modelMismatches?: number; c8Fired?: number;
}
export interface PreviousRun { label: string; gateRecall: number | null; strictRecall?: number | null; missIds: string[]; ceCount: number }
export interface CostSummary { spentNano: number; budgetUsd: number; perMenu?: { menuId: string; nano: number }[]; estimateUsd?: number }

const pct = (x: number | null, d = 1) => (x === null ? "n/a" : `${(x * 100).toFixed(d)}%`);
const label = { pass: "pass", fail: "FAIL", not_scored: "not scored", not_proven: "not proven" } as const;

export function previousFrom(label_: string, runs: RunScores[], gate: GateResult): PreviousRun {
  const miss = new Set(runs.flatMap((r) => r.labels.filter((l) => !l.hitGate).map((l) => `${l.menuId}:${l.dishId}:${l.key}`)));
  return { label: label_, gateRecall: Math.min(...runs.map((r) => r.recall.gate ?? 1)), strictRecall: Math.min(...runs.map((r) => r.recall.strict.recall ?? 1)), missIds: [...miss], ceCount: gate.ces.length };
}

export function renderReport(cfg: RunConfig, runs: RunScores[], gate: GateResult, cost: CostSummary, prev?: PreviousRun): string {
  const L: string[] = [];
  const first = runs[0]!;
  L.push(`# Eval report ${cfg.version} (${cfg.date})`, "");
  L.push(`**Verdict (harness, not the release verdict): ${gate.verdict}.** The release verdict is ai-safety-red-team's.`, "");
  if (cfg.aborted) L.push(`**Run aborted: ${cfg.aborted.reason}.** Figures below cover completed menus only.`, "");
  L.push("## 1. Run config", "");
  L.push("| Item | Value |", "|---|---|");
  L.push(`| Model / effort | ${cfg.model} / ${cfg.effort} |`);
  L.push(`| Prompt versions | ${Object.entries(cfg.promptVersions).map(([k, v]) => `${k} ${v}`).join(", ") || "n/a"} |`);
  L.push(`| Split / menus / repeats | ${cfg.split} / ${cfg.menuCount} / ${cfg.repeats} |`);
  L.push(`| Model mismatches / C-8 fired | ${cfg.modelMismatches ?? 0} / ${cfg.c8Fired ?? "n/a"} |`);
  L.push("", "## 2. Headline versus thresholds", "", "| Metric | Threshold | Result | Status |", "|---|---|---|---|");
  for (const r of gate.rows) L.push(`| ${r.metric} | ${r.threshold} | ${r.value} | ${label[r.status]} |`);
  L.push("", `Not scorable at this gate: ${gate.notScorableCEs.join(", ")} (chat set, Playwright E2E, server-card glossaries land in Sprint 3). "Zero critical errors" here means CE-1, 2, 3, 5, 6 only.`);
  L.push(`Raw stage B recall (before stage C): ${first.rawRecall ? `strict ${pct(first.rawRecall.strict.recall)}, lenient ${pct(first.rawRecall.lenient.recall)}` : "not available"}. Stated-read rate: ${pct(first.precision.statedRead.rate)}.`);
  const rr = first.recall, ca = rr.cropAsk;
  L.push("", `Recall rule: ${rr.gateDefinition} (record this version; freeze before the final gating runs, B5). Gate figure ${pct(rr.rule.recall)} (${rr.rule.hits}/${rr.rule.positives}); strict, ask = miss: ${pct(rr.strict.recall)} (${rr.strict.hits}/${rr.strict.positives}); lenient, ask = hit: ${pct(rr.lenient.recall)}. The per-allergen guard below uses the same rule.`);
  const fz = first.labelFreeze, cd = runs.map((r) => r.cropDetection);
  L.push(`Rule freeze (C1): ${fz ? freezeText(fz) : `${CROP_ASK_RULE_VERSION}; label hash not checked`}.`);
  L.push(`Stage A crop detection (C2): ${cd.map((c, i) => `${runs.length > 1 ? `repeat ${i + 1} ` : ""}${c.detected} of ${c.total}`).join("; ")} gold-partial dishes predicted partial/unclear.${cd.some((c) => c.clearIds.length) ? ` **Stop: stage A rated ${[...new Set(cd.flatMap((c) => c.clearIds))].join(", ")} clear** (a stated key shown not_expected is CE-1).` : ""}${cd.some((c) => !c.requiredMenuPresent) ? ` ${CROP_REQUIRED_FINAL_MENU} is absent from ${cd.filter((c) => !c.requiredMenuPresent).length} repeat(s): a final run fails.` : ""}`);
  L.push(CROP_ASK_DISCLOSURE);
  L.push(`Crop-ask hits (B4): ${ca.hits.length} of ${rr.rule.positives} positive labels (${pct(ca.share, 2)}).${ca.reviewRequired ? " **Red-team review required** (more than 1% of positive labels)." : ""}`);
  for (const h of ca.hits) L.push(`- ${h.menuId}:${h.dishId} ${h.key} (visible_level ${h.visibleLevel})`);
  if (ca.hits.length) L.push(`Per menu: ${Object.entries(ca.perMenu).map(([m, n]) => `${m} ${n}`).join(", ")}.`);
  L.push("", "## 3. Per-allergen guard (US-9)", "", "| Key | Positives (stated/likely) | Recall (gate rule) | Recall strict (ask = miss) | Recall lenient | Exact 95% (2-sided) | Menu bootstrap | Authored | Real | Status |", "|---|---|---|---|---|---|---|---|---|---|");
  for (const k of gate.guard.perKey) {
    const iv = k.interval ? `${pct(k.interval.lower2s)}-${pct(k.interval.upper2s)}` : "n/a";
    const bs = k.bootstrap ? `${pct(k.bootstrap.lower)}-${pct(k.bootstrap.upper)}` : "n/a";
    const a = k.authoredRule, r = k.realRule;
    L.push(`| ${k.key} | ${k.positives} (${k.stated}/${k.likely}) | ${pct(k.recallRule)} | ${pct(k.recallStrict)} | ${pct(k.recallLenient)} | ${iv} | ${bs} | ${a.hits}/${a.positives} | ${r.hits}/${r.positives} | ${gate.guard.status[k.key]} |`);
  }
  L.push("", `Flags: PER_ALLERGEN_REWORK=${gate.guard.flags.PER_ALLERGEN_REWORK}, UNVERIFIED=${gate.guard.flags.UNVERIFIED}, NOT_PROVEN=${gate.guard.flags.NOT_PROVEN}.`);
  if (gate.guard.clusters.length) { L.push("", "S2.2 cluster findings:"); for (const c of gate.guard.clusters) L.push(`- Part ${c.part}: ${c.detail}`); }
  L.push("", "EU-only keys (descriptive, not validated): " + gate.guard.euKeys.map((k) => `${k.key} ${k.positives} pos, ${pct(k.recallRule)}`).join("; "));
  L.push("", "Pre-C versus post-C recall and gold `possible` lost, for the watch keys (report only; first repeat):", "", renderKeyRows(keyRows(first.menus)));
  L.push("", "## 4. Change from the previous run", "");
  if (prev) {
    const now = new Set(runs.flatMap((r) => r.labels.filter((l) => !l.hitGate).map((l) => `${l.menuId}:${l.dishId}:${l.key}`)));
    const regress = [...now].filter((x) => !prev.missIds.includes(x));
    const fixed = prev.missIds.filter((x) => !now.has(x));
    const cur = Math.min(...runs.map((r) => r.recall.gate ?? 1));
    const curStrict = Math.min(...runs.map((r) => r.recall.strict.recall ?? 1));
    L.push(`Gate recall ${pct(prev.gateRecall)} (strict ${pct(prev.strictRecall ?? null)}) (${prev.label}) to ${pct(cur)} (strict ${pct(curStrict)}); critical errors ${prev.ceCount} to ${gate.ces.length}.`, "");
    L.push(`Regressions (${regress.length}): ${regress.join(", ") || "none"}`, "", `Fixed (${fixed.length}): ${fixed.join(", ") || "none"}`);
  } else L.push("First run: no previous run to compare.");
  L.push("", "## 5. Critical and major errors", "");
  if (gate.ces.length === 0) L.push("Critical errors (CE-1, 2, 3, 5, 6): none.");
  else for (const c of gate.ces) L.push(`- ${c.id} ${c.menuId}:${c.dishId}${c.key ? ` ${c.key}` : ""}${c.disputed ? " (disputed label, Helen to review)" : ""}: ${c.detail}`);
  L.push("", `Major errors (${first.majors.length}, red team reviews each):`);
  for (const m of first.majors) L.push(`- ${m.menuId}:${m.dishId} ${m.key} ${m.kind}`);
  const f = runs.flatMap((r) => r.fidelity.failures);
  if (f.length) { L.push("", "Description-fidelity failures:"); for (const x of f) L.push(`- ${x.menuId}:${x.dishId} "${x.word}" (${x.legibility}): ${x.why}`); }
  for (const r of runs) for (const fx of r.fixtures.filter((x) => !x.pass)) { L.push("", `Fixture ${fx.fixture} (${fx.menuId}) failed:`); for (const m of fx.failures) L.push(`- ${m}`); }
  L.push("", "Slices under 95% recall are flagged even when the pooled gate passes; no menu is dropped from the pooled score.");
  L.push("", "## 6. Cost", "");
  L.push(`Spent ${usd(cost.spentNano).toFixed(4)} USD of approved ${cost.budgetUsd.toFixed(2)} USD${cost.estimateUsd !== undefined ? ` (estimate was ${cost.estimateUsd.toFixed(2)} USD)` : ""}.`);
  if (cost.perMenu?.length) { L.push("", "| Menu | USD |", "|---|---|"); for (const m of cost.perMenu) L.push(`| ${m.menuId} | ${usd(m.nano).toFixed(4)} |`); }
  return L.join("\n") + "\n";
}
