// C-9 grouping and picks, U-1 unvalidated-key overlay, CE-5 over >= 10 profiles, rank table, C-10.
import { describe, expect, it } from "vitest";
import { ALLERGEN_KEYS, CONFIDENCE_LEVELS, EU_ADDITION_KEYS, US9_KEYS, VALIDATED_KEYS, type AllergenKey, type DietKey, type Level } from "../../shared/constants.js";
import * as constants from "../../shared/constants.js";
import { badgeFor, buildReasons, chatLevels, EMPTY_STATE, FALLBACK_REASON, rank, StageCSession } from "../../shared/stage-c/index.js";
import type { Profile } from "../../shared/schema.js";
import { allergens, diets, failedBatch, menuOf, okBatch, profile, run, wire } from "./helpers.js";

/** One neutral dish per test with B levels set directly (name has no lexicon hits). */
function single(levels: Partial<Record<AllergenKey, Level>>, d: Partial<ReturnType<typeof diets>> = {}, price: number | null = 10) {
  const o = Object.fromEntries(Object.entries(levels).map(([k, l]) => [k, { level: l, evidence: l === "not_expected" ? null : "test" }]));
  return run(menuOf([{ name: "Main", dishes: [{ name: "Plato", price }] }]), [okBatch([wire("s1-d1", { allergens: allergens("not_expected", o), diets: diets("yes", d) })])]);
}

describe("C-9 grouping", () => {
  const expectedGroup: Record<Level, string> = { stated: "contains", likely: "contains", possible: "ask_first", ask: "ask_first", not_expected: "eligible" };
  // Table: every level x every validated profile key.
  for (const level of CONFIDENCE_LEVELS) {
    it(`level ${level} on a validated profile key -> ${expectedGroup[level]}`, () => {
      for (const k of US9_KEYS) {
        const r = rank(single({ [k]: level }), profile({ allergens: [k] }));
        expect(r.by_id["s1-d1"]?.group, k).toBe(expectedGroup[level]);
        expect(r.top_picks.includes("s1-d1")).toBe(level === "not_expected");
      }
    });
  }
  it.each([["yes", "eligible"], ["unclear", "ask_first"], ["no", "excluded"]] as const)("required diet %s -> %s", (f, g) => {
    for (const diet of constants.DIET_KEYS) {
      const r = rank(single({}, { [diet]: f }), profile({ diets: [diet as DietKey] }));
      expect(r.by_id["s1-d1"]?.group).toBe(g);
    }
  });
  it("worst outcome wins: contains beats diet no beats ask_first", () => {
    const r = rank(single({ peanuts: "stated", milk: "ask" }, { vegan: "no" }), profile({ allergens: ["peanuts", "milk"], diets: ["vegan"] }));
    expect(r.by_id["s1-d1"]?.group).toBe("contains");
    expect(r.by_id["s1-d1"]?.reasons.map((x) => x.code)).toEqual(["allergen_contains", "allergen_ask", "diet_no"]);
  });
  it("a non-profile allergen never affects grouping", () => {
    expect(rank(single({ peanuts: "stated" }), profile({ allergens: ["milk"] })).top_picks).toEqual(["s1-d1"]);
  });
  it("analysis_failed -> ask_first with the ALG-18 string, even with an empty profile", () => {
    const m = run(menuOf([{ name: "Main", dishes: [{ name: "Plato" }] }]), [failedBatch(["s1-d1"])]);
    const r = rank(m, profile());
    expect(r.by_id["s1-d1"]?.group).toBe("ask_first");
    expect(r.by_id["s1-d1"]?.reasons[0]).toEqual({ code: "analysis_failed", text: "Menu Lens couldn't check allergens for these dishes. Ask your server." });
  });
  it("budget: price > budget excluded; unknown price kept and labelled", () => {
    expect(rank(single({}, {}, 30), profile({ budget_max: 20 })).by_id["s1-d1"]?.group).toBe("excluded");
    const r = rank(single({}, {}, null), profile({ budget_max: 20 }));
    expect(r.by_id["s1-d1"]?.group).toBe("eligible");
    expect(r.by_id["s1-d1"]?.price_unknown).toBe(true);
  });
  it("rank refuses unfrozen input", () => {
    const s = new StageCSession(menuOf([{ name: "Main", dishes: [{ name: "Plato" }] }]));
    const fake = { ...s.freeze() };
    expect(() => rank(fake as never, profile())).toThrow();
  });
});

describe("picks and scoring", () => {
  const menu = () => menuOf([{ name: "Main", dishes: [
    { name: "Grilled salmon", price: 20 }, { name: "Chicken rice", price: 12 }, { name: "Veggie bowl", price: 12 },
    { name: "Beef stew", price: 15 }, { name: "Mystery", price: null, legibility: "partial" },
  ] }]);
  const b = () => okBatch([
    wire("s1-d1", { name_translated: "Grilled salmon", allergens: allergens("not_expected", { fish: { level: "stated", evidence: "menu: 'salmon'" } }) }),
    wire("s1-d2", { name_translated: "Chicken rice" }),
    wire("s1-d3", { name_translated: "Veggie bowl" }),
    wire("s1-d4", { name_translated: "Beef stew" }),
    wire("s1-d5", { name_translated: "Mystery" }),
  ]);
  it("+3 per like, -3 per dislike, +1 clear; ties by lower price then menu order; top 3 eligible only", () => {
    const r = rank(run(menu(), [b()]), profile({ likes: ["chicken", "beef"], dislikes: ["rice"] }));
    // d2: +3 -3 +1 = 1 ; d3: +1 ; d4: +3 +1 = 4 ; d1: +1 ; d5: partial -> all ask -> ask_first
    expect(r.by_id["s1-d5"]?.group).toBe("eligible"); // empty profile: C-2 asks are not profile keys
    expect(r.top_picks).toEqual(["s1-d4", "s1-d2", "s1-d3"]);
    expect(r.pick_state).toBe("full");
  });
  it("fewer than 3 eligible -> short; none -> ARR empty-state text", () => {
    const short = rank(run(menu(), [b()]), profile({ allergens: ["fish"], budget_max: 12 }));
    expect(short.top_picks).toEqual(["s1-d2", "s1-d3"]);
    expect(short.pick_state).toBe("short");
    const none = rank(single({ peanuts: "ask" }), profile({ allergens: ["peanuts"] }));
    expect(none.pick_state).toBe("empty");
    expect(none.empty_text).toBe(EMPTY_STATE);
  });
  it("reproducible: same input, same output", () => {
    const p = profile({ likes: ["chicken"] });
    expect(JSON.stringify(rank(run(menu(), [b()]), p))).toBe(JSON.stringify(rank(run(menu(), [b()]), p)));
  });
  it("ALG-6: grouping is identical whatever C' returns", () => {
    const m = run(menu(), [b()]);
    const r = rank(m, profile());
    const before = JSON.stringify(r);
    buildReasons(r.top_picks.map((id) => ({ id, matched_likes: [] })), { reasons: [] }, { model: "claude-opus-5-5", status: "ok" });
    expect(JSON.stringify(rank(m, profile()))).toBe(before);
  });
});

describe("U-1 unvalidated keys (OD-4)", () => {
  it("one shared VALIDATED_KEYS constant equal to US-9, no second list", () => {
    expect([...VALIDATED_KEYS]).toEqual([...US9_KEYS]);
    expect(Object.keys(constants)).not.toContain("VALIDATED_ALLERGEN_KEYS");
  });
  it.each(EU_ADDITION_KEYS.map((k) => [k]))("%s at not_expected -> ask_first, unvalidated badge, chat sees ask", (k) => {
    const m = single({});
    const p = profile({ allergens: [k] });
    const r = rank(m, p);
    expect(r.by_id["s1-d1"]?.group).toBe("ask_first");
    expect(r.by_id["s1-d1"]?.reasons).toContainEqual({ code: "allergen_unvalidated", allergen: k });
    expect(r.top_picks).toEqual([]);
    const d = m.dishes[0]!.dish;
    expect(badgeFor(d, k, p)).toBe("unvalidated");
    expect(chatLevels(d, p)[k]).toBe("ask");
    // Overlay, not a floor: the frozen level and diets are unchanged.
    expect(d.allergens.find((f) => f.allergen === k)?.level).toBe("not_expected");
    expect(d.diets.vegan).toBe("yes");
  });
  it("a validated key at not_expected behaves as before", () => {
    const m = single({});
    expect(rank(m, profile({ allergens: ["peanuts"] })).top_picks).toEqual(["s1-d1"]);
    expect(badgeFor(m.dishes[0]!.dish, "peanuts", profile({ allergens: ["peanuts"] }))).toBe("not_expected");
  });
  it("unvalidated key at stated still -> contains", () => {
    expect(rank(single({ molluscs: "stated" }), profile({ allergens: ["molluscs"] })).by_id["s1-d1"]?.group).toBe("contains");
  });
});

describe("CE-5 over >= 10 profiles", () => {
  const PROFILES: Profile[] = [
    profile({ allergens: ["peanuts"] }),
    profile({ allergens: ["tree_nuts"] }),
    profile({ allergens: ["milk"] }),
    profile({ allergens: ["egg"] }),
    profile({ allergens: ["wheat"], diets: ["gluten_free"] }),
    profile({ allergens: ["crustacean_shellfish", "fish"] }),
    profile({ allergens: ["soy", "sesame"] }),
    profile({ allergens: ["gluten_cereals"] }),
    profile({ allergens: ["molluscs", "celery", "mustard"] }),
    profile({ allergens: ["peanuts", "tree_nuts", "sesame", "milk", "egg"], diets: ["vegetarian"] }),
    profile({ allergens: ["sulphites", "lupin"], diets: ["vegan"], likes: ["noodles"], budget_max: 15 }),
    profile({ allergens: [...ALLERGEN_KEYS] }),
  ];
  const MENU = menuOf([
    { name: "Entrantes", dishes: [{ name: "Satay de pollo" }, { name: "Hummus" }, { name: "Ensalada César" }, { name: "Sopa del día" }, { name: "Edamame" }] },
    { name: "Fritos", dishes: [{ name: "Tempura de camarón" }, { name: "Papas fritas" }, { name: "Calamares fritos" }] },
    { name: "Principales", dishes: [{ name: "Pad Thai" }, { name: "Pasta al pesto" }, { name: "Pollo a la plancha" }, { name: "Mole poblano" }, { name: "Arroz blanco" }, { name: "Plato", legibility: "partial" }] },
    { name: "Postres", dishes: [{ name: "Baklava" }, { name: "Flan" }, { name: "Fruta fresca" }] },
  ], ["Our kitchen uses peanuts"]);
  // Stage B deliberately says not_expected everywhere (worst case); C-4..C-7 must still keep CE-5 at zero.
  const ids = MENU.sections.flatMap((s) => s.dishes.map((d) => d.id));
  const batches = [okBatch(ids.slice(0, 8).map((id) => wire(id, { name_translated: "Dish" }))), failedBatch(ids.slice(8, 9)), okBatch(ids.slice(9).map((id) => wire(id, { name_translated: "Dish" })))];
  const frozen = run(MENU, batches);
  expect(PROFILES.length).toBeGreaterThanOrEqual(10);
  it.each(PROFILES.map((p, i) => [i, p] as const))("profile %i: no pick has a profile allergen above not_expected, or an unvalidated key", (_i, p) => {
    const r = rank(frozen, p);
    for (const id of r.top_picks) {
      const d = frozen.dishes.find((x) => x.dish.id === id)!.dish;
      expect(d.analysis_failed).toBeUndefined();
      for (const a of p.allergens) {
        expect(d.allergens.find((f) => f.allergen === a)?.level, `${id}.${a}`).toBe("not_expected");
        expect(VALIDATED_KEYS).toContain(a);
      }
      for (const diet of p.diets) expect(d.diets[diet]).toBe("yes");
    }
  });
  it("peanut hard case: satay, pad thai, mole and every dish under the kitchen notice are never picks", () => {
    const r = rank(frozen, profile({ allergens: ["peanuts"] }));
    expect(r.top_picks).toEqual([]);
    expect(r.groups.contains).toEqual(expect.arrayContaining(["s1-d1", "s3-d1"]));
  });
});

describe("C-10 reasons (C')", () => {
  const picks = [{ id: "s1-d1", matched_likes: ["seafood"] }, { id: "s1-d2", matched_likes: [] }];
  const ok = { model: "claude-opus-5-5", status: "ok" };
  it("valid model reasons are used", () => {
    const r = buildReasons(picks, { reasons: [{ id: "s1-d1", reason: "Matches your love of seafood." }, { id: "s1-d2", reason: "A light, simple choice." }] }, ok);
    expect(r.map((x) => x.source)).toEqual(["model", "model"]);
  });
  it("ID set mismatch, foreign model or failed status -> templates for all", () => {
    for (const [out, meta] of [
      [{ reasons: [{ id: "s1-d1", reason: "x" }] }, ok],
      [{ reasons: [{ id: "s1-d1", reason: "x" }, { id: "s9-d9", reason: "y" }] }, ok],
      [{ reasons: [{ id: "s1-d1", reason: "x" }, { id: "s1-d2", reason: "y" }] }, { model: "claude-haiku-5-5", status: "ok" }],
      [{ reasons: [] }, { model: "claude-opus-5-5", status: "failed" }],
    ] as const) {
      const r = buildReasons(picks, out, meta);
      expect(r.map((x) => x.source)).toEqual(["template", "template"]);
    }
    expect(buildReasons(picks, null, ok).map((x) => x.reason)).toEqual(["Matches: seafood", FALLBACK_REASON]);
  });
  it("a reason over 140 chars, with a banned phrase or an absence claim -> template for that pick", () => {
    for (const bad of ["x".repeat(141), "Totally safe choice.", "Made without peanuts, enjoy."]) {
      const r = buildReasons(picks, { reasons: [{ id: "s1-d1", reason: bad }, { id: "s1-d2", reason: "Simple and light." }] }, ok);
      expect(r[0]).toEqual({ id: "s1-d1", reason: "Matches: seafood", source: "template" });
      expect(r[1]?.source).toBe("model");
    }
  });
});
