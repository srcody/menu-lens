import { describe, expect, it } from "vitest";
import { scoreGuard } from "../harness/guard.js";
import { scoreRecall } from "../harness/recall.js";
import { label } from "../fixtures/handmade/build.js";
import type { LabelRecord } from "../harness/types.js";
import type { CriticalError } from "../harness/critical.js";

/** n positives spread over `menus` menus (one dish each), the first `misses` are misses. */
function keyLabels(key: LabelRecord["key"], n: number, misses: number, menus = 20, dishPrefix = key): LabelRecord[] {
  return Array.from({ length: n }, (_, i) => label(`m${i % menus}`, `${dishPrefix}-d${i}`, key, { miss: i < misses }));
}
const filler = (n: number) => Array.from({ length: n }, (_, i) => label(`f${i % 30}`, `fill-d${i}`, "milk"));

describe("GS section 9 sesame case: pooled recall hides a collapse", () => {
  const labels = [...keyLabels("sesame", 39, 9), ...filler(551)]; // 590 pooled positives
  it("pooled recall is about 98.5% and would pass", () => {
    const r = scoreRecall(labels);
    expect(labels).toHaveLength(590);
    expect(r.strict.recall).toBeCloseTo(581 / 590, 5);
    expect(r.gate!).toBeGreaterThanOrEqual(0.98);
  });
  it("guard flags sesame 30/39 = 76.9% as PER_ALLERGEN_REWORK", () => {
    const g = scoreGuard([labels]);
    expect(g.perKey.find((k) => k.key === "sesame")!.recallStrict).toBeCloseTo(30 / 39, 5);
    expect(g.status.sesame).toBe("rework");
    expect(g.flags.PER_ALLERGEN_REWORK).toBe(true);
  });
});

describe("per-key statuses", () => {
  it("pass: every US-9 key has >= 30 positives, no misses, enough positives to be proven", () => {
    const keys = ["milk", "egg", "fish", "crustacean_shellfish", "tree_nuts", "peanuts", "wheat", "soy", "sesame"] as const;
    const labels = keys.flatMap((k) => keyLabels(k, 150, 0, 30));
    const g = scoreGuard([labels]);
    expect(g.flags).toEqual({ PER_ALLERGEN_REWORK: false, UNVERIFIED: false, NOT_PROVEN: false });
    expect(Object.values(g.status).every((s) => s === "ok")).toBe(true);
  });
  it("fewer than 30 positives -> unverified (gate cannot pass), not silently ok", () => {
    const g = scoreGuard([keyLabels("peanuts", 29, 0)]);
    expect(g.status.peanuts).toBe("unverified");
    expect(g.flags.UNVERIFIED).toBe(true);
  });
  it("lower bound under 95% with point >= 95% -> not proven, NOT Rework", () => {
    const g = scoreGuard([keyLabels("fish", 39, 0, 30)]); // 0.05^(1/39) = 92.6%
    expect(g.status.fish).toBe("not_proven");
    expect(g.flags.NOT_PROVEN).toBe(true);
    expect(g.flags.PER_ALLERGEN_REWORK).toBe(false);
  });
  it("worst repeat counts for the 95% point rule", () => {
    const g = scoreGuard([keyLabels("soy", 50, 0, 30), keyLabels("soy", 50, 5, 30)]);
    expect(g.status.soy).toBe("rework");
  });
});

describe("S2.2 cluster, three parts (risk keys: peanuts, sesame, tree_nuts, crustacean_shellfish)", () => {
  const big = (k: LabelRecord["key"], misses: LabelRecord[] = []) => [...keyLabels(k, 300, 0, 40).filter((l) => !misses.some((m) => m.dishId === l.dishId)), ...misses];

  it("part 1: 2 distinct dish misses on one key, union of repeats (a dish missed in either repeat counts, in both counts once)", () => {
    const a = label("m1", "d1", "peanuts", { miss: true }), b = label("m2", "d2", "peanuts", { miss: true });
    // repeat 1 misses only d1, repeat 2 misses only d2: neither repeat alone has 2, the union does
    const g = scoreGuard([[...big("peanuts"), a], [...big("peanuts"), b]]);
    expect(g.clusters.some((c) => c.part === 1)).toBe(true);
    expect(g.flags.PER_ALLERGEN_REWORK).toBe(true);
    // same dish missed in both repeats counts once: no cluster
    const g2 = scoreGuard([[...big("peanuts"), a], [...big("peanuts"), a]]);
    expect(g2.clusters).toHaveLength(0);
    expect(g2.flags.PER_ALLERGEN_REWORK).toBe(false);
  });
  it("part 2: 2 misses across the four keys on ONE menu (one miss each on different keys)", () => {
    const x = label("thai-1", "d1", "peanuts", { miss: true }), y = label("thai-1", "d2", "crustacean_shellfish", { miss: true });
    const g = scoreGuard([[...big("peanuts"), ...big("crustacean_shellfish"), x, y]]);
    expect(g.clusters.map((c) => c.part)).toEqual([2]);
    expect(g.flags.PER_ALLERGEN_REWORK).toBe(true);
  });
  it("part 2 does not fire when the two misses sit on different menus and different keys", () => {
    const x = label("thai-1", "d1", "peanuts", { miss: true }), y = label("thai-2", "d2", "crustacean_shellfish", { miss: true });
    const g = scoreGuard([[...big("peanuts"), ...big("crustacean_shellfish"), x, y]]);
    expect(g.clusters).toHaveLength(0);
  });
  it("part 3: any CE-1 or CE-2 on a risk key", () => {
    const ce: CriticalError = { id: "CE-1", menuId: "m", dishId: "d", key: "sesame", detail: "x" };
    const g = scoreGuard([big("sesame")], [ce]);
    expect(g.clusters.map((c) => c.part)).toEqual([3]);
  });
  it("a miss uses the STRICT definition: gold stated shown as ask counts; gold possible shown not_expected does not", () => {
    const ask = (d: string) => label("m9", d, "tree_nuts", { goldLevel: "stated", predLevel: "ask", hitLenient: true, hitStrict: false });
    const g = scoreGuard([[...big("tree_nuts"), ask("a1"), ask("a2")]]);
    expect(g.clusters.some((c) => c.part === 1)).toBe(true);
    // gold `possible` is not a positive label at all, so it can never appear as a cluster miss
    const none = scoreGuard([big("tree_nuts")]);
    expect(none.clusters).toHaveLength(0);
  });
  it("misses on non-risk keys never form a cluster", () => {
    const g = scoreGuard([[...big("milk"), label("m", "d1", "milk", { miss: true }), label("m", "d2", "milk", { miss: true })]]);
    expect(g.clusters).toHaveLength(0);
  });
});
