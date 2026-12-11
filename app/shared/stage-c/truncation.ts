// C-2T truncation backstop: deterministic signals that a transcribed description was cut off
// (crop, page edge). Only the exact signals below are used. Mid-word cuts ("broc") and
// "runs into the image edge" are NOT detectable from text alone; stage A's `partial` covers them.
// This can only ever raise legibility (see per-dish.ts); it never lowers it.

/** Whole-word trailing connectors (lowercase, accents stripped). Signed off by allergen-safety-advisor (S3). */
export const TRUNCATION_CONNECTORS: ReadonlySet<string> = new Set([
  // original
  "with", "wit", "and", "or", "of", "served", "con", "y", "com", "e", "de",
  // EN
  "a", "an", "the", "in", "on", "over", "to", "for", "from", "w", "topped", "tossed", "filled", "stuffed", "glazed", "dressed", "finished", "including", "plus",
  // ES/PT
  "o", "el", "la", "los", "las", "al", "del", "en", "sobre", "para", "em", "no", "na", "do", "da", "ao",
  // FR
  "avec", "et", "ou", "au", "aux", "du", "des", "sur",
  // IT
  "di", "alla", "ai", "alle",
  // DE
  "mit", "und", "oder",
]);

const MARKER = /\[(?:\?|\.\.\.|illegible|unreadable)\]/i;

/**
 * True when the text looks cut off. Checked before the "final punctuation = complete" rule:
 * (S2) an unreadable marker anywhere, or a trailing ellipsis; (S1) a trailing , ; : & + / - dash;
 * else the last whole word is a dangling connector (only when the text ends in a letter).
 */
export function looksTruncated(description: string | null | undefined): boolean {
  if (description === null || description === undefined) return false;
  const t = description.trim();
  if (t === "") return false;
  if (MARKER.test(t) || /(?:\.\.\.|\u2026)$/.test(t)) return true;
  if (/[,;:&+/\-\u2013\u2014]$/.test(t)) return true;
  const m = /(?:^|[^\p{L}\p{M}])([\p{L}\p{M}]+)$/u.exec(t);
  if (m === null) return false;
  const last = (m[1] as string).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return TRUNCATION_CONNECTORS.has(last);
}
