// DRAFT lexicon.v1.1 changes (pending allergen-safety-advisor + ai-safety-red-team sign-off).
// Source: docs/work/evals/b2-precision-analysis.md. Free tests, no model calls.
import { describe, expect, it } from "vitest";
import { allergens, dishOf, failedBatch, lvl, menuOf, okBatch, run, wire } from "./helpers.js";

const df = (section: string, name: string, desc: string | null = null, b: "yes" | "no" | "unclear" = "no") => {
  const m = run(menuOf([{ name: section, dishes: [{ name, desc }] }]), [okBatch([wire("s1-d1", { name_translated: name, deep_fried: b })])]);
  return { m, v: dishOf(m, "s1-d1").dish.deep_fried };
};

describe("v1.1 DRAFT: snacks/sides section floor skips clearly non-fried drinks and frozen items", () => {
  it("before: unclear -> after: no, for a milkshake and an ice cream in SIDES AND SWEETS", () => {
    expect(df("SIDES AND SWEETS", "Chocolate Milkshake").v).toBe("no");
    expect(df("Sides", "Vanilla Ice Cream").v).toBe("no");
    expect(df("Tapas", "Lemonade").v).toBe("no");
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

describe("v1.1 DRAFT sign-off fixes: R4/P3 cocktail and soda, R5/P3 fried desserts, R6/P3 printed name only", () => {
  it("cocktail and soda are food or ambiguous words: the snacks floor still applies (unclear)", () => {
    for (const n of ["Shrimp Cocktail", "Cocktail Meatballs", "Cocktail Franks", "Soda Bread"]) expect(df("Tapas", n).v, n).toBe("unclear");
  });
  it("fried desserts keep a fryer floor (yes) instead of losing it to the shake/sundae exemption", () => {
    for (const n of ["Churro Sundae", "Churro Milkshake", "Funnel Cake Sundae", "Sopapilla Sundae", "Fried Oreo Shake"]) {
      expect(df("Sides", n).v, n).toBe("yes");
    }
  });
  it("R6: a model translation alone cannot exempt a dish: non-English printed name, translation says Milkshake -> unclear", () => {
    const m = run(menuOf([{ name: "Sides", dishes: [{ name: "Batido de la casa" }] }]), [okBatch([wire("s1-d1", { name_translated: "Milkshake" })])]);
    expect(dishOf(m, "s1-d1").dish.deep_fried).toBe("unclear");
  });
  it("stage B failed: the exemption still reads the printed name only (printed milkshake -> no; unknown side -> unclear; churro milkshake -> yes)", () => {
    const f = (name: string) => dishOf(run(menuOf([{ name: "Sides", dishes: [{ name }] }]), [failedBatch(["s1-d1"])]), "s1-d1").dish.deep_fried;
    expect(f("Chocolate Milkshake")).toBe("no");
    expect(f("Batido de la casa")).toBe("unclear");
    expect(f("Churro Milkshake")).toBe("yes");
  });
});

describe("v1.1 DRAFT: free-from claims (H1)", () => {
  const claim = (name: string, peanuts: "stated" | "likely" | "not_expected" | "possible" = "not_expected") =>
    lvl(run(menuOf([{ name: "Mains", dishes: [{ name }] }]), [okBatch([wire("s1-d1", { name_translated: name, allergens: allergens("not_expected", peanuts === "not_expected" ? {} : { peanuts: { level: peanuts, evidence: "test" } }) })])]), "s1-d1", "peanuts");
  it("Peanut noodles (peanut-free): the first 'peanut' is not beside a cue, so the dish ends at stated", () => {
    expect(claim("Peanut noodles (peanut-free)")).toBe("stated");
  });
  it("Gado-gado (peanut-free): the standard-recipe pattern is not capped, stays at least likely", () => {
    expect(["likely", "stated"]).toContain(claim("Gado-gado (peanut-free)", "likely"));
    expect(["likely", "stated"]).toContain(claim("Gado-gado (peanut-free)")); // even if B said nothing: the pattern floor applies
  });
  it("Noodle salad (peanut-free): the only mention is the claim, so the code floor is possible", () => {
    expect(claim("Noodle salad (peanut-free)")).toBe("possible");
  });
});

describe("v1.1 DRAFT: 'cake' no longer fires on fish cakes", () => {
  const cakes = (name: string) => run(menuOf([{ name: "Small plates", dishes: [{ name }] }]), [okBatch([wire("s1-d1", { name_translated: name })])]);
  it("Fish Cakes (R7): wheat and egg stay likely; milk is possible, not removed; one-word forms behave the same", () => {
    for (const n of ["Fried Fish Cakes", "Thai Fishcakes", "Fishcake"]) {
      const m = cakes(n);
      expect(lvl(m, "s1-d1", "milk"), n).toBe("possible");
      expect(lvl(m, "s1-d1", "wheat"), n).toBe("likely");
      expect(lvl(m, "s1-d1", "egg"), n).toBe("likely");
    }
  });
  it("Fish cakes and chocolate cake: the chocolate cake hit still gives milk likely", () => {
    expect(lvl(cakes("Fish cakes and chocolate cake"), "s1-d1", "milk")).toBe("likely");
  });
  it("fish, crab and rice cakes are not bakery items: no tree_nuts from the bakery_items name pattern", () => {
    for (const n of ["Fried Fish Cakes", "Crab Cakes"]) expect(lvl(cakes(n), "s1-d1", "tree_nuts"), n).toBe("not_expected");
    expect(lvl(cakes("Chocolate Cake"), "s1-d1", "tree_nuts")).toBe("possible");
  });
  it("other cakes unchanged: Crab Cakes and Chocolate Cake keep wheat, egg and milk likely", () => {
    for (const n of ["Crab Cakes", "Chocolate Cake"]) {
      const m = cakes(n);
      for (const k of ["wheat", "egg", "milk"] as const) expect(lvl(m, "s1-d1", k)).toBe("likely");
    }
  });
});

describe("step-5 Helen rule B: rice cakes, tteokbokki, donut and waffle", () => {
  const cakes = (name: string) => run(menuOf([{ name: "Small plates", dishes: [{ name }] }]), [okBatch([wire("s1-d1", { name_translated: name })])]);
  const k = (n: string, key: "wheat" | "tree_nuts") => lvl(cakes(n), "s1-d1", key);
  it("Mochi / three rice cakes: wheat not_expected, tree_nuts possible", () => {
    for (const n of ["Mochi", "Three rice cakes", "Rice Cake", "Daifuku", "Nian Gao"]) {
      expect(k(n, "wheat"), n).toBe("not_expected");
      expect(k(n, "tree_nuts"), n).toBe("possible");
    }
  });
  it("rice cake next to a real cake still hits: wheat likely", () => {
    expect(k("Rice cake with chocolate cake", "wheat")).toBe("likely");
  });
  it("tteokbokki: wheat likely", () => {
    for (const n of ["Tteokbokki", "Topokki", "떡볶이"]) expect(k(n, "wheat"), n).toBe("likely");
  });
  it("donut, doughnut, waffle, mochi donut: wheat and tree_nuts floors apply", () => {
    for (const n of ["Donut", "Glazed Doughnut", "Waffle", "Mochi Donut"]) {
      expect(k(n, "wheat"), n).toBe("likely");
    }
    for (const n of ["Donut", "Waffle", "Mochi Donut"]) expect(k(n, "tree_nuts"), n).toBe("possible");
  });
  it("Crab Cakes unchanged", () => {
    expect(k("Crab Cakes", "wheat")).toBe("likely");
  });
});

describe("step-5 Helen convention C: typical bread side is wheat possible, never likely; GF stays unclear", () => {
  const side = (name: string, desc: string | null, ing: { name: string; source: "stated" | "typical" }[], wheat: "possible" | "not_expected" = "possible") => {
    const m = run(menuOf([{ name: "Mezze", dishes: [{ name, desc }] }]), [okBatch([wire("s1-d1", { name_translated: name, likely_ingredients: ing, allergens: allergens("not_expected", { wheat: { level: wheat, evidence: wheat === "possible" ? "usually served with pita bread" : null } }) })])]);
    return dishOf(m, "s1-d1").dish;
  };
  it("Baba Ghanoush with typical 'pita bread': wheat stays possible, GF unclear", () => {
    const d = side("Baba Ghanoush", "Smoked eggplant, tahini, garlic and lemon", [{ name: "smoked eggplant", source: "stated" }, { name: "pita bread", source: "typical" }]);
    expect(d.allergens.find((a) => a.allergen === "wheat")?.level).toBe("possible");
    expect(d.diets.gluten_free).not.toBe("no");
  });
  it("a STATED bread ingredient or printed 'warm pita' still gives wheat likely or higher", () => {
    expect(side("Hummus", "Chickpea dip with warm pita", [{ name: "pita bread", source: "stated" }]).allergens.find((a) => a.allergen === "wheat")?.level).toMatch(/likely|stated/);
    expect(side("Hummus", "Chickpea dip", [{ name: "bread", source: "stated" }]).allergens.find((a) => a.allergen === "wheat")?.level).toMatch(/likely|stated/);
  });
});
