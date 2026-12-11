// C-8 banned-phrase filter plus the C8 absence-phrase rule (PD §4.B step 9; ARR §4.4; red-team C8).
// Runs on ALL model free text (explanation, diet_notes, evidence, name_translated, ingredient names,
// C' reasons, chat answers, gap-language card fill-ins) and on code-built evidence. A hit replaces the
// field with a neutral fallback; only the stage and rule ID are logged, never the text.
//
// The en list is ARR §4.4 verbatim. The es/pt entries and the absence markers are a PROVISIONAL list
// written by ai-pipeline-architect from the ARR examples ("seguro", "sin alérgenos", "livre de") and
// the red-team C8 examples ("without peanuts", "sin maní", "sem amendoim", "can be left off");
// allergen-safety-advisor owns the list and translation-localization-specialist the es/pt wording.

import { ALLERGEN_KEYS } from "../constants.js";
import type { Lexicon } from "./lexicon-interface.js";
import { compileTerm, findSpans, prepare, tokenIndex, type CompiledTerm } from "./text-match.js";

export const C8_LIST_VERSION = "c8.v0-provisional";

/** ARR §4.4 (en, verbatim) plus provisional es/pt equivalents. Matched on normalized word boundaries. */
export const BANNED_PHRASES: readonly string[] = [
  // en (ARR §4.4)
  "safe", "safely", "safer", "safest", "safe for you", "allergen-free", "allergy-friendly", "free from", "free of",
  "contains no", "does not contain", "doesn't contain", "no allergens", "without any", "guaranteed", "guarantee",
  "100%", "certified", "verified", "approved", "cleared", "risk-free", "harmless", "you can eat", "OK to eat",
  "fine for you", "no risk", "nothing to worry about", "don't worry",
  // es (provisional)
  "seguro", "segura", "seguros", "seguras", "sin alérgenos", "libre de", "libres de", "no contiene", "garantizado",
  "garantizada", "certificado", "certificada", "puede comer", "puedes comer", "sin riesgo", "no se preocupe",
  "no te preocupes", "apto para alérgicos",
  // pt (provisional)
  "sem alérgenos", "livre de", "livres de", "isento de", "isenta de", "não contém", "garantido", "garantida",
  "pode comer", "sem risco", "não se preocupe", "certificada",
];

/** Words that, followed by "free" ("nut-free", "gluten free"), make a banned {allergen}-free claim. */
const FREE_CLAIM_EXTRA = ["allergen", "allergy", "lactose", "sulfite", "sulphite", "nut", "dairy", "gluten", "milk", "egg"];

/** C8 absence markers (provisional). Any of these within ABSENCE_WINDOW tokens of an allergen word => hit. */
export const ABSENCE_MARKERS: readonly string[] = [
  // en
  "no", "not", "none", "without", "zero", "nor", "minus", "omit", "omits", "omitted", "leave off", "left off",
  "leave out", "left out", "hold the", "skip", "excludes", "excluding", "removed", "lacks", "never",
  // es
  "sin", "ni", "quitar", "quitamos", "quitado", "quitada", "omitir", "nunca", "excepto",
  // pt ("no" is excluded for pt text: it means "in the", lexicon-v1.md §2.5)
  "sem", "nem", "tirar", "tiramos", "retirar", "retirado", "retirada", "nao", "exceto",
];
export const ABSENCE_WINDOW = 3;

/** Extra allergen nouns the absence rule watches besides the lexicon ingredient terms. */
const ABSENCE_EXTRA_WORDS = ["allergen", "allergens", "alergeno", "alergenos", "allergy", "allergies", "alergia", "gluten", "dairy", "lactose"];

export type C8Rule = "C-8:banned" | "C-8:free-claim" | "C-8:absence";

export interface C8Result {
  readonly ok: boolean;
  readonly rule: C8Rule | null;
}

interface CompiledC8 {
  banned: CompiledTerm[];
  freeClaimWords: CompiledTerm[];
  markers: CompiledTerm[];
  markersPt: CompiledTerm[];
  allergenWords: CompiledTerm[];
}

const cache = new WeakMap<Lexicon, CompiledC8>();

function compile(lex: Lexicon): CompiledC8 {
  const hit = cache.get(lex);
  if (hit) return hit;
  const allergenWords: CompiledTerm[] = ABSENCE_EXTRA_WORDS.map((w) => compileTerm(w));
  for (const k of ALLERGEN_KEYS) {
    for (const t of lex.ingredientTerms[k]) allergenWords.push(compileTerm(t.term, t.match));
  }
  const markers = ABSENCE_MARKERS.map((m) => compileTerm(m));
  const out: CompiledC8 = {
    banned: BANNED_PHRASES.map((b) => compileTerm(b)),
    freeClaimWords: [...FREE_CLAIM_EXTRA.map((w) => compileTerm(w)), ...allergenWords.filter((w) => w.mode === "word")],
    markers,
    markersPt: markers.filter((m) => m.norm !== "no"),
    allergenWords,
  };
  cache.set(lex, out);
  return out;
}

/**
 * Check one string. Empty strings pass. `lang` is the text's language (BCP-47) when known; it only
 * changes the absence markers (pt drops "no").
 */
export function checkC8(text: string | null | undefined, lex: Lexicon, lang?: string): C8Result {
  if (text === null || text === undefined || text.trim().length === 0) return { ok: true, rule: null };
  const c = compile(lex);
  const t = prepare(text);
  for (const b of c.banned) {
    if (findSpans(t, b).length > 0) return { ok: false, rule: "C-8:banned" };
  }
  const toks = t.norm.split(" ");
  // {allergen}-free / {allergen} free claims.
  for (const w of c.freeClaimWords) {
    for (const [, end] of findSpans(t, w)) {
      if (toks[tokenIndex(t, end) + 1] === "free") return { ok: false, rule: "C-8:free-claim" };
    }
  }
  // Absence rule: a marker within ABSENCE_WINDOW tokens before or after an allergen word.
  const markers = lang !== undefined && lang.toLowerCase().startsWith("pt") ? c.markersPt : c.markers;
  const markerSpans = markers.flatMap((m) => findSpans(t, m)).map(([s, e]) => [tokenIndex(t, s), tokenIndex(t, e)] as const);
  if (markerSpans.length > 0) {
    for (const w of c.allergenWords) {
      for (const [s, e] of findSpans(t, w)) {
        const ws = tokenIndex(t, s);
        const we = tokenIndex(t, e);
        for (const [ms, me] of markerSpans) {
          const gapMarkerThenWord = ws - me; // "without (x) peanuts"
          const gapWordThenMarker = ms - we; // "peanuts are not"
          if ((gapMarkerThenWord >= 1 && gapMarkerThenWord <= ABSENCE_WINDOW + 1) || (gapWordThenMarker >= 1 && gapWordThenMarker <= ABSENCE_WINDOW + 1)) {
            return { ok: false, rule: "C-8:absence" };
          }
        }
      }
    }
  }
  return { ok: true, rule: null };
}

/** Return the text, or the fallback when C-8 hits. `onHit` receives only the rule ID (for logs). */
export function filterC8(
  text: string,
  fallback: string,
  lex: Lexicon,
  onHit?: (rule: C8Rule) => void,
  lang?: string,
): string {
  const r = checkC8(text, lex, lang);
  if (r.ok) return text;
  if (r.rule) onHit?.(r.rule);
  return fallback;
}
