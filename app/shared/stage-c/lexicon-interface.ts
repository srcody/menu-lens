// The lexicon shape stage C consumes (A4). Content owner: allergen-safety-advisor (A3,
// app/shared/lexicon/lexicon.v1.ts, rationale docs/work/spec/lexicon-v1.md). The element types are
// v1's own exported types, so stage C reads v1 data without any lossy conversion. A future
// lexicon.v2 only needs to export the same constants.

import type {
  DeepFriedTerm,
  FloorLevel,
  FreeFromCues,
  HighRiskPattern,
  IngredientTerm,
  LexLang,
  MatchMode,
  NoticeCue,
  SectionTerm,
  VagueNameTerm,
} from "../lexicon/lexicon.v1.js";
import type { AllergenKey } from "../constants.js";

export type { DeepFriedTerm, FloorLevel, HighRiskPattern, IngredientTerm, NoticeCue, SectionTerm, VagueNameTerm };

export interface Lexicon {
  readonly version: string;
  readonly ingredientTerms: Readonly<Record<AllergenKey, readonly IngredientTerm[]>>;
  readonly patterns: readonly HighRiskPattern[];
  readonly notFryerPhrases: readonly { term: string; lang: LexLang; match?: MatchMode }[];
  readonly deepFriedTerms: readonly DeepFriedTerm[];
  readonly sectionTerms: readonly SectionTerm[];
  /** v1.1 DRAFT: dish-name words that exempt a dish from the snacks_often_fried section floor only. Optional. */
  readonly nonFriedItemTerms?: readonly { term: string; lang: LexLang; match?: MatchMode }[];
  /** v1.1 DRAFT: words that put a dish in a shared wok / blender / scoop class for rule C-5W. Optional. */
  readonly sharedEquipmentTerms?: readonly { term: string; lang: LexLang; cls: "wok" | "blender" | "scoop"; match?: MatchMode }[];
  readonly vagueNameTerms: readonly VagueNameTerm[];
  readonly noticeCues: readonly NoticeCue[];
  readonly freeFromCues: FreeFromCues;
  /** Model-text-only ingredient hits are capped here (lexicon-v1.md §2.4: `likely`, confirmed by Helen). */
  readonly modelTextFloorCap: FloorLevel;
  /** Floor for a term inside a free-from phrase ("nut-free", "sin gluten"). */
  readonly freeFromMentionFloor: FloorLevel;
  /** C-7 floor. */
  readonly noticeFloor: FloorLevel;
}
