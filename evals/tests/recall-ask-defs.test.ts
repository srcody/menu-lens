import { describe, expect, it } from "vitest";
import { positiveLabels, scorePrecision, scoreRecall, majorErrors } from "../harness/recall.js";
import { dish, menu, withLevels } from "../fixtures/handmade/build.js";
import { evaluateGate, scoreRun } from "../harness/gate.js";

// 200 gold peanut-likely dishes. Pred: 3 miss outright, 5 show `ask` (lenient hit, strict miss).
function askFixture(asks: number, misses: number) {
  const gold = Array.from({ length: 200 }, (_, i) => dish(`s1-d${i + 1}`, `Dish ${i + 1}`, { peanuts: "likely" }));
  const pred = gold.map((d, i) => withLevels(d, i < misses ? { peanuts: "not_expected" } : i < misses + asks ? { peanuts: "ask" } : { peanuts: "likely" }));
  return menu("m1", gold, pred);
}

describe("both ask definitions (OD-13): gate on the crop-ask rule (equals strict without visible_level)", () => {
  it("fail fixture: 98.5% with ask = hit, 96% with ask = miss -> recall gate fails", () => {
    const m = askFixture(5, 3);
    const r = scoreRecall(positiveLabels([m]));
    expect(r.lenient.recall).toBeCloseTo(0.985, 3);
    expect(r.strict.recall).toBeCloseTo(0.96, 3);
    expect(r.gate).toBeCloseTo(0.96, 3);
    expect(r.gateDefinition).toContain("crop-ask-v1"); // no visible_level cells: no ask qualifies, so the rule equals strict
    const g = evaluateGate([scoreRun([m])]);
    expect(g.rows.find((x) => x.metric.startsWith("Allergen recall post-C"))!.status).toBe("fail");
  });
  it("pass fixture: no asks and no misses -> both figures 100%", () => {
    const r = scoreRecall(positiveLabels([askFixture(0, 0)]));
    expect(r.gate).toBe(1);
  });
  it("unmatched gold dish is a miss in both definitions; null pipeline output too", () => {
    const g = [dish("s1-d1", "Pad Thai", { peanuts: "likely" })];
    const r = scoreRecall(positiveLabels([menu("m", g, [dish("s1-d1", "Something else entirely")]), menu("n", g, null)]));
    expect(r.lenient.hits).toBe(0);
    expect(r.strict.positives).toBe(2);
  });
  it("precision counts ask as a flag; ask rate per menu; stated-read rate; major errors", () => {
    const g = [dish("s1-d1", "Satay", { peanuts: "stated" }), dish("s1-d2", "Salad", {})];
    const p = [withLevels(g[0]!, { peanuts: "ask" }), withLevels(g[1]!, { sesame: "ask", milk: "possible" })];
    const m = menu("m", g, p);
    const pr = scorePrecision([m]);
    expect(pr.flags).toBe(3);
    expect(pr.goodFlags).toBe(1); // ask on a gold-stated peanut dish is a justified flag; the other two are not
    expect(pr.askRatePerMenu.m).toBe(2);
    expect(pr.statedRead.rate).toBe(0);
    expect(majorErrors([m]).map((e) => e.kind)).toContain("stated->ask");
  });
});
