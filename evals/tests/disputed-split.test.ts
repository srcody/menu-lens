import { describe, expect, it } from "vitest";
import { positiveLabels, scoreRecall } from "../harness/recall.js";
import { dish, menu, withLevels } from "../fixtures/handmade/build.js";

describe("disputed-excluded recall and authored vs real split", () => {
  const g = [dish("s1-d1", "Pad Thai", { peanuts: "likely" }), dish("s1-d2", "Mole", { peanuts: "likely" }), dish("s1-d3", "Satay", { peanuts: "stated" })];
  const pred = [g[0]!, withLevels(g[1]!, { peanuts: "not_expected" }), g[2]!];
  const real = menu("real", g, pred, { gold: { disputed: [{ dish_id: "s1-d2", allergen: "peanuts" }] } });
  const auth = menu("auth", g, g, { meta: { authored: true } });

  it("headline keeps the disputed miss; excluding-disputed recall removes it", () => {
    const r = scoreRecall(positiveLabels([real]));
    expect(r.strict.recall).toBeCloseTo(2 / 3, 5);
    expect(r.excludingDisputed.strict.recall).toBe(1);
  });
  it("authored menus cannot hide a real-menu weakness", () => {
    const r = scoreRecall(positiveLabels([real, auth]));
    expect(r.strict.recall).toBeCloseTo(5 / 6, 5);
    expect(r.authored.strict.recall).toBe(1);
    expect(r.real.strict.recall).toBeCloseTo(2 / 3, 5);
  });
});
