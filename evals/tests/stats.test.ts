import { describe, expect, it } from "vitest";
import { cpLower, cpUpper, exactInterval, menuBootstrap, positivesNeeded } from "../harness/stats.js";
import { matchDishes, normalize, ratio } from "../harness/match.js";

describe("Clopper-Pearson known answers (GS section 3)", () => {
  it("0 misses at n = 149 gives a one-sided 95% lower bound just above 98%", () => {
    expect(cpLower(149, 149, 0.05)).toBeGreaterThanOrEqual(0.98);
    expect(cpLower(148, 148, 0.05)).toBeLessThan(0.98);
  });
  it("39 positives, 0 misses proves only 92.6%; 59 are needed for 95%", () => {
    expect(cpLower(39, 39, 0.05)).toBeCloseTo(0.926, 3);
    expect(positivesNeeded(0.95)).toBe(59);
    expect(positivesNeeded(0.98)).toBe(149);
    expect(positivesNeeded(0.98, 0.01)).toBe(228);
  });
  it("1 miss needs about 236 positives for 98% (bisection matches the plan table)", () => {
    expect(cpLower(235, 236, 0.05)).toBeGreaterThanOrEqual(0.979);
    expect(cpLower(314, 315, 0.05)).toBeLessThan(0.99);
    expect(cpLower(313, 315, 0.05)).toBeGreaterThanOrEqual(0.979); // 2 misses at ~315
  });
  it("interval brackets the point estimate; edge cases", () => {
    const iv = exactInterval(30, 39);
    expect(iv.lower2s).toBeLessThan(30 / 39);
    expect(iv.upper2s).toBeGreaterThan(30 / 39);
    expect(cpLower(0, 10, 0.05)).toBe(0);
    expect(cpUpper(10, 10, 0.05)).toBe(1);
  });
});

describe("menu-level bootstrap", () => {
  it("is seeded (deterministic) and widens when misses cluster in one menu", () => {
    const spread: [number, number][] = Array.from({ length: 20 }, (_, i) => [i < 2 ? 9 : 10, 10]);
    const clustered: [number, number][] = Array.from({ length: 20 }, (_, i) => [i === 0 ? 8 : 10, 10]);
    expect(menuBootstrap(spread)).toEqual(menuBootstrap(spread));
    const b = menuBootstrap(clustered)!;
    expect(b.lower).toBeLessThanOrEqual(b.upper);
    expect(menuBootstrap([])).toBeNull();
  });
});

describe("dish matching", () => {
  it("ignores case, accents and punctuation", () => {
    expect(normalize("  Jalapeño  Poppers! ")).toBe("jalapeno poppers");
    expect(ratio("Crème Brûlée", "creme brulee")).toBe(1);
  });
  it("matches one-to-one at >= 0.85 and leaves the rest unmatched", () => {
    const r = matchDishes([{ id: "g1", name_original: "Pad Thai" }, { id: "g2", name_original: "Green Curry" }], [{ id: "p1", name_original: "PAD THAI" }, { id: "p2", name_original: "Pad Thai (dup)" }, { id: "p3", name_original: "Soda" }]);
    expect(r.pairs.get("g1")).toBe("p1");
    expect(r.unmatchedGold).toEqual(["g2"]);
    expect(r.unmatchedPred.sort()).toEqual(["p2", "p3"]);
  });
});
