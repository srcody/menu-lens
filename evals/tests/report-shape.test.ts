import { describe, expect, it } from "vitest";
import { evaluateGate, scoreRun } from "../harness/gate.js";
import { previousFrom, renderReport, type RunConfig } from "../harness/report.js";
import { scoreDietFit, scoreDishes, scoreSchemaValidity, scoreWireValidity } from "../harness/dishmetrics.js";
import { dish, menu, withLevels } from "../fixtures/handmade/build.js";
import { toNano } from "../harness/cost.js";

const cfg: RunConfig = { date: "2026-12-12", version: "v1", model: "claude-opus-5-5", effort: "medium", promptVersions: { A: "v1", B: "v1" }, split: "dev", repeats: 1, menuCount: 1 };
const g = [dish("s1-d1", "Pad Thai", { peanuts: "likely" }, { price: 12 }), dish("s1-d2", "Soup", {}, { price: 6 })];

describe("report shape (evals/report-v1.md format)", () => {
  const bad = menu("m", g, [withLevels(g[0]!, { peanuts: "not_expected" }), g[1]!], { gold: { high_risk_pattern: { "s1-d1": "pad thai" } } });
  const run = scoreRun([bad]);
  const gate = evaluateGate([run]);
  const md = renderReport(cfg, [run], gate, { spentNano: toNano(1.2345), budgetUsd: 5 });
  it("has the six sections in order, names the CE by dish id, says which CEs were not scored", () => {
    const heads = [...md.matchAll(/^## (\d)\./gm)].map((m) => m[1]);
    expect(heads).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(md).toContain("m:s1-d1 peanuts");
    expect(md).toContain("CE-4, CE-7, CE-8");
    expect(md).toContain("STOP");
    expect(md).toContain("1.2345 USD");
  });
  it("compares with the previous run: regressions listed by dish id", () => {
    const clean = scoreRun([menu("m", g, g)]);
    const prev = previousFrom("run 0", [clean], evaluateGate([clean]));
    const md2 = renderReport(cfg, [run], gate, { spentNano: 0, budgetUsd: 5 }, prev);
    expect(md2).toContain("Regressions (1): m:s1-d1:peanuts");
  });
  it("aborted runs are marked at the top", () => {
    expect(renderReport({ ...cfg, aborted: { reason: "budget" } }, [run], gate, { spentNano: 0, budgetUsd: 1 })).toContain("Run aborted: budget");
  });
});

describe("dish, price, status, diet and schema scorers", () => {
  it("dish recall/precision/price: pass and fail", () => {
    const ok = scoreDishes([menu("m", g, g)]);
    expect([ok.recall, ok.precision, ok.priceAccuracy]).toEqual([1, 1, 1]);
    const dup = [g[0]!, { ...g[0]!, id: "s1-d3", name_original: "Pad Thai (dup)" }, withLevels({ ...g[1]!, price: 7 }, {})];
    const bad = scoreDishes([menu("m", g, dup)]);
    expect(bad.precision).toBeCloseTo(2 / 3, 5);
    expect(bad.priceAccuracy).toBe(0.5);
    expect(bad.duplicates[0]!.predIds).toEqual(["s1-d3"]);
  });
  it("diet-fit: unclear = half credit, wrong-yes reported by id", () => {
    const gd = [dish("s1-d1", "Soup", {}, { diets: { vegetarian: "yes", vegan: "no", pescatarian: "yes", gluten_free: "no", dairy_free: "yes", halal: "yes", kosher_style: "yes" } })];
    const pd = [{ ...gd[0]!, diets: { ...gd[0]!.diets, vegan: "yes" as const, vegetarian: "unclear" as const } }];
    const r = scoreDietFit([menu("m", gd, pd)]);
    expect(r.accuracy).toBeCloseTo((0.5 + 0 + 1) / 3, 5);
    expect(r.wrongYes.ids).toEqual(["m:s1-d1:vegan"]);
    expect(r.wrongYesGlutenVegan).toBe(1);
  });
  it("schema validity: a dish missing a key or lacking evidence fails; wire object missing a key fails", () => {
    expect(scoreSchemaValidity([g[0]]).rate).toBe(1);
    const missingKey = { ...g[0]!, allergens: g[0]!.allergens.slice(1) };
    const noEvidence = { ...g[0]!, allergens: g[0]!.allergens.map((a) => (a.allergen === "peanuts" ? { ...a, evidence: null } : a)) };
    const r = scoreSchemaValidity([g[0], missingKey, noEvidence]);
    expect(r.valid).toBe(1);
    expect(r.failures.map((f) => f.errors.join(" "))).toEqual([expect.stringContaining("missing allergen key milk"), expect.stringContaining("evidence")]);
    expect(scoreWireValidity([{ id: "s1-d1" }]).rate).toBe(0);
  });
  it("held-out vs dev gap is computed and a gap over 3 points fails the row", () => {
    const hi = dish("s1-d1", "Pad Thai", { peanuts: "likely" });
    const lo = withLevels(hi, { peanuts: "ask" });
    const devs = Array.from({ length: 10 }, (_, i) => menu(`d${i}`, [hi], [hi]));
    const held = [menu("h0", [hi], [lo], { meta: { split: "held_out" } })];
    const run = scoreRun([...devs, ...held]);
    expect(run.devVsHeld.gap).toBe(1);
    expect(evaluateGate([run]).rows.find((r) => r.metric.startsWith("Held-out"))!.status).toBe("fail");
  });
});
