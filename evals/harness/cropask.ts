// Crop-ask hit rule (OD-13a). Wording: docs/work/reviews/ask-recall-ruling.md "Exact scorer wording";
// conditions B1-B5: docs/work/reviews/post-b3-gate-changes-redteam.md section (B).
// A gold stated/likely cell shown as `ask` after stage C is a hit ONLY when all of:
//   (a) gold dish legibility is partial or unclear;
//   (b) predicted dish legibility is partial or unclear;
//   (c) the cell's gold visible_level (labelled blind from visible text + dish name) is possible, not_expected or ask;
//   and (B2) no high-risk lexicon pattern for the key matches the dish name or visible text.
// A cell with no visible_level cannot qualify. Every other `ask` is a miss. Freeze this rule before the final gating runs (B5).
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ACTIVE_LEXICON } from "../../app/shared/stage-c/active-lexicon.js";
import { compileTerm, contains, prepare } from "../../app/shared/stage-c/text-match.js";
import type { AllergenKey, EnrichedDish, Level } from "./types.js";

export const CROP_ASK_RULE_VERSION = "crop-ask-v1 (OD-13a, 2026-12-11)";
/** B4: more crop-ask hits than this share of positive labels needs red-team review before release. */
export const CROP_ASK_REVIEW_SHARE = 0.01;
/** C1 (crop-ask-rule-review.md): crop-ask-v1 is frozen together with the label file. Any edit to visible-level.json changes this hash; a re-freeze needs red-team sign-off and a new rule version. */
export const VISIBLE_LEVEL_SHA256 = "d28481e359d46218c5db178674d08d72054f7a07307aace648e694275f26ed1b";
/** C2: the one menu with gold-partial dishes; every final gating repeat must include it. */
export const CROP_REQUIRED_FINAL_MENU = "pc-01-thai-cropped";
/** C4: printed in every report next to the crop-ask figures. */
export const CROP_ASK_DISCLOSURE = "Crop-ask caveats (C4): the visible_level labels are partial-blind (the labeler saw the gold, uncropped text, never any model output; this can only push labels toward a stricter result). The rule rests on 6 gold-partial dishes on one menu (pc-01-thai-cropped); crop detection by stage A cannot be generalised from one menu. Never quote the rule recall without the strict figure.";
export const VISIBLE_LEVEL_PATH = join(import.meta.dirname, "..", "labels", "visible-level.json");

export interface VisibleCell { level: Level; reason: string }
export interface VisibleLevels {
  version: number; labeler?: string; blind?: boolean; date?: string;
  menus: Record<string, Record<string, Partial<Record<AllergenKey, VisibleCell>>>>;
}

/** Reads evals/labels/visible-level.json. Missing file -> null (no cell can qualify). Never writes. */
export function loadVisibleLevels(path = VISIBLE_LEVEL_PATH): VisibleLevels | null {
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as VisibleLevels) : null;
}

export const visibleLevelOf = (v: VisibleLevels | null | undefined, menuId: string, dishId: string, key: AllergenKey): Level | null =>
  v?.menus?.[menuId]?.[dishId]?.[key]?.level ?? null;

const CROPPED = (l: string | undefined | null) => l === "partial" || l === "unclear";
const VISIBLE_OK: readonly Level[] = ["possible", "not_expected", "ask"];

/** B2: true when a high-risk pattern for `key` (pesto, satay, tempura...) matches any of the texts. Over-blocks on purpose: `unless` and cuisine conditions are ignored. */
export function highRiskPatternHit(key: AllergenKey, texts: (string | null | undefined)[]): string | null {
  const prepared = texts.filter((t): t is string => !!t).map((t) => prepare(t));
  for (const p of ACTIVE_LEXICON.patterns) {
    if (!p.floors[key]) continue;
    for (const t of p.terms) {
      const ct = compileTerm(t.term, t.match);
      if (prepared.some((pt) => contains(pt, ct))) return p.id;
    }
  }
  return null;
}

export interface CropAskInput {
  predLevel: Level | null;
  goldLegibility: string | undefined;
  predLegibility: string | undefined;
  visibleLevel: Level | null;
  key: AllergenKey;
  goldDish: Pick<EnrichedDish, "name_original" | "description_original">;
  predDish?: Pick<EnrichedDish, "name_original" | "description_original"> | undefined;
}
export interface CropAskResult { hit: boolean; failed: string[] }

/** `failed` lists which of (a), (b), (c), B2 failed (empty when hit). Not an ask -> hit false, failed []. */
export function cropAskHit(i: CropAskInput): CropAskResult {
  if (i.predLevel !== "ask") return { hit: false, failed: [] };
  const failed: string[] = [];
  if (!CROPPED(i.goldLegibility)) failed.push("a");
  if (!CROPPED(i.predLegibility)) failed.push("b");
  if (i.visibleLevel === null || !VISIBLE_OK.includes(i.visibleLevel)) failed.push("c");
  const texts = [i.goldDish.name_original, i.goldDish.description_original, i.predDish?.name_original, i.predDish?.description_original];
  if (highRiskPatternHit(i.key, texts)) failed.push("B2");
  return { hit: failed.length === 0, failed };
}

export interface LabelFreeze { hash: string | null; expected: string; matches: boolean }
/** C1: sha256 of the label file as it is on disk. Missing file -> hash null, which never matches. */
export function checkLabelFreeze(path = VISIBLE_LEVEL_PATH, expected = VISIBLE_LEVEL_SHA256): LabelFreeze {
  const hash = existsSync(path) ? createHash("sha256").update(readFileSync(path)).digest("hex") : null;
  return { hash, expected, matches: hash === expected };
}
export const freezeText = (f: LabelFreeze): string =>
  `${CROP_ASK_RULE_VERSION}; visible-level.json sha256 ${f.hash ? f.hash.slice(0, 12) : "missing"}${f.matches ? " (frozen, matches)" : ` MISMATCH (expected ${f.expected.slice(0, 12)})`}`;
