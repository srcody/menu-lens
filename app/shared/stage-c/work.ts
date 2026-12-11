// Internal working state for stage C and the one "raise only" primitive every rule uses.
// Severity (PD S.2): stated > likely > ask = possible > not_expected. Equal severity never replaces
// an existing level or its evidence (PD §4.B 6b).

import { ALLERGEN_KEYS, EVIDENCE_MAX_CHARS, LEVEL_SEVERITY, type AllergenKey, type Level } from "../constants.js";
import type { Calories, Diets, Dish, Ingredient } from "../schema.js";
import { clip } from "./text-match.js";

export type DeepFried = "yes" | "no" | "unclear";
export const DEEP_FRIED_RANK: Readonly<Record<DeepFried, number>> = Object.freeze({ no: 0, unclear: 1, yes: 2 });

export function higherDeepFried(a: DeepFried, b: DeepFried): DeepFried {
  return DEEP_FRIED_RANK[a] >= DEEP_FRIED_RANK[b] ? a : b;
}

export type FailReason =
  | "batch_failed" // meta.status !== "ok" (refusal, timeout, truncation, schema_invalid, upstream_error)
  | "model_mismatch" // meta.model not in EVALUATED_MODELS (F-3, F-7)
  | "body_invalid" // response body not decodable as { dishes: [...] }
  | "dish_missing" // ID absent from the batch response
  | "dish_duplicate" // ID present more than once
  | "dish_invalid" // non-allergen fields fail schema
  | "never_arrived"; // no batch delivered this dish before the freeze (stalled stream, cache reload)

export interface WorkFlag {
  level: Level;
  evidence: string | null;
}

export interface WorkDish {
  readonly id: string;
  readonly order: number;
  readonly section_id: string;
  readonly section_name: string;
  base: Dish; // mutable only for the C-2T legibility raise
  flags: Record<AllergenKey, WorkFlag>;
  diets: Diets;
  name_translated: string;
  explanation: string;
  likely_ingredients: Ingredient[];
  diet_notes: string | null;
  calories: Calories | null;
  spice_level: 0 | 1 | 2 | 3 | null;
  menu_claims: string[];
  b_deep_fried: DeepFried | null;
  lexicon_deep_fried: DeepFried;
  deep_fried: DeepFried;
  analysis_failed: boolean;
  fail_reason: FailReason | null;
  c5f_received: boolean;
  hits: string[];
}

export function evidenceOf(e: string): string {
  return clip(e, EVIDENCE_MAX_CHARS);
}

/**
 * Raise `key` to at least `level`. Only a strictly higher severity replaces level and evidence.
 * Returns true when something changed.
 */
export function raise(d: WorkDish, key: AllergenKey, level: Level, evidence: string | null, rule: string): boolean {
  const cur = d.flags[key];
  if (LEVEL_SEVERITY[level] <= LEVEL_SEVERITY[cur.level]) return false;
  d.flags[key] = { level, evidence: evidence === null ? null : evidenceOf(evidence) };
  d.hits.push(`${rule}:${key}`);
  return true;
}

export function allFlags(level: Level, evidence: string | null): Record<AllergenKey, WorkFlag> {
  return Object.fromEntries(ALLERGEN_KEYS.map((k) => [k, { level, evidence }])) as Record<AllergenKey, WorkFlag>;
}

export function allDiets(fit: "unclear"): Diets {
  return {
    vegetarian: fit, vegan: fit, pescatarian: fit, gluten_free: fit, dairy_free: fit, halal: fit, kosher_style: fit,
  };
}
