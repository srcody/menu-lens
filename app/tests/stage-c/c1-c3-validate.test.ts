// C-1 validate (incl. model allowlist, F-7) and C-3 fail-safe (PD §4.B steps 1-2; ARR R3, ALG-2, ALG-18).
import { describe, expect, it } from "vitest";
import { ALLERGEN_KEYS } from "../../shared/constants.js";
import { CHECK_FAILED, StageCSession } from "../../shared/stage-c/index.js";
import { validateEnrichedDish } from "../../shared/schema.js";
import { allergens, dishOf, ev, expectAllAtLeast, failedBatch, fit, lvl, menuOf, okBatch, run, wire } from "./helpers.js";

const menu = () => menuOf([{ name: "Main", dishes: [{ name: "Grilled chicken" }, { name: "Green salad" }] }]);
const chicken = (o = {}) => wire("s1-d1", { name_translated: "Grilled chicken", ...o });
const salad = () => wire("s1-d2", { name_translated: "Green salad" });

describe("C-1 validate", () => {
  it("a missing key becomes ask, never not_expected", () => {
    const a = allergens() as Record<string, unknown>;
    delete a.sesame;
    const m = run(menu(), [okBatch([chicken({ allergens: a as never }), salad()])]);
    expect(lvl(m, "s1-d1", "sesame")).toBe("ask");
    expect(lvl(m, "s1-d1", "milk")).toBe("not_expected");
  });
  it("an invalid level becomes ask", () => {
    const a = allergens("not_expected", { milk: { level: "none" as never, evidence: null } });
    const m = run(menu(), [okBatch([chicken({ allergens: a }), salad()])]);
    expect(lvl(m, "s1-d1", "milk")).toBe("ask");
  });
  it("bad evidence never lowers a valid stated level; it only replaces the evidence", () => {
    const a = allergens("not_expected", {
      milk: { level: "stated", evidence: "" },
      egg: { level: "likely", evidence: "x".repeat(200) },
      fish: { level: "not_expected", evidence: "" },
    });
    const m = run(menu(), [okBatch([chicken({ allergens: a }), salad()])]);
    expect(lvl(m, "s1-d1", "milk")).toBe("stated");
    expect(ev(m, "s1-d1", "milk")?.length).toBeGreaterThan(0);
    expect(lvl(m, "s1-d1", "egg")).toBe("likely");
    expect(ev(m, "s1-d1", "egg")!.length).toBeLessThanOrEqual(120);
    expect(lvl(m, "s1-d1", "fish")).toBe("ask"); // malformed not_expected -> ask
  });
  it("calories min > max makes the dish invalid -> C-3, keeping valid stated/likely levels", () => {
    const a = allergens("not_expected", { milk: { level: "stated", evidence: "menu: 'cheese'" } });
    const m = run(menu(), [okBatch([chicken({ allergens: a, calories: { min: 900, max: 100, basis: "estimate" } }), salad()])]);
    const d = dishOf(m, "s1-d1").dish;
    expect(d.analysis_failed).toBe(true);
    expect(lvl(m, "s1-d1", "milk")).toBe("stated");
    expectAllAtLeast(m, "s1-d1", "ask");
  });
  it("IDs must match the batch: missing -> C-3, duplicate -> C-3, extra ignored", () => {
    const m1 = run(menu(), [okBatch([chicken()], ["s1-d1", "s1-d2"])]);
    expect(m1.diagnostics.fail_reasons["s1-d2"]).toBe("dish_missing");
    const m2 = run(menu(), [okBatch([chicken(), chicken(), salad()], ["s1-d1", "s1-d2"])]);
    expect(m2.diagnostics.fail_reasons["s1-d1"]).toBe("dish_duplicate");
    const m3 = run(menu(), [okBatch([chicken(), salad(), wire("s9-d9")], ["s1-d1", "s1-d2"])]);
    expect(m3.failed_count).toBe(0);
  });
  it.each([
    ["foreign model", { model: "claude-sonnet-5-5", status: "ok" }, "model_mismatch"],
    ["missing model", { status: "ok" }, "model_mismatch"],
    ["empty model", { model: "", status: "ok" }, "model_mismatch"],
    ["near-miss model", { model: "claude-opus-5-5-x", status: "ok" }, "model_mismatch"],
    ["status failed", { model: "claude-opus-5-5", status: "failed" }, "batch_failed"],
    ["no meta", null, "batch_failed"],
  ])("F-7 browser check: %s -> whole batch C-3", (_n, meta, reason) => {
    const m = run(menu(), [{ ids: ["s1-d1", "s1-d2"], meta: meta as never, body: { dishes: [chicken(), salad()] } }]);
    expect(m.failed_count).toBe(2);
    expect(m.diagnostics.fail_reasons["s1-d1"]).toBe(reason);
  });
  it("an undecodable body -> C-3", () => {
    const m = run(menu(), [{ ids: ["s1-d1", "s1-d2"], meta: { model: "claude-opus-5-5", status: "ok" }, body: "garbage" }]);
    expect(m.diagnostics.fail_reasons["s1-d1"]).toBe("body_invalid");
  });
  it("frozen dishes always pass the canonical schema (15 keys, evidence rules)", () => {
    const m = run(menu(), [okBatch([chicken()], ["s1-d1"]), failedBatch(["s1-d2"])]);
    for (const d of m.dishes) expect(validateEnrichedDish(JSON.parse(JSON.stringify(d.dish))).ok).toBe(true);
  });
});

describe("C-3 fail-safe", () => {
  it("all 15 keys ask, diets unclear, analysis_failed, ALG-18 text", () => {
    const m = run(menuOf([{ name: "Main", dishes: [{ name: "Grilled chicken" }, { name: "Rice" }, { name: "Beans" }, { name: "Corn" }] }]), [
      failedBatch(["s1-d1"]),
      okBatch(["s1-d2", "s1-d3", "s1-d4"].map((id) => wire(id))),
    ]);
    const d = dishOf(m, "s1-d1").dish;
    expect(d.analysis_failed).toBe(true);
    for (const k of ALLERGEN_KEYS) expect(lvl(m, "s1-d1", k)).toBe("ask");
    expect(d.explanation).toBe(CHECK_FAILED);
    expect(CHECK_FAILED).toBe("Menu Lens couldn't check allergens for these dishes. Ask your server.");
    expect(fit(m, "s1-d1", "vegan")).toBe("unclear");
  });
  it("is a starting state, not an exit: C-4 still raises a failed dish (Camarones fritos)", () => {
    const m = run(menuOf([{ name: "Main", dishes: [{ name: "Camarones fritos" }] }]), [failedBatch(["s1-d1"])]);
    expect(lvl(m, "s1-d1", "crustacean_shellfish")).toBe("stated");
    expect(dishOf(m, "s1-d1").dish.deep_fried).toBe("yes");
  });
  it("a stalled stream: dishes no batch delivered become C-3 at the freeze", () => {
    const s = new StageCSession(menu());
    s.addBatch(okBatch([chicken()], ["s1-d1"]));
    const m = s.freeze();
    expect(m.diagnostics.fail_reasons["s1-d2"]).toBe("never_arrived");
    expectAllAtLeast(m, "s1-d2", "ask");
  });
});
