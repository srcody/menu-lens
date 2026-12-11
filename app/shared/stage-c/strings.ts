// Fixed English strings used by stage C code. Exact text from ARR §4.1, the ARR "Sprint 2 start
// sign-off" items 1-3, PD §4.B 6c and the C-5F diet memo. es/pt come from
// translation-localization-specialist under the same keys. Every string that can reach a level's
// evidence or a banner is checked against C-8 in app/tests/stage-c/c8-banned.test.ts.

/** ALG-18 per-dish row text (`check.failed`). */
export const CHECK_FAILED = "Menu Lens couldn't check allergens for these dishes. Ask your server.";

/** C-5F evidence (exact, 54 chars). */
export const C5F_EVIDENCE = "may share a fryer with a dish Menu Lens couldn't check";

/** C-5 evidence prefix: "may share a fryer with {dish}". */
export const C5_EVIDENCE_PREFIX = "may share a fryer with ";

/** C-5F-D diet note (memo 2026-12-10-diets-on-c5f.md, step 3). */
export const C5F_DIET_NOTE = "May share a fryer with a dish Menu Lens couldn't check; ask your server.";

/** Banner strings (PD §4.B 6c; ARR sign-off item 2). */
export const BANNER_FAILED_ONE = "Menu Lens couldn't check allergens for 1 dish. Ask your server about it.";
export const BANNER_FAILED_MANY = "Menu Lens couldn't check allergens for {n} dishes. Ask your server about them.";
export const BANNER_FRYER_ONE = "Fried dishes may share a fryer with it, so ask about those too.";
export const BANNER_FRYER_MANY = "Fried dishes may share a fryer with them, so ask about those too.";

/** ARR §4.1 empty state when no dish is eligible. */
export const EMPTY_STATE =
  "Menu Lens couldn't find a dish where none of your allergens are expected. Show your allergy card and ask what the kitchen can make for you.";

/** C-2 evidence (ARR §4.1 "Partly legible dish" wording, shortened to fit evidence). */
export const C2_EVIDENCE = "Part of this dish was hard to read.";

/** C-1 evidence when a key is missing or malformed. */
export const C1_MISSING_EVIDENCE = "Allergen data missing for this dish.";

/** C-6 bakery evidence. */
export const C6_BAKERY_EVIDENCE = "bakery items may contain nuts";

/** C-8 neutral fallbacks per field. */
export const FALLBACK_EVIDENCE = "See menu; ask your server";
export const FALLBACK_EXPLANATION = "Menu Lens can't describe this dish. Ask your server.";
export const FALLBACK_DIET_NOTES = "Ask your server about diet details.";
export const FALLBACK_REASON = "Fits the preferences in your profile.";
export const FALLBACK_CHAT = "I can't answer that from the menu. Please ask your server.";

/** C-10 template reason prefix ("Matches: seafood"). */
export const REASON_MATCHES_PREFIX = "Matches: ";

/**
 * Every code string that can appear as evidence, a banner, a note or a fallback. C-8 (banned list and
 * absence filter) must pass on all of them. Fixed ARR UI strings that state the absence rule itself
 * (EMPTY_STATE "none of your allergens", badge "No {Allergen} expected", U-1 help "no sign of") are
 * reviewed wording, not model text, and are not run through the absence filter.
 */
export const CODE_STRINGS_CHECKED_BY_C8: readonly string[] = [
  CHECK_FAILED,
  C5F_EVIDENCE,
  C5F_DIET_NOTE,
  BANNER_FAILED_ONE,
  BANNER_FAILED_MANY.replace("{n}", "3"),
  BANNER_FRYER_ONE,
  BANNER_FRYER_MANY,
  C2_EVIDENCE,
  C1_MISSING_EVIDENCE,
  C6_BAKERY_EVIDENCE,
  FALLBACK_EVIDENCE,
  FALLBACK_EXPLANATION,
  FALLBACK_DIET_NOTES,
  FALLBACK_REASON,
  FALLBACK_CHAT,
];

/**
 * C-7F evidence (free-from-floor-and-diet-gold-ruling.md §2). Fixed template: the notice text is attacker-controlled and is
 * never quoted. `{claim}` is only ever one of C7F_CLAIM_LABELS, never menu text.
 */
export const C7F_CLAIM_LABELS = ["nut", "peanut", "gluten", "dairy", "egg", "soy", "sesame", "shellfish", "seafood", "fish", "allergen"] as const;
export type C7FClaim = (typeof C7F_CLAIM_LABELS)[number];
export const c7fEvidence = (claim: C7FClaim): string => `Menu claims ${claim}-free. Not verified. Confirm with your server.`;
const C7F_EVIDENCE_SET: ReadonlySet<string> = new Set(C7F_CLAIM_LABELS.map(c7fEvidence));
/**
 * True only for the exact fixed C-7F strings. They must skip the C-8 final pass (which bans "{allergen}-free" and "verified"),
 * and they are safe to skip because they are built from a closed list, never from menu or model text.
 */
export const isC7FEvidence = (s: string | null): boolean => s !== null && C7F_EVIDENCE_SET.has(s);
