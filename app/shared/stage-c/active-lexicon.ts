// The lexicon stage C uses by default: lexicon v1 (A3). To move to a new version, add another
// adapter like this one; every stage C entry point also accepts an explicit lexicon.
import * as V1 from "../lexicon/lexicon.v1.js";
import type { Lexicon } from "./lexicon-interface.js";

export const LEXICON_V1: Lexicon = Object.freeze({
  version: V1.LEXICON_VERSION,
  ingredientTerms: V1.INGREDIENT_TERMS,
  patterns: V1.HIGH_RISK_PATTERNS,
  notFryerPhrases: V1.NOT_FRYER_PHRASES,
  deepFriedTerms: V1.DEEP_FRIED_TERMS,
  sectionTerms: V1.SECTION_TERMS,
  nonFriedItemTerms: V1.NON_FRIED_ITEM_TERMS,
  sharedEquipmentTerms: V1.SHARED_EQUIPMENT_TERMS,
  vagueNameTerms: V1.VAGUE_NAME_TERMS,
  noticeCues: V1.NOTICE_CUES,
  freeFromCues: V1.FREE_FROM_CUES,
  modelTextFloorCap: V1.MODEL_TEXT_FLOOR_CAP,
  freeFromMentionFloor: V1.FREE_FROM_MENTION_FLOOR,
  noticeFloor: V1.NOTICE_FLOOR,
});

export const ACTIVE_LEXICON: Lexicon = LEXICON_V1;
