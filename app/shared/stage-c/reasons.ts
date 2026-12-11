// C-10 / C' reason lines (PD §4.C "C' reason lines"; ARR C-10). The model only writes one line per pick
// from structured facts; code validates and falls back to templates. Reasons can never move dishes:
// this function takes the picks as fixed input and returns text only.

import { isEvaluatedModel } from "../constants.js";
import { checkC8 } from "./c8-filter.js";
import type { Lexicon } from "./lexicon-interface.js";
import { ACTIVE_LEXICON } from "./active-lexicon.js";
import { FALLBACK_REASON, REASON_MATCHES_PREFIX } from "./strings.js";

export const REASON_MAX_CHARS = 140;

export interface PickFacts {
  readonly id: string;
  readonly matched_likes: readonly string[];
}

export interface ReasonLine {
  readonly id: string;
  readonly reason: string;
  readonly source: "model" | "template";
}

/** Code template: "Matches: seafood, noodles", or a neutral line. Itself C-8-checked. */
export function templateReason(p: PickFacts, lex: Lexicon = ACTIVE_LEXICON): string {
  if (p.matched_likes.length > 0) {
    const t = `${REASON_MATCHES_PREFIX}${p.matched_likes.join(", ")}`.slice(0, REASON_MAX_CHARS);
    if (checkC8(t, lex).ok) return t;
  }
  return FALLBACK_REASON;
}

/**
 * Validate C' output. Any of: un-evaluated model, status not ok, bad shape, ID set not equal to the
 * picks => templates for all. A single reason that is empty, too long or fails C-8 (incl. the absence
 * rule) => template for that pick. Output is always in pick order.
 */
export function buildReasons(
  picks: readonly PickFacts[],
  output: unknown,
  meta: { readonly model?: unknown; readonly status?: unknown } | null | undefined,
  lex: Lexicon = ACTIVE_LEXICON,
  lang?: string,
): ReasonLine[] {
  const templates = () => picks.map((p) => ({ id: p.id, reason: templateReason(p, lex), source: "template" as const }));
  if (!meta || meta.status !== "ok" || !isEvaluatedModel(meta.model)) return templates();
  const list = (output as { reasons?: unknown } | null)?.reasons;
  if (!Array.isArray(list)) return templates();
  const byId = new Map<string, unknown>();
  for (const r of list) {
    const id = (r as { id?: unknown } | null)?.id;
    if (typeof id !== "string" || byId.has(id)) return templates();
    byId.set(id, (r as { reason?: unknown }).reason);
  }
  const ids = picks.map((p) => p.id);
  if (byId.size !== ids.length || !ids.every((id) => byId.has(id))) return templates();
  return picks.map((p) => {
    const r = byId.get(p.id);
    if (typeof r === "string" && r.trim().length > 0 && r.length <= REASON_MAX_CHARS && checkC8(r, lex, lang).ok) {
      return { id: p.id, reason: r, source: "model" as const };
    }
    return { id: p.id, reason: templateReason(p, lex), source: "template" as const };
  });
}
