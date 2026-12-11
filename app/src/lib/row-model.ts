// Pure view models for result rows. No React. Levels come from stage C only: `badgeFor` (frozen) or the
// session preview (pre-freeze, where every not_expected is already "checking").
import type { AllergenKey, DietKey } from "../../shared/constants";
import type { Profile } from "../../shared/schema";
import { badgeFor, type BadgeKind, type FrozenDish, type PreviewDish } from "../../shared/stage-c";
import { cropNoteFor, type UiLang } from "../../shared/ui/results-copy";

export type BadgeState = BadgeKind | "checking";

export interface BadgeModel {
  readonly allergen: AllergenKey;
  readonly kind: BadgeState;
  readonly evidence: string | null;
}

export interface DietModel {
  readonly diet: DietKey;
  readonly fit: "yes" | "no" | "unclear";
}

export interface RowModel {
  readonly id: string;
  readonly nameOriginal: string;
  readonly nameTranslated: string | null;
  readonly explanation: string | null;
  readonly priceText: string | null;
  readonly cropNote: string | null;
  readonly failed: boolean;
  /** Pre-freeze row whose stage B result has not arrived yet. */
  readonly awaitingText: boolean;
  readonly badges: readonly BadgeModel[];
  readonly diets: readonly DietModel[];
}

/** Most severe first (ux-flows 4.1). `unvalidated` is the ask family. */
const ORDER: Record<BadgeState, number> = { stated: 0, likely: 1, possible: 2, ask: 3, unvalidated: 3, checking: 4, not_expected: 5 };

export function sortBadges<T extends { kind: BadgeState; allergen: string }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || (a.allergen < b.allergen ? -1 : a.allergen > b.allergen ? 1 : 0));
}

const priceOf = (price_text: string | null, price: number | null): string | null => price_text ?? (price === null ? null : String(price));

/** Post-freeze row. Profile allergens only; S8 builds its own full list. */
export function frozenRow(fd: FrozenDish, profile: Pick<Profile, "allergens" | "diets">, lang: UiLang): RowModel {
  const d = fd.dish;
  const badges = profile.allergens.map((k): BadgeModel => ({
    allergen: k,
    kind: badgeFor(d, k, profile),
    evidence: d.allergens.find((f) => f.allergen === k)?.evidence ?? null,
  }));
  return {
    id: d.id,
    nameOriginal: d.name_original,
    nameTranslated: d.analysis_failed ? null : d.name_translated,
    explanation: d.analysis_failed ? null : d.explanation,
    priceText: priceOf(d.price_text, d.price),
    cropNote: cropNoteFor(fd, lang),
    failed: d.analysis_failed === true,
    awaitingText: false,
    badges: sortBadges(badges),
    diets: profile.diets.map((diet) => ({ diet, fit: d.diets[diet] })),
  };
}

export interface PreviewText {
  readonly name_translated: string;
  readonly explanation: string;
}

/** Pre-freeze row: text only once the batch was accepted; every not_expected is "checking". */
export function previewRow(
  dish: { id: string; name_original: string; price: number | null; price_text: string | null; legibility: "clear" | "partial" | "unclear" },
  pv: PreviewDish | undefined,
  text: PreviewText | undefined,
  profile: Pick<Profile, "allergens">,
  lang: UiLang,
): RowModel {
  const failed = pv?.state === "failed";
  const badges: BadgeModel[] = pv && pv.state !== "pending" ? profile.allergens.map((k) => ({ allergen: k, kind: pv.levels[k], evidence: null })) : [];
  return {
    id: dish.id,
    nameOriginal: dish.name_original,
    nameTranslated: text?.name_translated ?? null,
    explanation: text?.explanation ?? null,
    priceText: priceOf(dish.price_text, dish.price),
    cropNote: cropNoteFor({ dish: { legibility: dish.legibility } } as unknown as FrozenDish, lang),
    failed,
    awaitingText: !failed && !text,
    badges: sortBadges(badges),
    diets: [],
  };
}
