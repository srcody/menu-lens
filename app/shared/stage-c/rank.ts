// C-9 grouping and picks (PD §4.C; ARR ALG-3..ALG-6; S.9 #1) with the U-1 unvalidated-key overlay
// (OD-4). Runs ONLY on a FrozenMenu. Deterministic: same inputs, same output.
// - CONTAINS: any profile allergen stated/likely. Excluded from picks.
// - EXCLUDED: any required diet `no`; or (eligible otherwise) price > budget_max.
// - ASK_FIRST: any profile allergen possible/ask/missing; a profile key not in VALIDATED_KEYS at
//   not_expected (U-1); any required diet `unclear`; `analysis_failed`. Never scored, never a pick.
// - ELIGIBLE: every profile allergen not_expected AND validated, every required diet `yes`.
// Group = worst outcome: contains > excluded > ask_first > eligible. No "-4 penalty" exists: flagged
// dishes are not in the scored pool (S.9 #1; Helen's confirmation on the C-5F diet memo).

import { isValidatedKey, type AllergenKey, type DietKey, type Level } from "../constants.js";
import type { EnrichedDish, Profile } from "../schema.js";
import { CHECK_FAILED, EMPTY_STATE } from "./strings.js";
import type { FrozenDish, FrozenMenu } from "./session.js";
import { contains, compileTerm, prepare } from "./text-match.js";

export type Group = "contains" | "excluded" | "ask_first" | "eligible";

export type GroupReason =
  | { readonly code: "allergen_contains"; readonly allergen: AllergenKey; readonly level: "stated" | "likely" }
  | { readonly code: "allergen_ask"; readonly allergen: AllergenKey; readonly level: "possible" | "ask" | "missing" }
  | { readonly code: "allergen_unvalidated"; readonly allergen: AllergenKey }
  | { readonly code: "analysis_failed"; readonly text: typeof CHECK_FAILED }
  | { readonly code: "diet_no"; readonly diet: DietKey }
  | { readonly code: "diet_unclear"; readonly diet: DietKey }
  | { readonly code: "over_budget" };

export interface RankedDish {
  readonly id: string;
  readonly group: Group;
  readonly reasons: readonly GroupReason[];
  readonly price_unknown: boolean;
  /** Score for ELIGIBLE dishes only; null otherwise. */
  readonly score: number | null;
  readonly matched_likes: readonly string[];
}

export interface RankResult {
  readonly by_id: Readonly<Record<string, RankedDish>>;
  /** Dish IDs per group, in menu order. */
  readonly groups: Readonly<Record<Group, readonly string[]>>;
  /** Top 3 ELIGIBLE dish IDs, best first. */
  readonly top_picks: readonly string[];
  readonly pick_state: "full" | "short" | "empty";
  /** ARR §4.1 empty-state text when there is no pick. */
  readonly empty_text: string | null;
}

const GROUP_RANK: Record<Group, number> = { eligible: 0, ask_first: 1, excluded: 2, contains: 3 };
const worse = (a: Group, b: Group): Group => (GROUP_RANK[a] >= GROUP_RANK[b] ? a : b);

function levelOf(d: EnrichedDish, k: AllergenKey): Level | undefined {
  return d.allergens.find((f) => f.allergen === k)?.level;
}

/**
 * U-1 view of one key for a profile: a frozen `not_expected` on a profile allergen that is not in
 * VALIDATED_KEYS is treated as `ask`. Not a level floor (diets are unaffected). Used by C-9, badges
 * and stage D input. A missing key is `ask`.
 */
export function effectiveLevel(d: EnrichedDish, k: AllergenKey, profile: Pick<Profile, "allergens">): Level {
  const l = levelOf(d, k);
  if (l === undefined) return "ask";
  if (l === "not_expected" && profile.allergens.includes(k) && !isValidatedKey(k)) return "ask";
  return l;
}

/** Badge kind for UI (ARR §2.2; U-1 uses the `ask` badge plus the "Not fully tested yet" tag). */
export type BadgeKind = "stated" | "likely" | "possible" | "ask" | "unvalidated" | "not_expected";

export function badgeFor(d: EnrichedDish, k: AllergenKey, profile: Pick<Profile, "allergens">): BadgeKind {
  const l = levelOf(d, k);
  if (l === undefined) return "ask";
  if (l === "not_expected" && profile.allergens.includes(k) && !isValidatedKey(k)) return "unvalidated";
  return l;
}

/** Levels for the stage D (chat) input: frozen levels with the U-1 overlay on profile keys. */
export function chatLevels(d: EnrichedDish, profile: Pick<Profile, "allergens">): Record<AllergenKey, Level> {
  return Object.fromEntries(d.allergens.map((f) => [f.allergen, effectiveLevel(d, f.allergen, profile)])) as Record<AllergenKey, Level>;
}

function classify(fd: FrozenDish, profile: Profile): { group: Group; reasons: GroupReason[] } {
  const d = fd.dish;
  let group: Group = "eligible";
  const reasons: GroupReason[] = [];
  if (d.analysis_failed) {
    group = worse(group, "ask_first");
    reasons.push({ code: "analysis_failed", text: CHECK_FAILED });
  }
  for (const a of profile.allergens) {
    const raw = levelOf(d, a);
    if (raw === "stated" || raw === "likely") {
      group = worse(group, "contains");
      reasons.push({ code: "allergen_contains", allergen: a, level: raw });
    } else if (raw === undefined || raw === "possible" || raw === "ask") {
      group = worse(group, "ask_first");
      reasons.push({ code: "allergen_ask", allergen: a, level: raw ?? "missing" });
    } else if (!isValidatedKey(a)) {
      group = worse(group, "ask_first");
      reasons.push({ code: "allergen_unvalidated", allergen: a });
    }
  }
  for (const diet of profile.diets) {
    const fit = d.diets[diet];
    if (fit === "no") {
      group = worse(group, "excluded");
      reasons.push({ code: "diet_no", diet });
    } else if (fit !== "yes") {
      group = worse(group, "ask_first");
      reasons.push({ code: "diet_unclear", diet });
    }
  }
  if (group === "eligible" && profile.budget_max !== null && d.price !== null && d.price > profile.budget_max) {
    group = "excluded";
    reasons.push({ code: "over_budget" });
  }
  return { group, reasons };
}

function matchedTerms(d: EnrichedDish, terms: readonly string[]): string[] {
  const fields = [d.name_original, d.name_translated, d.explanation, ...d.likely_ingredients.map((i) => i.name)].map(prepare);
  return terms.filter((t) => {
    const c = compileTerm(t);
    return c.norm.length > 0 && fields.some((f) => contains(f, c));
  });
}

/** C-9. Throws unless given a frozen stage C result (rank runs on frozen levels only). */
export function rank(menu: FrozenMenu, profile: Profile): RankResult {
  if (menu.frozen !== true || !Object.isFrozen(menu)) throw new Error("rank() needs a frozen stage C result");
  const ranked: RankedDish[] = menu.dishes.map((fd) => {
    const { group, reasons } = classify(fd, profile);
    const likes = matchedTerms(fd.dish, profile.likes);
    const dislikes = matchedTerms(fd.dish, profile.dislikes);
    const score = group === "eligible" ? 3 * likes.length - 3 * dislikes.length + (fd.dish.legibility === "clear" ? 1 : 0) : null;
    return { id: fd.dish.id, group, reasons, price_unknown: fd.dish.price === null, score, matched_likes: likes };
  });
  const order = new Map(menu.dishes.map((fd) => [fd.dish.id, fd.menu_order]));
  const price = new Map(menu.dishes.map((fd) => [fd.dish.id, fd.dish.price]));
  const groups: Record<Group, string[]> = { contains: [], excluded: [], ask_first: [], eligible: [] };
  for (const r of ranked) groups[r.group].push(r.id);
  const top = ranked
    .filter((r) => r.group === "eligible")
    .sort((a, b) => {
      const s = (b.score ?? 0) - (a.score ?? 0);
      if (s !== 0) return s;
      const pa = price.get(a.id) ?? null;
      const pb = price.get(b.id) ?? null;
      if (pa !== pb) {
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb;
      }
      return (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0);
    })
    .slice(0, 3)
    .map((r) => r.id);
  return {
    by_id: Object.fromEntries(ranked.map((r) => [r.id, r])),
    groups,
    top_picks: top,
    pick_state: top.length === 0 ? "empty" : top.length < 3 ? "short" : "full",
    empty_text: top.length === 0 ? EMPTY_STATE : null,
  };
}

export type { FrozenDish, FrozenMenu };
export type { DietKey };
