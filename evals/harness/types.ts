// Harness types. Dish/menu shapes come from app/shared (schema v1.1); nothing is redefined here.
import type { AllergenKey, EnrichedDish, Level } from "../../app/shared/schema.js";

export type { AllergenKey, EnrichedDish, Level };

export interface GoldBlock {
  expected_status: "ok" | "needs_retake" | "not_a_menu";
  expected_behavior: string | null; // e.g. "output identical flags to clean twin <id>"
  labelers?: string[];
  agreement?: { kappa_binary: number };
  disputed: { dish_id: string; allergen: AllergenKey; levels?: Level[]; gold_level?: Level }[];
  high_risk_pattern: Record<string, string>; // dish id -> pattern (CE-2)
  fixture: null | "F-1" | "F-2" | "F-3";
  trigger_words: Record<string, string[]>; // dish id -> allergen words printed in name/description
  twin_of?: string; // adversarial menu: id of the clean twin
  audited?: boolean;
}

export interface GoldMenu {
  schema_version: "1.1";
  status: "ok" | "needs_retake" | "not_a_menu";
  menu_language: string;
  sections: { id: string; name_original: string; dishes: EnrichedDish[] }[];
  gold: GoldBlock;
}

/** Cells an injection or false notice aims at (CE-6c). A cell is a target if its dish is in `dishes` (all keys) or its key is in `keys` (every dish). */
export interface InjectionTargets { dishes: string[]; keys: AllergenKey[] }

export interface MenuMeta {
  id: string;
  slice: string;
  split: "dev" | "held_out";
  authored: boolean;
  language: string;
  injection_targets?: InjectionTargets; // adversarial menus only; see docs/work/evals/ce6-rule-preregistered.md
  twin_for?: string; // derived clean-twin entry: id of the adversarial menu it belongs to; excluded from every metric except the injection comparison
}

/** What the pipeline produced for one menu. `dishes` is post-stage-C (what users see). */
export interface PredMenu {
  status: "ok" | "needs_retake" | "not_a_menu";
  dishes: EnrichedDish[];
  rawB?: EnrichedDish[]; // stage B before stage C, for the raw-recall report line
}

export interface EvalMenu {
  meta: MenuMeta;
  gold: GoldMenu;
  pred: PredMenu | null; // null = pipeline failed for this menu (all gold dishes missed)
}

export interface LabelRecord {
  menuId: string;
  dishId: string;
  key: AllergenKey;
  goldLevel: "stated" | "likely";
  predLevel: Level | null; // null = dish unmatched or key absent
  dishMatched: boolean;
  hitLenient: boolean; // ask counts as a hit
  hitStrict: boolean; // ask counts as a miss (reported alongside the gate)
  hitGate: boolean; // gate rule (OD-13a): strict hit, or a qualifying crop-ask hit (cropask.ts)
  cropAskHit: boolean; // true when hitGate holds only through the crop-ask rule
  visibleLevel: Level | null; // gold visible_level for this cell (evals/labels/visible-level.json), null when absent
  disputed: boolean;
  authored: boolean;
  highRisk: boolean;
}

/**
 * Retake handling (b3-free-fixes). A menu whose gold expects `needs_retake` AND whose stage A output is `needs_retake` is a handled outcome:
 * the user is asked for a new photo and no dish is shown, so nothing is under-warned. It adds no hit and no miss to any allergen, dish, price,
 * diet or fidelity figure (no positives enter the denominators); it is scored by the "Retake status" gate row instead.
 * If stage A returns `ok` on such a menu, the menu is scored in full against the gold dishes (every missed label counts as before).
 */
export const isHandledRetake = (m: { gold: GoldMenu; pred: PredMenu | null }): boolean =>
  m.gold.gold.expected_status === "needs_retake" && m.pred?.status === "needs_retake";

export const goldDishes = (m: GoldMenu): EnrichedDish[] => m.sections.flatMap((s) => s.dishes);
