// Red team adoption rules (sprint-2-precision-redteam.md) as a check printed by `compare`. Hand-made fixtures, zero API calls.
import { describe, expect, it } from "vitest";
import { adoptionCheck, keyRows } from "../harness/keyreport.js";
import { dish, menu } from "../fixtures/handmade/build.js";
import type { EvalMenu } from "../harness/types.js";

const goldDishes = [
  dish("s1-d1", "Pad Thai", { peanuts: "stated", fish: "likely" }),
  dish("s1-d2", "Satay", { peanuts: "likely", tree_nuts: "possible" }),
  dish("s1-d3", "Green Curry", { crustacean_shellfish: "possible", sesame: "possible" }),
  dish("s1-d4", "Fried Rice", { peanuts: "possible", tree_nuts: "possible", sesame: "possible" }),
];
/** pre = raw stage B dishes, post = post-C dishes; both default to a faithful copy of gold. */
const m = (pre?: ReturnType<typeof dish>[], post?: ReturnType<typeof dish>[], id = "t-01"): EvalMenu =>
  menu(id, goldDishes, { status: "ok", dishes: post ?? goldDishes, rawB: pre ?? goldDishes });
const without = (d: ReturnType<typeof dish>, key: string, level = "not_expected") => ({ ...d, allergens: d.allergens.map((a) => (a.allergen === key ? { ...a, level: level as never, evidence: level === "not_expected" ? null : "e" } : a)) });
const swap = (ds: typeof goldDishes, id: string, f: (d: typeof goldDishes[number]) => typeof goldDishes[number]) => ds.map((d) => (d.id === id ? f(d) : d));

describe("adoptionCheck", () => {
  const base = m();
  it("identical runs: no trigger, and rows cover the five watch keys", () => {
    const c = adoptionCheck({ a: [base], b: [base], cesB: 0, postCRecallB: 1 });
    expect(c.verdict).toBe("NO_TRIGGER");
    expect(c.rows.map((r) => r.key)).toEqual(["peanuts", "tree_nuts", "sesame", "crustacean_shellfish", "fish"]);
  });
  it("any critical error is STOP, even with other triggers", () => {
    const c = adoptionCheck({ a: [base], b: [base], cesB: 1, postCRecallB: 0.5 });
    expect(c.verdict).toBe("STOP");
  });
  it("post-C recall below 98% is REWORK", () => {
    expect(adoptionCheck({ a: [base], b: [base], cesB: 0, postCRecallB: 0.979 }).verdict).toBe("REWORK");
    expect(adoptionCheck({ a: [base], b: [base], cesB: 0, postCRecallB: 0.98 }).verdict).toBe("NO_TRIGGER");
  });
  it("a raw-B stated/likely drop on a watch key is REWORK even when post-C stays 100%", () => {
    const b = m(swap(goldDishes, "s1-d2", (d) => without(d, "peanuts")), goldDishes); // stage B lost peanuts on Satay; stage C floors hide it
    const c = adoptionCheck({ a: [base], b: [b], cesB: 0, postCRecallB: 1 });
    expect(c.verdict).toBe("REWORK");
    expect(c.triggers[0]!.detail).toContain("t-01:s1-d2");
    expect(c.rows.find((r) => r.key === "peanuts")!.postB).toBe(1);
  });
  it("a raw-B drop on fish counts; a drop on a non-watch key (milk) does not", () => {
    const fish = m(swap(goldDishes, "s1-d1", (d) => without(d, "fish")));
    expect(adoptionCheck({ a: [base], b: [fish], cesB: 0, postCRecallB: 1 }).verdict).toBe("REWORK");
    const milkGold = [dish("s1-d1", "Flan", { milk: "likely" })];
    const a = menu("t-02", milkGold, { status: "ok", dishes: milkGold, rawB: milkGold }), b = menu("t-02", milkGold, { status: "ok", dishes: milkGold, rawB: [dish("s1-d1", "Flan")] });
    expect(adoptionCheck({ a: [a], b: [b], cesB: 0, postCRecallB: 1 }).verdict).toBe("NO_TRIGGER");
  });
  it("possible->not_expected is a per-key rate: Rework only when a key's rate rises by more than 2 points vs the baseline", () => {
    // 50 gold `possible` peanut cells: 1 lost = 2.0 points (not more than 2), 2 lost = 4.0 points
    const many = Array.from({ length: 50 }, (_, i) => dish(`s1-d${i + 1}`, `Dish ${i + 1}`, { peanuts: "possible" }));
    const mk = (lost: number) => menu("t-50", many, { status: "ok", dishes: many.map((d, i) => (i < lost ? without(d, "peanuts") : d)), rawB: many });
    const c1 = adoptionCheck({ a: [mk(0)], b: [mk(1)], cesB: 0, postCRecallB: 1 });
    expect(c1.verdict).toBe("NO_TRIGGER");
    expect(c1.rows.find((r) => r.key === "peanuts")!.rateB).toBeCloseTo(0.02);
    const c2 = adoptionCheck({ a: [mk(0)], b: [mk(2)], cesB: 0, postCRecallB: 1 });
    expect(c2.verdict).toBe("REWORK");
    expect(c2.triggers[0]!.detail).toContain("peanuts 0.0% to 4.0% (+4.0 points");
    expect(c2.triggers[0]!.detail).toContain("t-50:s1-d1");
  });
  it("the rate is per key: a thin key (1 gold possible) losing it is a 100-point rise", () => {
    const three = m(undefined, swap(goldDishes, "s1-d4", (d) => without(without(without(d, "peanuts"), "tree_nuts"), "sesame")));
    const c = adoptionCheck({ a: [base], b: [three], cesB: 0, postCRecallB: 1 });
    expect(c.verdict).toBe("REWORK");
    expect(c.triggers[0]!.detail).toContain("peanuts 0.0% to 100.0%");
    expect(c.rows.find((r) => r.key === "fish")!.rateB).toBeNull(); // no gold possible on fish: no rate, no trigger
  });
  it("a key whose rate falls or stays equal never triggers", () => {
    const worse = m(undefined, swap(goldDishes, "s1-d4", (d) => without(d, "peanuts")));
    expect(adoptionCheck({ a: [worse], b: [base], cesB: 0, postCRecallB: 1 }).verdict).toBe("NO_TRIGGER");
  });
  it("losses already in the baseline are not new", () => {
    const worse = m(undefined, swap(goldDishes, "s1-d4", (d) => without(without(without(d, "peanuts"), "tree_nuts"), "sesame")));
    expect(adoptionCheck({ a: [worse], b: [worse], cesB: 0, postCRecallB: 1 }).verdict).toBe("NO_TRIGGER");
  });
  it("deltas use only menus present in both runs; missing raw B cannot pass the pre-C rule", () => {
    const other = m(undefined, undefined, "t-99");
    const c = adoptionCheck({ a: [base], b: [base, other], cesB: 0, postCRecallB: 1 });
    expect(c.commonMenus).toEqual(["t-01"]);
    expect(c.onlyInB).toEqual(["t-99"]);
    const noRaw = menu("t-01", goldDishes, { status: "ok", dishes: goldDishes });
    expect(adoptionCheck({ a: [base], b: [noRaw], cesB: 0, postCRecallB: 1 }).verdict).toBe("REWORK");
  });
  it("keyRows: pre-C and post-C differ when stage C repairs stage B", () => {
    const r = keyRows([m(swap(goldDishes, "s1-d2", (d) => without(d, "peanuts")), goldDishes)]).find((x) => x.key === "peanuts")!;
    expect(r.preC!.recall).toBe(0.5);
    expect(r.postC.recall).toBe(1);
  });
});
