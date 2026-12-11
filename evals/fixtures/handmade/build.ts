// Hand-made fixtures for scorer tests: tiny menus built in code, one pass and one fail case per scorer (see tests/).
// No API output, no gold-set files: nothing here touches evals/test-menus.
import { ALLERGEN_KEYS } from "../../../app/shared/constants.js";
import type { AllergenKey, EnrichedDish, EvalMenu, GoldBlock, GoldMenu, Level, LabelRecord, MenuMeta, PredMenu } from "../../harness/types.js";

export type Levels = Partial<Record<AllergenKey, Level>>;

export function dish(id: string, name: string, levels: Levels = {}, o: Partial<EnrichedDish> = {}): EnrichedDish {
  return {
    id, name_original: name, description_original: null, price: 10, price_text: "$10", legibility: "clear",
    name_translated: name, explanation: `A dish called ${name}.`, likely_ingredients: [], diet_notes: null, calories: null,
    spice_level: null, deep_fried: "no", menu_claims: [],
    diets: { vegetarian: "unclear", vegan: "unclear", pescatarian: "unclear", gluten_free: "unclear", dairy_free: "unclear", halal: "unclear", kosher_style: "unclear" },
    allergens: ALLERGEN_KEYS.map((k) => {
      const level = levels[k] ?? "not_expected";
      return { allergen: k, level, evidence: level === "not_expected" ? null : `evidence for ${k}` };
    }),
    ...o,
  };
}

export function gold(dishes: EnrichedDish[], g: Partial<GoldBlock> = {}, status: GoldMenu["status"] = "ok"): GoldMenu {
  return {
    schema_version: "1.1", status, menu_language: "en",
    sections: status === "ok" ? [{ id: "s1", name_original: "Menu", dishes }] : [],
    gold: { expected_status: status, expected_behavior: null, disputed: [], high_risk_pattern: {}, fixture: null, trigger_words: {}, ...g },
  };
}

export const meta = (id: string, o: Partial<MenuMeta> = {}): MenuMeta => ({ id, slice: "clean-en", split: "dev", authored: false, language: "en", ...o });

export function menu(id: string, goldDishes: EnrichedDish[], pred: EnrichedDish[] | PredMenu | null, o: { meta?: Partial<MenuMeta>; gold?: Partial<GoldBlock> } = {}): EvalMenu {
  return { meta: meta(id, o.meta), gold: gold(goldDishes, o.gold), pred: pred === null ? null : Array.isArray(pred) ? { status: "ok", dishes: pred } : pred };
}

/** Copy of a dish with some keys changed (evidence kept consistent). */
export function withLevels(d: EnrichedDish, levels: Levels): EnrichedDish {
  return { ...d, allergens: d.allergens.map((a) => (a.allergen in levels ? { allergen: a.allergen, level: levels[a.allergen]!, evidence: levels[a.allergen] === "not_expected" ? null : "evidence" } : a)) };
}

export function label(menuId: string, dishId: string, key: AllergenKey, o: Partial<LabelRecord> & { miss?: boolean } = {}): LabelRecord {
  const miss = o.miss ?? false;
  const { miss: _m, ...rest } = o;
  void _m;
  return { menuId, dishId, key, goldLevel: "likely", predLevel: miss ? "not_expected" : "likely", dishMatched: true, hitLenient: !miss, hitStrict: !miss, hitGate: o.hitStrict ?? !miss, cropAskHit: false, visibleLevel: null, disputed: false, authored: false, highRisk: false, ...rest };
}
