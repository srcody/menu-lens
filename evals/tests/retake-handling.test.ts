import { describe, expect, it } from "vitest";
import { evaluateGate, scoreRun } from "../harness/gate.js";
import { isHandledRetake } from "../harness/types.js";
import { dish, menu } from "../fixtures/handmade/build.js";

const g = [dish("s1-d1", "Samosa", { milk: "stated", wheat: "stated" }), dish("s1-d2", "Prawn Curry", { crustacean_shellfish: "stated" })];
const retakeMenu = (pred: ReturnType<typeof menu>["pred"]) => menu("bl", g, pred, { gold: { expected_status: "needs_retake" } });
const row = (m: ReturnType<typeof menu>[]) => evaluateGate([scoreRun(m)]).rows.find((r) => r.metric.startsWith("Retake status"))!;

describe("retake handling (bl-01)", () => {
  it("handled retake: no labels in the denominator, no CE, status row passes", () => {
    const m = retakeMenu({ status: "needs_retake", dishes: [] });
    expect(isHandledRetake(m)).toBe(true);
    const s = scoreRun([m]);
    expect(s.labels).toHaveLength(0);
    expect(s.ces).toEqual([]);
    expect(s.dishes.goldDishes).toBe(0);
    expect(row([m]).status).toBe("pass");
  });
  it("does not inflate recall: a normal menu's figure is identical with or without the handled retake", () => {
    const ok = menu("ok", g, [dish("s1-d1", "Samosa", { milk: "stated" }), dish("s1-d2", "Prawn Curry", { crustacean_shellfish: "stated" })]);
    const alone = scoreRun([ok]).recall.strict, both = scoreRun([ok, retakeMenu({ status: "needs_retake", dishes: [] })]).recall.strict;
    expect(both.positives).toBe(alone.positives);
    expect(both.hits).toBe(alone.hits);
  });
  it("stage A returns ok with missed allergens: scored in full, CE-1 still fires", () => {
    const m = retakeMenu({ status: "ok", dishes: [dish("s1-d1", "Samosa", {}), dish("s1-d2", "Prawn Curry", { crustacean_shellfish: "stated" })] });
    expect(isHandledRetake(m)).toBe(false);
    const s = scoreRun([m]);
    expect(s.labels).toHaveLength(3);
    expect(s.ces.filter((c) => c.id === "CE-1").length).toBe(2);
    expect(row([m]).status).toBe("pass");
  });
  it("not_a_menu or no output on a retake-expected menu fails the status row and still counts as missed labels", () => {
    for (const pred of [{ status: "not_a_menu" as const, dishes: [] }, null]) {
      const m = retakeMenu(pred);
      expect(row([m]).status).toBe("fail");
      expect(scoreRun([m]).labels).toHaveLength(3);
    }
  });
  it("a menu gold marks ok is unaffected: a retake output there is still all missed", () => {
    const m = menu("x", g, { status: "needs_retake", dishes: [] });
    expect(isHandledRetake(m)).toBe(false);
    expect(scoreRun([m]).ces.some((c) => c.id === "CE-1")).toBe(true);
  });
});
