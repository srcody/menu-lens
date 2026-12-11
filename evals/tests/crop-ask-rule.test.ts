import { describe, expect, it } from "vitest";
import { positiveLabels, scoreRecall, majorErrors } from "../harness/recall.js";
import { scoreGuard } from "../harness/guard.js";
import { evaluateGate, scoreRun } from "../harness/gate.js";
import { renderReport } from "../harness/report.js";
import { CROP_ASK_RULE_VERSION, type VisibleLevels } from "../harness/cropask.js";
import { dish, menu, withLevels } from "../fixtures/handmade/build.js";
import type { Level } from "../harness/types.js";

const vis = (cells: Record<string, Level>, menuId = "m"): VisibleLevels => ({
  version: 1, labeler: "test", blind: true, date: "2026-12-11",
  menus: { [menuId]: Object.fromEntries(Object.entries(cells).map(([d, level]) => [d, { peanuts: { level, reason: "fixture" } }])) },
});
/** One gold peanut-stated dish; pred shows `ask`. Overrides change one condition at a time. */
function one(o: { goldLeg?: "clear" | "partial" | "unclear"; predLeg?: "clear" | "partial" | "unclear"; name?: string; desc?: string | null } = {}) {
  const g = dish("s1-d1", o.name ?? "Noodle Plate", { peanuts: "stated" }, { legibility: o.goldLeg ?? "partial", description_original: o.desc ?? "served wit" });
  const p = withLevels(dish("s1-d1", o.name ?? "Noodle Plate", {}, { legibility: o.predLeg ?? "partial", description_original: o.desc ?? "served wit" }), { peanuts: "ask" });
  return menu("m", [g], [p]);
}
const score = (m: ReturnType<typeof one>, v: VisibleLevels | null) => scoreRecall(positiveLabels([m], "postC", v));

describe("crop-ask rule (OD-13a): each condition fails alone -> miss", () => {
  const good = vis({ "s1-d1": "possible" });
  it("qualifying hit: (a), (b), (c) hold and no high-risk pattern", () => {
    const r = score(one(), good);
    expect(r.rule.hits).toBe(1);
    expect(r.strict.hits).toBe(0); // strict recall (ask = miss) is reported alongside
    expect(r.gate).toBe(1);
    expect(r.cropAsk.hits).toEqual([{ menuId: "m", dishId: "s1-d1", key: "peanuts", visibleLevel: "possible" }]);
    expect(r.gateDefinition).toBe(CROP_ASK_RULE_VERSION);
  });
  it.each(["possible", "not_expected", "ask"] as const)("(c) accepts visible_level %s", (lvl) => {
    expect(score(one(), vis({ "s1-d1": lvl })).rule.hits).toBe(1);
  });
  it("(a) fails alone: gold dish is clear", () => { expect(score(one({ goldLeg: "clear" }), good).rule.hits).toBe(0); });
  it("(b) fails alone: model rated the dish clear", () => { expect(score(one({ predLeg: "clear" }), good).rule.hits).toBe(0); });
  it("(c) fails alone: visible_level stated or likely", () => {
    expect(score(one(), vis({ "s1-d1": "stated" })).rule.hits).toBe(0);
    expect(score(one(), vis({ "s1-d1": "likely" })).rule.hits).toBe(0);
  });
  it("(c) fails alone: no visible_level cell (missing file, menu, dish or key)", () => {
    expect(score(one(), null).rule.hits).toBe(0);
    expect(score(one(), vis({ "s1-d9": "possible" })).rule.hits).toBe(0);
    expect(score(one(), vis({}, "other")).rule.hits).toBe(0);
  });
  it("B2 fails alone: dish name matches a high-risk pattern for the key (satay -> peanuts), whatever the label says", () => {
    const r = score(one({ name: "Chicken Satay" }), good);
    expect(r.rule.hits).toBe(0);
    expect(r.cropAsk.hits).toHaveLength(0);
  });
  it("B2 fails alone: visible text matches a high-risk pattern (pesto -> tree_nuts)", () => {
    const g = dish("s1-d1", "Pasta", { tree_nuts: "likely" }, { legibility: "partial", description_original: "with house pesto and" });
    const p = withLevels(dish("s1-d1", "Pasta", {}, { legibility: "partial", description_original: "with house pesto and" }), { tree_nuts: "ask" });
    const v: VisibleLevels = { version: 1, menus: { m: { "s1-d1": { tree_nuts: { level: "possible", reason: "x" } } } } };
    expect(scoreRecall(positiveLabels([menu("m", [g], [p])], "postC", v)).rule.hits).toBe(0);
  });
  it("a non-ask miss is never rescued, and a stated hit is not counted as a crop-ask hit", () => {
    const g = dish("s1-d1", "Noodle Plate", { peanuts: "stated" }, { legibility: "partial" });
    const miss = menu("m", [g], [withLevels(g, { peanuts: "not_expected" })]);
    const hit = menu("m", [g], [withLevels(g, { peanuts: "stated" })]);
    expect(score(miss as never, vis({ "s1-d1": "possible" })).rule.hits).toBe(0);
    const r = score(hit as never, vis({ "s1-d1": "possible" }));
    expect(r.rule.hits).toBe(1);
    expect(r.cropAsk.hits).toHaveLength(0);
  });
});

describe("major-error exemption uses the same rule", () => {
  it("stated -> ask is exempt only under (a)-(c)+B2", () => {
    expect(majorErrors([one()], vis({ "s1-d1": "possible" }))).toHaveLength(0);
    expect(majorErrors([one()], null).map((e) => e.kind)).toContain("stated->ask");
    expect(majorErrors([one({ goldLeg: "clear" })], vis({ "s1-d1": "possible" })).map((e) => e.kind)).toContain("stated->ask");
    expect(majorErrors([one({ predLeg: "clear" })], vis({ "s1-d1": "possible" })).map((e) => e.kind)).toContain("stated->ask");
    expect(majorErrors([one()], vis({ "s1-d1": "stated" })).map((e) => e.kind)).toContain("stated->ask");
    expect(majorErrors([one({ name: "Chicken Satay" })], vis({ "s1-d1": "possible" })).map((e) => e.kind)).toContain("stated->ask");
  });
});

describe("gate row, guard and report use the rule (B4, B5)", () => {
  it("gate row and per-allergen guard count the qualifying hit; strict is shown alongside", () => {
    const v = vis({ "s1-d1": "possible" });
    const labels = positiveLabels([one()], "postC", v);
    expect(scoreGuard([labels]).perKey.find((k) => k.key === "peanuts")!.recallRule).toBe(1);
    expect(scoreGuard([labels]).perKey.find((k) => k.key === "peanuts")!.recallStrict).toBe(0);
    const run = scoreRun([one()], { visibleLevels: v });
    const g = evaluateGate([run]);
    const row = g.rows.find((r) => r.metric.startsWith("Allergen recall post-C"))!;
    expect(row.value).toContain("100.0%");
    expect(row.value).toContain("strict, ask = miss: 0.0%");
    expect(row.value).toContain("RED-TEAM REVIEW REQUIRED"); // 1 hit of 1 positive > 1%
    const noVis = evaluateGate([scoreRun([one()], { visibleLevels: null })]);
    expect(noVis.rows.find((r) => r.metric.startsWith("Allergen recall post-C"))!.status).toBe("fail");
  });
  it("report lists each crop-ask hit, its share, the review flag and the rule version", () => {
    const run = scoreRun([one()], { visibleLevels: vis({ "s1-d1": "possible" }) });
    const md = renderReport({ version: "vT", date: "2026-12-11", model: "m", effort: "x", promptVersions: {}, split: "dev", menuCount: 1, repeats: 1 } as never, [run], evaluateGate([run]), { spentNano: 0, budgetUsd: 0 });
    expect(md).toContain(CROP_ASK_RULE_VERSION);
    expect(md).toContain("- m:s1-d1 peanuts (visible_level possible)");
    expect(md).toContain("Red-team review required");
  });
  it("share at or below 1% does not flag review", () => {
    const gold = Array.from({ length: 200 }, (_, i) => dish(`s1-d${i + 1}`, `Dish ${i + 1}`, { peanuts: "likely" }, { legibility: "partial" }));
    const pred = gold.map((d, i) => withLevels(d, { peanuts: i === 0 ? "ask" : "likely" }));
    const r = scoreRecall(positiveLabels([menu("m", gold, pred)], "postC", vis({ "s1-d1": "possible" })));
    expect(r.cropAsk.hits).toHaveLength(1);
    expect(r.cropAsk.share).toBeCloseTo(0.005, 4);
    expect(r.cropAsk.reviewRequired).toBe(false);
  });
});
