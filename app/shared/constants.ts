// Shared constants for Menu Lens (schema v1.1, OD-7).
// Owner: ai-pipeline-architect. Imported by Netlify functions AND the browser (PD §2.1 F-2).
// Source of truth: docs/work/spec/ai-pipeline-design.md §2, §4.A, §4.B, §4.C (U-1).

/** Schema version sent in every `Menu` and every function `meta` envelope. Any change needs an eval run. */
export const SCHEMA_VERSION = "1.1" as const;
export type SchemaVersion = typeof SCHEMA_VERSION;

/**
 * Models whose output may supply allergen levels (PD §2, §2.1 F-2/F-3).
 * Exact string match only. Changes ONLY with an owner-approved eval report naming the model.
 * 2026-12-11: owner approved claude-sonnet-5-5 for the EVAL-ONLY comparison (OD-15). The app's request
 * builders still send APP_MODEL claude-opus-5-5; switching the app needs a separate owner approval backed by evals.
 */
export const EVALUATED_MODELS: readonly string[] = Object.freeze(["claude-opus-5-5", "claude-sonnet-5-5"]);

/** F-3: exact match; missing, empty or non-string model = mismatch. */
export function isEvaluatedModel(model: unknown): boolean {
  return typeof model === "string" && model.length > 0 && EVALUATED_MODELS.includes(model);
}

/** US 9 allergen keys (ARR §1.1). */
export const US9_KEYS = [
  "milk",
  "egg",
  "fish",
  "crustacean_shellfish",
  "tree_nuts",
  "peanuts",
  "wheat",
  "soy",
  "sesame",
] as const;

/** EU additions. Always enriched (OD-4); EU mode only changes profile suggestions. */
export const EU_ADDITION_KEYS = [
  "gluten_cereals",
  "celery",
  "mustard",
  "lupin",
  "molluscs",
  "sulphites",
] as const;

/** All 15 canonical keys, in canonical order. Every enriched dish carries every one of them. */
export const ALLERGEN_KEYS = [...US9_KEYS, ...EU_ADDITION_KEYS] as const;
export type AllergenKey = (typeof ALLERGEN_KEYS)[number];

/**
 * U-1 (OD-4, PD §4.C): keys validated by evals. Starts as US-9 only. A key is added only with an
 * owner-approved eval report showing >= 30 gold positives, recall >= 98% and zero critical errors
 * for that key (PRD AC-3.15). One shared constant: do not create a second list.
 */
export const VALIDATED_KEYS: readonly AllergenKey[] = Object.freeze([...US9_KEYS]);

export function isValidatedKey(key: AllergenKey): boolean {
  return VALIDATED_KEYS.includes(key);
}

/** Confidence levels (ARR §2.1). */
export const CONFIDENCE_LEVELS = ["stated", "likely", "possible", "not_expected", "ask"] as const;
export type Level = (typeof CONFIDENCE_LEVELS)[number];

/** Severity for stage C "raise only" rules: stated > likely > ask = possible > not_expected (S.2). */
export const LEVEL_SEVERITY: Readonly<Record<Level, number>> = Object.freeze({
  stated: 4,
  likely: 3,
  ask: 2,
  possible: 2,
  not_expected: 0,
});

/** Levels that require non-empty evidence (S.9 #3). Only `not_expected` may have null evidence. */
export const EVIDENCE_REQUIRED_LEVELS: readonly Level[] = Object.freeze([
  "stated",
  "likely",
  "possible",
  "ask",
]);
export const EVIDENCE_MAX_CHARS = 120;

export const FIT_VALUES = ["yes", "no", "unclear"] as const;
export type Fit = (typeof FIT_VALUES)[number];

export const DIET_KEYS = [
  "vegetarian",
  "vegan",
  "pescatarian",
  "gluten_free",
  "dairy_free",
  "halal",
  "kosher_style",
] as const;
export type DietKey = (typeof DIET_KEYS)[number];

export const MENU_STATUSES = ["ok", "needs_retake", "not_a_menu"] as const;
export const LEGIBILITY_VALUES = ["clear", "partial", "unclear"] as const;
export const DEEP_FRIED_VALUES = ["yes", "no", "unclear"] as const;
export const INGREDIENT_SOURCES = ["stated", "typical"] as const;
export const CALORIE_BASES = ["stated", "estimate"] as const;
export const SPICE_LEVELS = [0, 1, 2, 3] as const;

/** Stage B batching (PD §4.B). Was 8, then 3; 1 since 2026-12-12 because even a 3-dish batch with adaptive
 *  thinking ran past the 26 s stage deadline (Netlify kills functions at 30 s). The eval harness uses this same value. */
export const ENRICH_BATCH_MAX_DISHES = 1;

/**
 * Abuse caps and string caps applied by the zod validators after decode (PD §4.A validation).
 * [Estimate] values; the API does not enforce lengths, so these run in code.
 */
export const LIMITS = Object.freeze({
  maxDishesPerMenu: 150,
  maxSections: 40,
  maxNameChars: 200,
  maxDescriptionChars: 1000,
  maxPriceTextChars: 40,
  maxStatusReasonChars: 300,
  maxNoticeChars: 500,
  maxNotices: 20,
  maxCuisineGuesses: 5,
  maxExplanationChars: 600,
  maxDietNotesChars: 300,
  maxIngredients: 30,
  maxIngredientChars: 80,
  maxMenuClaims: 10,
  maxMenuClaimChars: 200,
  maxCalories: 10000,
});
