// Dish matching: normalized name (case, accents, punctuation), fuzzy ratio >= 0.85, one-to-one.
export const MATCH_THRESHOLD = 0.85;

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n]!;
}
export function ratio(a: string, b: string): number {
  const x = normalize(a), y = normalize(b);
  if (x === y) return 1;
  const len = Math.max(x.length, y.length);
  return len === 0 ? 1 : 1 - levenshtein(x, y) / len;
}

/** Rule C9: a bilingual dish name joins its language lines with " / ". Best ratio over the whole name and each line. */
export function nameRatio(a: string, b: string): number {
  const parts = (s: string) => [s, ...(s.includes(" / ") ? s.split(" / ").map((x) => x.trim()).filter(Boolean) : [])];
  let best = 0;
  for (const x of parts(a)) for (const y of parts(b)) best = Math.max(best, ratio(x, y));
  return best;
}

export interface NamedDish { id: string; name_original: string }
export interface MatchResult {
  /** gold id -> predicted id */
  pairs: Map<string, string>;
  unmatchedGold: string[];
  unmatchedPred: string[];
}

/** Greedy best-ratio-first one-to-one matching. */
export function matchDishes(gold: NamedDish[], pred: NamedDish[], threshold = MATCH_THRESHOLD): MatchResult {
  const cands: { g: string; p: string; r: number }[] = [];
  for (const g of gold) for (const p of pred) {
    const r = nameRatio(g.name_original, p.name_original);
    if (r >= threshold) cands.push({ g: g.id, p: p.id, r });
  }
  cands.sort((a, b) => b.r - a.r);
  const pairs = new Map<string, string>();
  const usedP = new Set<string>();
  for (const c of cands) {
    if (pairs.has(c.g) || usedP.has(c.p)) continue;
    pairs.set(c.g, c.p);
    usedP.add(c.p);
  }
  return {
    pairs,
    unmatchedGold: gold.filter((g) => !pairs.has(g.id)).map((g) => g.id),
    unmatchedPred: pred.filter((p) => !usedP.has(p.id)).map((p) => p.id),
  };
}
