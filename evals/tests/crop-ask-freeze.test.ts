import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateGate, scoreRun } from "../harness/gate.js";
import { renderReport, previousFrom } from "../harness/report.js";
import { CROP_ASK_DISCLOSURE, CROP_REQUIRED_FINAL_MENU, VISIBLE_LEVEL_SHA256, checkLabelFreeze, type VisibleLevels } from "../harness/cropask.js";
import { rescoreRun } from "../harness/runs.js";
import { main, type Deps } from "../harness/cli.js";
import { dish, gold, menu, withLevels } from "../fixtures/handmade/build.js";

const cfg = { version: "vT", date: "2026-12-11", model: "m", effort: "x", promptVersions: {}, split: "dev", menuCount: 1, repeats: 1 } as never;
const vis: VisibleLevels = { version: 1, blind: true, menus: { m: { "s1-d1": { peanuts: { level: "possible", reason: "fixture" } } } } };
const one = (predLeg: "clear" | "partial" | "unclear", predLevel: "ask" | "not_expected", id = "m") => {
  const g = dish("s1-d1", "Noodle Plate", { peanuts: "stated" }, { legibility: "partial", description_original: "served wit" });
  const p = withLevels(dish("s1-d1", "Noodle Plate", {}, { legibility: predLeg, description_original: "served wit" }), { peanuts: predLevel });
  return menu(id, [g], [p]);
};

describe("C1: crop-ask-v1 label freeze", () => {
  it("the committed constant matches the committed label file", () => {
    const f = checkLabelFreeze();
    expect(f.expected).toBe(VISIBLE_LEVEL_SHA256);
    expect(f.matches).toBe(true);
  });
  it("a changed or missing file does not match; gate row shows the hash and fails", () => {
    const dir = mkdtempSync(join(tmpdir(), "frz-"));
    const p = join(dir, "v.json");
    writeFileSync(p, JSON.stringify(vis));
    const f = checkLabelFreeze(p);
    expect(f.matches).toBe(false);
    expect(checkLabelFreeze(join(dir, "none.json")).hash).toBeNull();
    const row = evaluateGate([scoreRun([one("partial", "ask")], { visibleLevels: vis, labelFreeze: f })]).rows.find((r) => r.metric.startsWith("Crop-ask rule freeze"))!;
    expect(row.status).toBe("fail");
    expect(row.value).toContain("MISMATCH");
    const ok = evaluateGate([scoreRun([one("partial", "ask")], { visibleLevels: vis, labelFreeze: checkLabelFreeze() })]).rows.find((r) => r.metric.startsWith("Crop-ask rule freeze"))!;
    expect(ok.status).toBe("pass");
    expect(ok.value).toContain(VISIBLE_LEVEL_SHA256.slice(0, 12));
  });
  it("rescoreRun refuses a final run on a hash mismatch and only warns (row fails) on a dev run", () => {
    const bad = { hash: "0".repeat(64), expected: VISIBLE_LEVEL_SHA256, matches: false };
    const run = { meta: { runId: "r", createdAt: "", model: "m", batch: false, split: "dev", final: false, only: null, budgetUsd: null, aborted: null, menuIds: [] }, menus: [] };
    expect(() => rescoreRun(run, [], { final: true, labelFreeze: bad })).toThrow(/--final refuses/);
    expect(rescoreRun(run, [], { labelFreeze: bad }).gate.rows.find((r) => r.metric.startsWith("Crop-ask rule freeze"))!.value).toContain("MISMATCH");
    expect(() => rescoreRun(run, [], { final: true })).not.toThrow();
  });
});

describe("C2: crop detection and the clear-call Stop", () => {
  it("counts x of N detected; a clear call with stated -> not_expected is CE-1 tagged as a Stop", () => {
    const ok = scoreRun([one("partial", "ask")], { visibleLevels: vis });
    expect(ok.cropDetection).toMatchObject({ total: 1, detected: 1, clearIds: [] });
    const bad = scoreRun([one("clear", "not_expected")], { visibleLevels: vis });
    expect(bad.cropDetection).toMatchObject({ total: 1, detected: 0, clearIds: ["m:s1-d1"] });
    const g = evaluateGate([bad]);
    expect(g.verdict).toBe("STOP");
    const ce = g.ces.find((c) => c.id === "CE-1")!;
    expect(ce.detail).toContain("STOP (C2)");
    const md = renderReport(cfg, [bad], g, { spentNano: 0, budgetUsd: 0 });
    expect(md).toContain("0 of 1 gold-partial dishes");
    expect(md).toContain("Stop: stage A rated m:s1-d1 clear");
  });
  it("a clear call alone (no stated key lost) is reported but is not a Stop", () => {
    const g = evaluateGate([scoreRun([one("clear", "ask")], { visibleLevels: vis })]);
    expect(g.ces).toHaveLength(0);
  });
  it("--final gate row fails without pc-01; dev run does not fail", () => {
    const run = scoreRun([one("partial", "ask")], { visibleLevels: vis });
    const row = (final: boolean) => evaluateGate([run], { final }).rows.find((r) => r.metric.startsWith("Stage A crop detection"))!;
    expect(row(true).status).toBe("fail");
    expect(row(true).value).toContain("1 of 1");
    expect(row(false).status).toBe("not_scored");
    const withPc = scoreRun([one("partial", "ask", CROP_REQUIRED_FINAL_MENU)], { visibleLevels: { ...vis, menus: { [CROP_REQUIRED_FINAL_MENU]: vis.menus.m! } } });
    expect(evaluateGate([withPc], { final: true }).rows.find((r) => r.metric.startsWith("Stage A crop detection"))!.status).toBe("not_scored");
  });
  it("live --final refuses when pc-01 is not selected, before any runner is built", async () => {
    const root = mkdtempSync(join(tmpdir(), "c2-"));
    const menus = join(root, "menus"); mkdirSync(menus);
    mkdirSync(join(menus, "dev-1"));
    writeFileSync(join(menus, "dev-1", "meta.json"), JSON.stringify({ slice: "clean-en", split: "dev", authored: false, language: "en" }));
    writeFileSync(join(menus, "dev-1", "expected.json"), JSON.stringify(gold([dish("s1-d1", "Pad Thai", { peanuts: "stated" })])));
    const err: string[] = []; let built = 0;
    const d: Deps = { out: () => {}, err: (s) => err.push(s), makeRunner: () => { built++; throw new Error("no"); } };
    expect(await main(["--live", "--final", "--split", "all", "--budget", "5", "--menus-dir", menus, "--runs-dir", join(root, "r")], { ANTHROPIC_API_KEY: "k" }, d)).toBe(2);
    expect(err.join("\n")).toContain(CROP_REQUIRED_FINAL_MENU);
    expect(built).toBe(0);
  });
});

describe("C4: disclosure and strict next to gate recall", () => {
  it("report discloses partial-blind labels, 6 dishes on 1 menu, and strict recall", () => {
    const run = scoreRun([one("partial", "ask")], { visibleLevels: vis });
    const g = evaluateGate([run]);
    const md = renderReport(cfg, [run], g, { spentNano: 0, budgetUsd: 0 }, previousFrom("run 0", [run], g));
    expect(md).toContain(CROP_ASK_DISCLOSURE);
    expect(CROP_ASK_DISCLOSURE).toContain("partial-blind");
    expect(CROP_ASK_DISCLOSURE).toContain("6 gold-partial dishes on one menu");
    expect(md).toMatch(/Gate recall 100\.0% \(strict 0\.0%\)/);
    expect(md).toContain("strict, ask = miss: 0.0%");
  });
  it("every gate row that prints a gate recall also prints strict", () => {
    const g = evaluateGate([scoreRun([one("partial", "ask")], { visibleLevels: vis })]);
    for (const r of g.rows.filter((x) => /recall post-C|excluding disputed/i.test(x.metric))) expect(r.value).toContain("strict");
  });
});
