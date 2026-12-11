// Hand-made stage C fixtures. No model output, no paid calls, no held-out menu text.
import { expect } from "vitest";
import { ALLERGEN_KEYS, DIET_KEYS, type AllergenKey, type DietKey, type Level } from "../../shared/constants.js";
import type { Diets, EnrichedDishWire, Menu, Profile, WireAllergens } from "../../shared/schema.js";
import { StageCSession, type BatchInput, type FrozenMenu, type StageCOptions } from "../../shared/stage-c/index.js";

export const OK_META = { model: "claude-opus-5-5", status: "ok" } as const;

export interface DishSpec {
  name: string;
  desc?: string | null;
  price?: number | null;
  legibility?: "clear" | "partial" | "unclear";
}
export interface SectionSpec {
  name: string;
  dishes: DishSpec[];
}

/** Build a Menu; dish IDs are s{section}-d{n}. */
export function menuOf(sections: SectionSpec[], notices: string[] = [], cuisine: string[] = []): Menu {
  return {
    schema_version: "1.1",
    status: "ok",
    status_reason: null,
    menu_language: "es",
    cuisine_guess: cuisine,
    currency: "USD",
    menu_allergen_notices: notices,
    sections: sections.map((s, si) => ({
      id: `s${si + 1}`,
      name_original: s.name,
      dishes: s.dishes.map((d, di) => ({
        id: `s${si + 1}-d${di + 1}`,
        name_original: d.name,
        description_original: d.desc ?? null,
        price: d.price === undefined ? 10 : d.price,
        price_text: d.price === null ? null : `$${d.price ?? 10}`,
        legibility: d.legibility ?? "clear",
      })),
    })),
  };
}

export function allergens(level: Level = "not_expected", overrides: Partial<Record<AllergenKey, { level: Level; evidence: string | null }>> = {}): WireAllergens {
  const out = {} as WireAllergens;
  for (const k of ALLERGEN_KEYS) {
    out[k] = overrides[k] ?? { level, evidence: level === "not_expected" ? null : "test evidence" };
  }
  return out;
}

export function diets(fit: "yes" | "no" | "unclear" = "yes", overrides: Partial<Diets> = {}): Diets {
  return { ...(Object.fromEntries(DIET_KEYS.map((k) => [k, fit])) as Diets), ...overrides };
}

export function wire(id: string, o: Partial<EnrichedDishWire> = {}): EnrichedDishWire {
  return {
    id,
    name_translated: "Dish",
    explanation: "A dish from this menu.",
    likely_ingredients: [],
    allergens: allergens(),
    diets: diets(),
    diet_notes: null,
    calories: null,
    spice_level: null,
    deep_fried: "no",
    menu_claims: [],
    ...o,
  };
}

/** "Fries": B returned effective deep_fried yes and every key not_expected (PD §4.B.2). */
export function fries(id: string, o: Partial<EnrichedDishWire> = {}): EnrichedDishWire {
  return wire(id, { name_translated: "French fries", deep_fried: "yes", ...o });
}

export const okBatch = (dishes: EnrichedDishWire[], ids?: string[]): BatchInput => ({
  ids: ids ?? dishes.map((d) => d.id),
  meta: OK_META,
  body: { dishes },
});
export const failedBatch = (ids: string[], fail_reason = "refusal"): BatchInput => ({
  ids,
  meta: { model: "claude-opus-5-5", status: "failed", fail_reason },
  body: null,
});

export function profile(p: Partial<Profile> = {}): Profile {
  return { allergens: [], diets: [], language: "en", budget_max: null, likes: [], dislikes: [], eu_mode: false, ...p };
}

export function run(menu: Menu, batches: BatchInput[], opts: StageCOptions = {}): FrozenMenu {
  const s = new StageCSession(menu, opts);
  for (const b of batches) s.addBatch(b);
  return s.freeze();
}

/** Run in the given order and in reverse; assert identical frozen output (PD §4.B.2 determinism). */
export function runBothOrders(menu: Menu, batches: BatchInput[], opts: StageCOptions = {}): FrozenMenu {
  const a = run(menu, batches, opts);
  const b = run(menu, [...batches].reverse(), opts);
  expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  return a;
}

export function dishOf(m: FrozenMenu, id: string) {
  const d = m.dishes.find((x) => x.dish.id === id);
  if (!d) throw new Error(`no dish ${id}`);
  return d;
}

export function lvl(m: FrozenMenu, id: string, k: AllergenKey): Level {
  const f = dishOf(m, id).dish.allergens.find((x) => x.allergen === k);
  if (!f) throw new Error(`missing key ${k}`);
  return f.level;
}

export function ev(m: FrozenMenu, id: string, k: AllergenKey): string | null {
  return dishOf(m, id).dish.allergens.find((x) => x.allergen === k)?.evidence ?? null;
}

export function fit(m: FrozenMenu, id: string, d: DietKey) {
  return dishOf(m, id).dish.diets[d];
}

const SEV: Record<Level, number> = { stated: 4, likely: 3, ask: 2, possible: 2, not_expected: 0 };
export const atLeast = (l: Level, floor: Level) => SEV[l] >= SEV[floor];

/** Every key is >= `floor`. */
export function expectAllAtLeast(m: FrozenMenu, id: string, floor: Level): void {
  for (const k of ALLERGEN_KEYS) expect(atLeast(lvl(m, id, k), floor), `${id}.${k}=${lvl(m, id, k)}`).toBe(true);
}
