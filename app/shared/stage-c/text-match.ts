// Text normalization and term matching for stage C, following docs/work/spec/lexicon-v1.md §2
// (MATCH_CONVENTIONS in lexicon.v1.ts):
// - lower case; NFKD with combining accents stripped (Latin, Arabic tashkeel); hyphens, slashes,
//   apostrophes and punctuation -> space; whitespace collapsed;
// - Arabic: tatweel removed, alef variants -> bare alef, ta marbuta -> ha, alef maqsura -> ya;
// - Japanese (kana, kanji): NFKC only, so dakuten are kept;
// - "word" mode: whole words, the last token may take a plural "s"/"es"; "substring" mode for JA/AR;
// - `unless` phrases suppress a hit only when the hit lies inside that phrase.

export type MatchMode = "word" | "substring";

const JA_CHAR_RE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}ー]/u;
const SUBSTRING_SCRIPT_RE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Arabic}\p{Script=Thai}]/u;

function normalizeChar(ch: string): string {
  if (JA_CHAR_RE.test(ch)) return ch; // already NFKC (applied to the whole string first)
  return ch.normalize("NFKD").replace(/\p{M}+/gu, "");
}

export function normalize(s: string): string {
  // Invisible characters inside a word must not split it (red team N2): zero-width space/joiners, word joiner, BOM, soft hyphen.
  const nfkc = s.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").normalize("NFKC");
  let out = "";
  for (const ch of nfkc) out += normalizeChar(ch);
  return out
    .toLowerCase()
    .replace(/ـ/g, "") // tatweel
    .replace(/[آأإٱ]/g, "ا") // alef variants -> bare alef
    .replace(/ة/g, "ه") // ta marbuta -> ha
    .replace(/ى/g, "ي") // alef maqsura -> ya
    .replace(/[^\p{L}\p{N}%]+/gu, " ")
    .trim();
}

export interface CompiledTerm {
  readonly raw: string;
  readonly norm: string;
  readonly mode: MatchMode;
  readonly unless: readonly CompiledTerm[];
}

export function compileTerm(raw: string, mode?: MatchMode, unless: readonly string[] = []): CompiledTerm {
  const norm = normalize(raw);
  const m: MatchMode = mode ?? (SUBSTRING_SCRIPT_RE.test(norm) ? "substring" : "word");
  return { raw, norm, mode: m, unless: unless.map((u) => compileTerm(u, m)) };
}

export interface PreparedText {
  readonly norm: string;
}

export function prepare(s: string | null | undefined): PreparedText {
  return { norm: normalize(s ?? "") };
}

/** Character spans [start, end) in `text.norm`, before `unless` suppression. */
function rawSpans(text: PreparedText, term: CompiledTerm): [number, number][] {
  const out: [number, number][] = [];
  const t = term.norm;
  if (t.length === 0 || text.norm.length === 0) return out;
  if (term.mode === "substring") {
    let i = text.norm.indexOf(t);
    while (i >= 0) {
      out.push([i, i + t.length]);
      i = text.norm.indexOf(t, i + 1);
    }
    return out;
  }
  const padded = ` ${text.norm} `;
  let i = padded.indexOf(` ${t}`);
  while (i >= 0) {
    const after = i + 1 + t.length;
    for (const suffix of ["", "s", "es"]) {
      if (padded.startsWith(`${suffix} `, after)) {
        out.push([i, i + t.length + suffix.length]); // padded index i+1 == norm index i
        break;
      }
    }
    i = padded.indexOf(` ${t}`, i + 1);
  }
  return out;
}

/** Spans of `term` in `text`, minus hits inside one of the term's `unless` phrases or `extraUnless`. */
export function findSpans(text: PreparedText, term: CompiledTerm, extraUnless: readonly CompiledTerm[] = []): [number, number][] {
  const hits = rawSpans(text, term);
  const guards = [...term.unless, ...extraUnless];
  if (hits.length === 0 || guards.length === 0) return hits;
  const guardSpans = guards.flatMap((g) => rawSpans(text, g));
  return hits.filter(([s, e]) => !guardSpans.some(([gs, ge]) => gs <= s && e <= ge));
}

export function contains(text: PreparedText, term: CompiledTerm, extraUnless: readonly CompiledTerm[] = []): boolean {
  return findSpans(text, term, extraUnless).length > 0;
}

/** Token index of a character offset (number of spaces before it). */
export function tokenIndex(text: PreparedText, charOffset: number): number {
  let n = 0;
  for (let i = 0; i < charOffset && i < text.norm.length; i++) if (text.norm[i] === " ") n++;
  return n;
}

/** Cut a string to at most `max` characters, ending with an ellipsis when cut. */
export function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}
