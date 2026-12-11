// Wire <-> canonical converters for schema v1.1 (PD §4.B, §8 "Versioning").
// Stage B emits `allergens` as an object keyed by all 15 keys (decoder-enforced completeness);
// the app, stage C and gold files use the canonical `AllergenFlag[]` in ALLERGEN_KEYS order.
// These functions never coerce or lower anything: invalid input throws. Coercing a missing key
// to `ask` is stage C rule C-1 (A4), not a converter job.

import { ALLERGEN_KEYS } from "./constants.js";
import {
  allergenFlagsSchema,
  enrichedDishSchema,
  enrichedDishWireSchema,
  wireAllergensSchema,
  type AllergenFlag,
  type Dish,
  type EnrichedDish,
  type EnrichedDishWire,
  type WireAllergens,
} from "./schema.js";

export class WireConversionError extends Error {
  constructor(message: string, readonly details: string[] = []) {
    super(details.length > 0 ? `${message}: ${details.join("; ")}` : message);
    this.name = "WireConversionError";
  }
}

function issues(e: { issues: { path: (string | number)[]; message: string }[] }): string[] {
  return e.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
}

/** Keyed wire object -> canonical array (ALLERGEN_KEYS order). Throws if any key is missing or unknown. */
export function wireToFlags(wire: WireAllergens): AllergenFlag[] {
  const parsed = wireAllergensSchema.safeParse(wire);
  if (!parsed.success) throw new WireConversionError("invalid wire allergens", issues(parsed.error));
  return ALLERGEN_KEYS.map((allergen) => {
    const v = parsed.data[allergen];
    return { allergen, level: v.level, evidence: v.evidence };
  });
}

/** Canonical array -> keyed wire object. Throws on missing, duplicate or unknown keys. */
export function flagsToWire(flags: readonly AllergenFlag[]): WireAllergens {
  const parsed = allergenFlagsSchema.safeParse(flags);
  if (!parsed.success) throw new WireConversionError("invalid allergen flags", issues(parsed.error));
  const byKey = new Map(parsed.data.map((f) => [f.allergen, f]));
  const out = {} as WireAllergens;
  for (const k of ALLERGEN_KEYS) {
    const f = byKey.get(k);
    if (f === undefined) throw new WireConversionError(`missing allergen key ${k}`);
    out[k] = { level: f.level, evidence: f.evidence };
  }
  return out;
}

/**
 * Merge a stage-A dish with its stage-B wire enrichment into a canonical EnrichedDish.
 * IDs must match (IDs never change between stages). The result is validated.
 */
export function mergeEnriched(dish: Dish, wire: EnrichedDishWire): EnrichedDish {
  if (dish.id !== wire.id) {
    throw new WireConversionError(`dish id mismatch: stage A ${dish.id}, stage B ${wire.id}`);
  }
  const w = enrichedDishWireSchema.safeParse(wire);
  if (!w.success) throw new WireConversionError("invalid wire dish", issues(w.error));
  const { allergens, ...rest } = w.data;
  const merged = {
    ...rest,
    name_original: dish.name_original,
    description_original: dish.description_original,
    price: dish.price,
    price_text: dish.price_text,
    legibility: dish.legibility,
    allergens: wireToFlags(allergens),
  };
  const r = enrichedDishSchema.safeParse(merged);
  if (!r.success) throw new WireConversionError("invalid enriched dish", issues(r.error));
  return r.data;
}

/** Canonical EnrichedDish -> stage-A Dish part. */
export function toDish(e: EnrichedDish): Dish {
  return {
    id: e.id,
    name_original: e.name_original,
    description_original: e.description_original,
    price: e.price,
    price_text: e.price_text,
    legibility: e.legibility,
  };
}

/**
 * Canonical EnrichedDish -> stage-B wire dish (for gold fixtures and round-trip tests).
 * `analysis_failed` is stage-C state and is not part of the wire format, so it is dropped.
 */
export function toWire(e: EnrichedDish): EnrichedDishWire {
  return {
    id: e.id,
    name_translated: e.name_translated,
    explanation: e.explanation,
    likely_ingredients: e.likely_ingredients.map((i) => ({ ...i })),
    allergens: flagsToWire(e.allergens),
    diets: { ...e.diets },
    diet_notes: e.diet_notes,
    calories: e.calories === null ? null : { ...e.calories },
    spice_level: e.spice_level,
    deep_fried: e.deep_fried,
    menu_claims: [...e.menu_claims],
  };
}
