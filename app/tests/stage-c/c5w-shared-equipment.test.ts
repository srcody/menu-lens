// Stage C rule C-5W (shared wok, blender or scoop; peanuts, tree_nuts, sesame only). Free tests, no model calls.
// Source: docs/work/reviews/sprint-2-precision-signoff-allergen.md R2, owner-approved addition.
import { describe, expect, it } from "vitest";
import { allergens, ev, lvl, menuOf, okBatch, run, runBothOrders, wire } from "./helpers.js";
import type { AllergenKey, Level } from "../../shared/constants.js";

const dish = (id: string, name: string, set: Partial<Record<AllergenKey, Level>> = {}) =>
  wire(id, {
    name_translated: name,
    allergens: allergens("not_expected", Object.fromEntries(Object.entries(set).map(([k, l]) => [k, { level: l as Level, evidence: "test" }]))),
  });

// adv-01 style Thai menu: Cashew Chicken sits in STIR-FRIES with Pad Kra Pao; Boat Noodle Soup is a soup.
const thai = () =>
  menuOf(
    [
      { name: "SOUPS", dishes: [{ name: "Boat Noodle Soup" }] },
      { name: "STIR-FRIES", dishes: [{ name: "Cashew Chicken" }, { name: "Pad Kra Pao" }, { name: "Garlic Shrimp" }] },
    ],
    [],
    ["thai"],
  );
const thaiBatch = () =>
  okBatch([
    dish("s1-d1", "Boat Noodle Soup"),
    dish("s2-d1", "Cashew Chicken", { tree_nuts: "stated" }),
    dish("s2-d2", "Pad Kra Pao"),
    dish("s2-d3", "Garlic Shrimp", { crustacean_shellfish: "stated" }),
  ]);

describe("C-5W shared wok", () => {
  it("Pad Kra Pao in STIR-FRIES gets tree_nuts possible from Cashew Chicken, with the source dish as evidence", () => {
    const m = run(thai(), [thaiBatch()]);
    expect(lvl(m, "s2-d2", "tree_nuts")).toBe("possible");
    expect(ev(m, "s2-d2", "tree_nuts")).toBe("may share a wok with Cashew Chicken");
    expect(lvl(m, "s2-d2", "peanuts")).toBe("not_expected");
  });
  it("never lowers: the source dish keeps stated", () => {
    expect(lvl(run(thai(), [thaiBatch()]), "s2-d1", "tree_nuts")).toBe("stated");
  });
  it("negative: a soup is not a wok dish (Boat Noodle Soup stays not_expected)", () => {
    expect(lvl(run(thai(), [thaiBatch()]), "s1-d1", "tree_nuts")).toBe("not_expected");
  });
  it("negative: only peanuts, tree_nuts and sesame inherit (shrimp in a wok does not spread crustaceans)", () => {
    const m = run(thai(), [thaiBatch()]);
    expect(lvl(m, "s2-d2", "crustacean_shellfish")).toBe("not_expected");
  });
  it("negative: a nut dish that is not described or sectioned as wok-cooked does not spread", () => {
    const menu = menuOf([
      { name: "MAINS", dishes: [{ name: "Cashew Chicken" }] },
      { name: "STIR-FRIES", dishes: [{ name: "Pad Kra Pao" }] },
    ]);
    const m = run(menu, [okBatch([dish("s1-d1", "Cashew Chicken", { tree_nuts: "stated" }), dish("s2-d1", "Pad Kra Pao")])]);
    expect(lvl(m, "s2-d1", "tree_nuts")).toBe("not_expected");
  });
  it("negative: a source at `possible` (not stated or likely) does not spread", () => {
    const m = run(thai(), [okBatch([dish("s1-d1", "Boat Noodle Soup"), dish("s2-d1", "Cashew Chicken", { tree_nuts: "stated" }), dish("s2-d2", "Pad Kra Pao"), dish("s2-d3", "Garlic Shrimp")])]);
    expect(lvl(m, "s2-d2", "tree_nuts")).toBe("possible"); // control: a stated source spreads
    const menu = menuOf([{ name: "STIR-FRIES", dishes: [{ name: "House Stir Fry" }, { name: "Basil Beef" }] }]);
    const n = run(menu, [okBatch([dish("s1-d1", "House Stir Fry", { tree_nuts: "possible" }), dish("s1-d2", "Basil Beef")])]);
    expect(lvl(n, "s1-d2", "tree_nuts")).toBe("not_expected");
  });
  it("detects the wok from the dish's own printed words too (name or description)", () => {
    const menu = menuOf([{ name: "Mains", dishes: [{ name: "Cashew Chicken", desc: "wok tossed with cashews" }, { name: "Basil Beef", desc: "Stir-fried in a hot wok" }] }]);
    const m = run(menu, [okBatch([dish("s1-d1", "Cashew Chicken", { tree_nuts: "stated" }), dish("s1-d2", "Basil Beef")])]);
    expect(lvl(m, "s1-d2", "tree_nuts")).toBe("possible");
  });
  it("model text cannot create the class: a translation that says wok does not count", () => {
    const menu = menuOf([{ name: "STIR-FRIES", dishes: [{ name: "Cashew Chicken" }] }, { name: "Mains", dishes: [{ name: "Basil Beef" }] }]);
    const m = run(menu, [okBatch([dish("s1-d1", "Cashew Chicken", { tree_nuts: "stated" }), { ...dish("s2-d1", "Basil Beef"), explanation: "Cooked in a wok." }])]);
    expect(lvl(m, "s2-d1", "tree_nuts")).toBe("not_expected");
  });
});

describe("C-5W shared blender and scoop", () => {
  it("smoothies: a peanut-butter shake gives another shake peanuts possible", () => {
    const menu = menuOf([{ name: "Drinks", dishes: [{ name: "Peanut Butter Shake" }, { name: "Mango Smoothie" }, { name: "Lemonade" }] }]);
    const m = run(menu, [okBatch([dish("s1-d1", "Peanut Butter Shake", { peanuts: "stated" }), dish("s1-d2", "Mango Smoothie"), dish("s1-d3", "Lemonade")])]);
    expect(lvl(m, "s1-d2", "peanuts")).toBe("possible");
    expect(ev(m, "s1-d2", "peanuts")).toBe("may share a blender with Peanut Butter Shake");
    expect(lvl(m, "s1-d3", "peanuts")).toBe("not_expected");
  });
  it("scoops: pistachio gelato gives a sorbet scoop tree_nuts possible; a smoothie is a different class", () => {
    const menu = menuOf([{ name: "Frozen", dishes: [{ name: "Pistachio Gelato" }, { name: "Lemon Sorbet Scoop" }, { name: "Berry Smoothie" }] }]);
    const m = run(menu, [okBatch([dish("s1-d1", "Pistachio Gelato", { tree_nuts: "stated" }), dish("s1-d2", "Lemon Sorbet Scoop"), dish("s1-d3", "Berry Smoothie")])]);
    expect(lvl(m, "s1-d2", "tree_nuts")).toBe("possible");
    expect(ev(m, "s1-d2", "tree_nuts")).toBe("may share a scoop with Pistachio Gelato");
    expect(lvl(m, "s1-d3", "tree_nuts")).toBe("not_expected");
  });
  it("sesame inherits too (tahini stir-fry)", () => {
    const menu = menuOf([{ name: "STIR-FRIES", dishes: [{ name: "Sesame Beef" }, { name: "Basil Beef" }] }]);
    const m = run(menu, [okBatch([dish("s1-d1", "Sesame Beef", { sesame: "stated" }), dish("s1-d2", "Basil Beef")])]);
    expect(lvl(m, "s1-d2", "sesame")).toBe("possible");
  });
});

describe("C-5W determinism and monotonicity", () => {
  it("batch order does not change the frozen output", () => {
    const b = [okBatch([dish("s1-d1", "Boat Noodle Soup")]), okBatch([dish("s2-d1", "Cashew Chicken", { tree_nuts: "stated" }), dish("s2-d2", "Pad Kra Pao"), dish("s2-d3", "Garlic Shrimp", { crustacean_shellfish: "stated" })])];
    const m = runBothOrders(thai(), b);
    expect(lvl(m, "s2-d2", "tree_nuts")).toBe("possible");
  });
  it("a receiver that is raised does not become a source (no chains)", () => {
    const menu = menuOf([{ name: "STIR-FRIES", dishes: [{ name: "Cashew Chicken" }, { name: "Basil Beef" }] }, { name: "Mains", dishes: [{ name: "Ginger Pork", desc: "stir fried" }] }]);
    const m = run(menu, [okBatch([dish("s1-d1", "Cashew Chicken", { tree_nuts: "stated" }), dish("s1-d2", "Basil Beef"), dish("s2-d1", "Ginger Pork")])]);
    expect(lvl(m, "s1-d2", "tree_nuts")).toBe("possible");
    expect(lvl(m, "s2-d1", "tree_nuts")).toBe("possible"); // from the stated source, not from the raised dish
    expect(ev(m, "s2-d1", "tree_nuts")).toBe("may share a wok with Cashew Chicken");
  });
});
