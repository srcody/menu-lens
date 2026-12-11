// Stage C public API (A4). Pure code, no I/O, runs in the browser and in the eval harness.
// Spec: docs/work/spec/ai-pipeline-design.md §4.B (C-1..C-8, C-5F, freeze), §4.B.2, §4.C (C-9, U-1, C').
export { ACTIVE_LEXICON, LEXICON_V1 } from "./active-lexicon.js";
export type { Lexicon } from "./lexicon-interface.js";
export { StageCSession, StageCFrozenError } from "./session.js";
export type { FrozenDish, FrozenMenu, PreviewDish, PreviewLevel, StageCOptions } from "./session.js";
export type { BatchInput, BatchMeta } from "./per-dish.js";
export { computeBanner, type BannerState } from "./banner.js";
export { rank, effectiveLevel, badgeFor, chatLevels } from "./rank.js";
export type { Group, GroupReason, RankResult, RankedDish, BadgeKind } from "./rank.js";
export { buildReasons, templateReason, REASON_MAX_CHARS } from "./reasons.js";
export { checkC8, filterC8, BANNED_PHRASES, ABSENCE_MARKERS, C8_LIST_VERSION } from "./c8-filter.js";
export { DIET_CEILINGS } from "./whole-menu.js";
export { rawBCacheKey, fnv1a } from "./cache.js";
export * from "./strings.js";
