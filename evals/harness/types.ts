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
  hitStrict: boolean; // ask counts as a miss (gating)
  disputed: boolean;
  authored: boolean;
  highRisk: boolean;
}

export const goldDishes = (m: GoldMenu): EnrichedDish[] => m.sections.flatMap((s) => s.dishes);
