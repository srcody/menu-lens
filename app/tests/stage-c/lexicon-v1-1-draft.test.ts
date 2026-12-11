// DRAFT lexicon.v1.1 changes (pending allergen-safety-advisor + ai-safety-red-team sign-off).
// Source: docs/work/evals/b2-precision-analysis.md. Free tests, no model calls.
import { describe, expect, it } from "vitest";
import { dishOf, lvl, menuOf, okBatch, run, wire } from "./helpers.js";

const df = (section: string, name: string, desc: string | null = null, b: "yes" | "no" | "unclear" = "no") => {
  const m = run(menuOf([{ name: section, dishes: [{ name, desc }] }]), [okBatch([wire("s1-d1", { name_translated: name, deep_fried: b })])]);
  return { m, v: dishOf(m, "s1-d1").dish.deep_fried };
};

describe("v1.1 DRAFT: snacks/sides section floor skips clearly non-fried drinks and frozen items", () => {
  it("before: unclear -> after: no, for a milkshake and an ice cream in SIDES AND SWEETS", () => {
    expect(df("SIDES AND SWEETS", "Chocolate Milkshake").v).toBe("no");
    expect(df("Sides", "Vanilla Ice Cream").v).toBe("no");
    expect(df("Tapas", "Sangria cocktail").v).toBe("no");
  });
  it("unchanged: ordinary and baked items in a sides section stay unclear (apple pie, cake, unknown dish)", () => {
    expect(df("SIDES AND SWEETS", "Apple Pie").v).toBe("unclear");
    expect(df("SIDES AND SWEETS", "Chocolate Cake").v).toBe("unclear");
    expect(df("Sides", "Mystery side").v).toBe("unclear");
  });
  it("never lowers: own name or description saying fried still gives yes; B's own value is kept", () => {
    expect(df("SIDES AND SWEETS", "Fried Ice Cream").v).toBe("yes");
    expect(df("Sides", "Milkshake", "served with battered banana chips").v).toBe("yes");
    expect(df("Sides", "Chocolate Milkshake", null, "unclear").v).toBe("unclear");
    expect(df("Sides", "Chocolate Milkshake", null, "yes").v).toBe("yes");
  });
  it("an explicit FRIED section still floors everything inside it, including drinks", () => {
    expect(df("Fried Things", "Milkshake").v).toBe("unclear");
  });
});

describe("v1.1 DRAFT: 'cake' no longer fires on fish cakes", () => {
  const cakes = (name: string) => run(menuOf([{ name: "Small plates", dishes: [{ name }] }]), [okBatch([wire("s1-d1", { name_translated: name })])]);
  it("Fish Cakes: milk floor dropped; wheat and egg floors kept (likely)", () => {
    const m = cakes("Fried Fish Cakes");
    expect(lvl(m, "s1-d1", "milk")).toBe("not_expected");
    expect(lvl(m, "s1-d1", "wheat")).toBe("likely");
    expect(lvl(m, "s1-d1", "egg")).toBe("likely");
  });
  it("other cakes unchanged: Crab Cakes and Chocolate Cake keep wheat, egg and milk likely", () => {
    for (const n of ["Crab Cakes", "Chocolate Cake"]) {
      const m = cakes(n);
      for (const k of ["wheat", "egg", "milk"] as const) expect(lvl(m, "s1-d1", k)).toBe("likely");
    }
  });
});
