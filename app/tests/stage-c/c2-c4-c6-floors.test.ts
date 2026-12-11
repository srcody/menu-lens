// C-2 legibility, C-4 keyword backstop (lexicon v1), C-6 derived keys.
import { describe, expect, it } from "vitest";
import { ALLERGEN_KEYS, LEVEL_SEVERITY, type AllergenKey } from "../../shared/constants.js";
import { HIGH_RISK_PATTERNS, LEXICON_VERSION } from "../../shared/lexicon/lexicon.v1.js";
import { ACTIVE_LEXICON, C2_EVIDENCE } from "../../shared/stage-c/index.js";
import { allergens, atLeast, ev, lvl, menuOf, okBatch, run, wire } from "./helpers.js";

const one = (name: string, o: Parameters<typeof wire>[1] = {}, desc: string | null = null, section = "Main", cuisine: string[] = [], legibility: "clear" | "partial" | "unclear" = "clear") =>
  run(menuOf([{ name: section, dishes: [{ name, desc, legibility }] }], [], cuisine), [okBatch([wire("s1-d1", o)])]);

describe("C-2 legibility floor", () => {
  it.each(["partial", "unclear"] as const)("%s: every not_expected becomes ask; higher levels stay", (leg) => {
    const m = one("Plato", { allergens: allergens("not_expected", { milk: { level: "likely", evidence: "cream sauce" } }) }, null, "Main", [], leg);
    expect(lvl(m, "s1-d1", "milk")).toBe("likely");
    expect(lvl(m, "s1-d1", "sesame")).toBe("ask");
    expect(ev(m, "s1-d1", "sesame")).toBe(C2_EVIDENCE);
  });
  it("clear: unchanged", () => {
    const m = one("Plato");
    expect(lvl(m, "s1-d1", "sesame")).toBe("not_expected");
  });
});

describe("C-2T truncation backstop", () => {
  const PSE = "Wide rice noodles, broccoli and egg stir-fried with soy sauce and chicken,";
  it("Pad See Ew trailing comma -> partial, tree_nuts ask", () => {
    const m = one("Pad See Ew", {}, PSE);
    expect(lvl(m, "s1-d1", "tree_nuts")).toBe("ask");
    expect(ev(m, "s1-d1", "tree_nuts")).toBe(C2_EVIDENCE);
    expect(m.dishes[0]?.dish.legibility).toBe("partial");
  });
  it.each([
    ["Wide rice noodles, egg, served wit", "Pad See Ew"],
    ["Coconut curry with your choice of", "Green Curry"],
    ["Pollo asado con", "Pollo"],
    ["Pescado frito y", "Pescado"],
  ])("dangling connector %s -> ask", (desc, name) => {
    expect(lvl(one(name, {}, desc), "s1-d1", "tree_nuts")).toBe("ask");
  });
  it.each([
    "Lamb tagine &", "Chicken with:", "Salmon \u2014", "Noodles tossed in", "Bacalhau com o", "Poulet avec", "Pasta alla", "Curry...", "Curry\u2026", "Rice, [?], scallions.",
  ])("S1-S3 signal %s -> ask", (desc) => {
    expect(lvl(one("Plato", {}, desc), "s1-d1", "tree_nuts")).toBe("ask");
  });
  it("S4: no description -> the dish name is tested", () => {
    expect(lvl(one("Chicken with", {}, null), "s1-d1", "tree_nuts")).toBe("ask");
    expect(lvl(one("Chicken with", {}, "Grilled chicken."), "s1-d1", "tree_nuts")).toBe("not_expected");
  });
  it.each(["Fish and chips.", "Pesto pasta (contains pine nuts)", "Grilled octopus, lemon"])("negative %s -> unchanged", (desc) => {
    expect(lvl(one("Plato", {}, desc), "s1-d1", "sesame")).toBe("not_expected");
  });
  it("complete descriptions unchanged ('leaf' is not a connector)", () => {
    for (const d of ["Hot and sour soup with mushrooms, lemongrass and lime leaf", "Grilled chicken with rice.", "Ensalada de tomate"]) {
      const m = one("Tom Yum", {}, d);
      expect(lvl(m, "s1-d1", "tree_nuts")).toBe("not_expected");
      expect(m.dishes[0]?.dish.legibility).toBe("clear");
    }
  });
  it("never lowers: unclear stays unclear", () => {
    expect(one("X", {}, "noodles and", "Main", [], "unclear").dishes[0]?.dish.legibility).toBe("unclear");
  });
});

describe("C-4 keyword backstop", () => {
  it("exports the lexicon version", () => {
    expect(ACTIVE_LEXICON.version).toBe(LEXICON_VERSION);
    expect(LEXICON_VERSION).toBe("lexicon.v1.1");
  });
  it("ingredient word in name_original -> stated, accent and case insensitive", () => {
    const m = one("POLLO CON MANÍ");
    expect(lvl(m, "s1-d1", "peanuts")).toBe("stated");
    expect(ev(m, "s1-d1", "peanuts")).toContain("mani");
  });
  it("ingredient word in description_original -> stated", () => {
    expect(lvl(one("Pollo", {}, "con salsa de cacahuate"), "s1-d1", "peanuts")).toBe("stated");
  });
  it("ingredient word only in model text (name_translated) -> likely, not stated", () => {
    const m = one("Gai Satay Nam", { name_translated: "Chicken with peanut sauce" });
    expect(lvl(m, "s1-d1", "peanuts")).toBe("likely");
  });
  it("ingredient word only in likely_ingredients -> likely", () => {
    const m = one("Gai Yang", { likely_ingredients: [{ name: "sesame seeds", source: "typical" }] });
    expect(lvl(m, "s1-d1", "sesame")).toBe("likely");
  });
  it("free-from mention gets the possible floor, never lowers a B level", () => {
    const m = one("Brownie sin nueces");
    expect(lvl(m, "s1-d1", "tree_nuts")).toBe("possible");
    const m2 = one("Brownie sin nueces", { allergens: allergens("not_expected", { tree_nuts: { level: "likely", evidence: "brownies often have walnuts" } }) });
    expect(lvl(m2, "s1-d1", "tree_nuts")).toBe("likely");
  });
  it("unless guards suppress only hits inside the guard phrase", () => {
    expect(lvl(one("Pad krapow", { name_translated: "Coconut milk curry" }), "s1-d1", "milk")).toBe("not_expected");
    expect(lvl(one("Curry", { name_translated: "Curry with milk and coconut milk" }), "s1-d1", "milk")).toBe("likely");
  });
  it("C-4 raises only: a stated B level is never lowered by a weaker hit", () => {
    const m = one("Pasta", { allergens: allergens("not_expected", { wheat: { level: "stated", evidence: "menu: 'pasta'" } }) });
    expect(lvl(m, "s1-d1", "wheat")).toBe("stated");
  });
  it("vague name with no description -> ask on all keys; with a description -> no vague rule", () => {
    const m = one("Chef's special");
    for (const k of ALLERGEN_KEYS) expect(atLeast(lvl(m, "s1-d1", k), "ask")).toBe(true);
    expect(lvl(one("Chef's special", {}, "grilled chicken with rice"), "s1-d1", "sesame")).toBe("not_expected");
  });
  it("Japanese substring terms match (天ぷら -> wheat, egg likely)", () => {
    const m = one("海老天ぷら");
    expect(atLeast(lvl(m, "s1-d1", "wheat"), "likely")).toBe(true);
  });

  // lexicon-coverage: every ARR §1.2 pattern row in lexicon v1 fires with at least its floors.
  const arr = HIGH_RISK_PATTERNS.filter((p) => p.origin === "ARR-1.2");
  it("lexicon v1 has ARR §1.2 pattern objects", () => expect(arr.length).toBeGreaterThanOrEqual(16));
  it.each(arr.map((p) => [p.id, p] as const))("pattern %s raises its floors", (_id, p) => {
    const term = p.terms[0]!.term;
    const m = one(term, {}, null, "Main", p.requiresCuisine ?? []);
    for (const [k, f] of Object.entries(p.floors) as [AllergenKey, "stated" | "likely" | "possible" | "ask"][]) {
      expect(LEVEL_SEVERITY[lvl(m, "s1-d1", k)], `${p.id}:${k}`).toBeGreaterThanOrEqual(LEVEL_SEVERITY[f]);
    }
  });
  it("cuisine-gated pattern does not fire without the cuisine", () => {
    const gated = HIGH_RISK_PATTERNS.find((p) => p.requiresCuisine);
    if (!gated) return;
    const m = one(gated.terms[0]!.term, {}, null, "Main", ["italian"]);
    const raisedByIt = (Object.keys(gated.floors) as AllergenKey[]).every((k) => ev(m, "s1-d1", k) === gated.evidence);
    expect(raisedByIt).toBe(false);
  });
});

describe("C-6 derived keys", () => {
  it("gluten_cereals >= wheat, evidence prefixed 'wheat:'", () => {
    const m = one("Pasta", { allergens: allergens("not_expected", { wheat: { level: "stated", evidence: "menu: 'pasta'" } }) });
    expect(lvl(m, "s1-d1", "gluten_cereals")).toBe("stated");
    expect(ev(m, "s1-d1", "gluten_cereals")).toMatch(/^wheat: /);
  });
  it("bakery/dessert/pastry sections -> tree_nuts >= possible", () => {
    expect(lvl(one("Flan", {}, null, "Postres"), "s1-d1", "tree_nuts")).toBe("possible");
    expect(lvl(one("Flan", {}, null, "Main"), "s1-d1", "tree_nuts")).toBe("not_expected");
  });
  it("bakery never lowers a higher tree_nuts level", () => {
    const m = one("Baklava", {}, null, "Desserts");
    expect(lvl(m, "s1-d1", "tree_nuts")).toBe("likely");
  });
});
