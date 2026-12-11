// C-2T truncation backstop: deterministic signals that a transcribed description was cut off
// (crop, page edge). Only the exact signals below are used. Mid-word cuts ("broc") and
// "runs into the image edge" are NOT detectable from text alone; stage A's `partial` covers them.
// This can only ever raise legibility (see per-dish.ts); it never lowers it.

/** Whole-word trailing connectors (lowercase, accents stripped). "wit" is the common cut of "with". */
export const TRUNCATION_CONNECTORS: ReadonlySet<string> = new Set([
  "with", "wit", "and", "or", "of", "served",
  "con", "y", "com", "e", "de",
]);

/** True when the description looks cut off: trailing comma, or last whole word is a dangling connector. */
export function looksTruncated(description: string | null | undefined): boolean {
  if (description === null || description === undefined) return false;
  const t = description.trim();
  if (t === "") return false;
  if (/[,;]$/.test(t)) return true;
  // Last whole word, only when the text ends in a letter (any final punctuation = a finished phrase).
  const m = /(?:^|[^\p{L}\p{M}])([\p{L}\p{M}]+)$/u.exec(t);
  if (m === null) return false;
  const last = (m[1] as string).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return TRUNCATION_CONNECTORS.has(last);
}
