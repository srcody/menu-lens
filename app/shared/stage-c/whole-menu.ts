// Whole-menu stage C rules, run once after ALL batches finished or failed (PD §4.B steps 6-9):
// C-5 fryer inheritance -> C-5W shared wok/blender/scoop (peanuts, tree nuts, sesame) -> C-5F failed-fryer rule -> C-7 menu-wide notices -> C-7F free-from claims -> C-6 re-check
// (wheat -> gluten_cereals after whole-menu raises) -> diet step (ceilings + C-5F-D) -> C-8 final pass.
// Every rule only raises allergen levels; diets only move toward `no` (yes -> unclear -> no).

import { ALLERGEN_KEYS, DIET_KEYS, LEVEL_SEVERITY, type AllergenKey, type DietKey, type Level } from "../constants.js";
import type { Fit } from "../schema.js";
import { filterC8 } from "./c8-filter.js";
import { applyC6, isFreeFromHit, type CompiledLexicon } from "./per-dish.js";
import {
  C5_EVIDENCE_PREFIX,
  C5F_DIET_NOTE,
  C5F_EVIDENCE,
  c7fEvidence,
  isC7FEvidence,
  type C7FClaim,
  FALLBACK_DIET_NOTES,
  FALLBACK_EVIDENCE,
} from "./strings.js";
import { clip, compileTerm, contains, findSpans, prepare, type CompiledTerm } from "./text-match.js";
import { evidenceOf, raise, type WorkDish } from "./work.js";
import { EVIDENCE_MAX_CHARS, LIMITS } from "../constants.js";

const fryable = (w: WorkDish) => w.deep_fried === "yes" || w.deep_fried === "unclear";

/** C-5: yes/unclear dishes get >= possible for each allergen at stated/likely in any OTHER `yes` dish. */
export function applyC5(dishes: readonly WorkDish[]): void {
  const sources = dishes.filter((d) => d.deep_fried === "yes");
  // Snapshot source levels first so the pass is order-independent.
  const snap = new Map(sources.map((s) => [s.id, ALLERGEN_KEYS.filter((k) => s.flags[k].level === "stated" || s.flags[k].level === "likely")]));
  for (const r of dishes) {
    if (!fryable(r)) continue;
    for (const s of sources) {
      if (s.id === r.id) continue;
      for (const k of snap.get(s.id) ?? []) {
        raise(r, k, "possible", `${C5_EVIDENCE_PREFIX}${clip(s.base.name_original, EVIDENCE_MAX_CHARS - C5_EVIDENCE_PREFIX.length)}`, "C-5");
      }
    }
  }
}

/** Equipment classes C-5W covers, and the only keys it applies to (peanuts, tree nuts, sesame). */
export const C5W_KEYS: readonly AllergenKey[] = Object.freeze(["peanuts", "tree_nuts", "sesame"] as const);
export type EquipmentClass = "wok" | "blender" | "scoop";
const C5W_NOUN: Readonly<Record<EquipmentClass, string>> = { wok: "wok", blender: "blender", scoop: "scoop" };

/** Equipment classes of a dish, from PRINTED text only (section name, name_original, description_original). Never model text. */
export function equipmentClasses(w: WorkDish, cl: CompiledLexicon): Set<EquipmentClass> {
  const texts = [prepare(w.section_name), prepare(w.base.name_original), prepare(w.base.description_original)];
  const out = new Set<EquipmentClass>();
  for (const e of cl.sharedEquipment) if (texts.some((t) => contains(t, e.term))) out.add(e.cls);
  return out;
}

/**
 * C-5W (shared wok, blender or scoop; peanuts, tree_nuts and sesame only): a dish prepared the same way as another dish on the
 * menu that has the key at stated/likely is raised to at least `possible`, with the source dish named. Never lowers. Source levels
 * are snapshotted first, so the pass is order-independent and a raised receiver never becomes a source.
 */
export function applyC5W(dishes: readonly WorkDish[], cl: CompiledLexicon): void {
  if (cl.sharedEquipment.length === 0) return;
  const classes = new Map(dishes.map((d) => [d.id, equipmentClasses(d, cl)]));
  const snap = new Map(dishes.map((d) => [d.id, C5W_KEYS.filter((k) => d.flags[k].level === "stated" || d.flags[k].level === "likely")]));
  for (const r of dishes) {
    const rc = classes.get(r.id) as Set<EquipmentClass>;
    if (rc.size === 0) continue;
    for (const s of dishes) {
      if (s.id === r.id) continue;
      const sc = classes.get(s.id) as Set<EquipmentClass>;
      for (const cls of rc) {
        if (!sc.has(cls)) continue;
        const prefix = `may share a ${C5W_NOUN[cls]} with `;
        for (const k of snap.get(s.id) ?? []) {
          raise(r, k, "possible", `${prefix}${clip(s.base.name_original, EVIDENCE_MAX_CHARS - prefix.length)}`, "C-5W");
        }
      }
    }
  }
}

/**
 * C-5F: if any C-3 dish is fryable, every OTHER fryable dish gets >= ask on all 15 keys with the exact
 * evidence. Marks receivers (`c5f_received`). Returns true when the rule fired for at least one
 * receiver that is not itself a failed dish (drives the banner's fryer sentence).
 */
export function applyC5F(dishes: readonly WorkDish[]): boolean {
  const failedFryable = dishes.filter((d) => d.analysis_failed && fryable(d));
  if (failedFryable.length === 0) return false;
  let firedOnChecked = false;
  for (const r of dishes) {
    if (!fryable(r)) continue;
    if (!failedFryable.some((f) => f.id !== r.id)) continue;
    r.c5f_received = true;
    if (!r.analysis_failed) firedOnChecked = true;
    for (const k of ALLERGEN_KEYS) raise(r, k, "ask", C5F_EVIDENCE, "C-5F");
  }
  return firedOnChecked;
}

/**
 * C-7 (lexicon-v1.md §2.6): a notice with a cue raises every allergen it names to the notice floor on
 * every dish; a generic cue naming no allergen raises all 15 keys. Free-from notices carry no cue.
 */
export function applyC7(dishes: readonly WorkDish[], notices: readonly string[], cl: CompiledLexicon): void {
  for (const notice of notices) {
    const t = prepare(notice);
    const cues = cl.notices.filter((n) => contains(t, n.term));
    if (cues.length === 0) continue;
    const keys = new Set<AllergenKey>();
    for (const ing of cl.ingredient) {
      if (findSpans(t, ing.term).length > 0) {
        keys.add(ing.key);
        for (const k of Object.keys(ing.also) as AllergenKey[]) keys.add(k);
      }
    }
    if (keys.size === 0 && cues.some((c) => c.generic)) for (const k of ALLERGEN_KEYS) keys.add(k);
    const ev = evidenceOf(`Menu says: "${clip(notice.trim(), 70)}". Confirm with your server.`);
    for (const d of dishes) {
      for (const k of ALLERGEN_KEYS) {
        if (keys.has(k) && d.flags[k].level === "not_expected") raise(d, k, cl.lex.noticeFloor, ev, "C-7");
      }
    }
  }
}

/** C-7F claim words -> claim label. Raw terms, matched WITHOUT the lexicon `unless` guards (so "nut free" is found). */
const C7F_TERMS: readonly (readonly [string, C7FClaim])[] = [
  ["nut", "nut"], ["tree nut", "nut"], ["peanut", "peanut"], ["groundnut", "peanut"],
  ["gluten", "gluten"], ["wheat", "gluten"], ["dairy", "dairy"], ["milk", "dairy"], ["lactose", "dairy"],
  ["egg", "egg"], ["soy", "soy"], ["soya", "soy"], ["sesame", "sesame"],
  ["shellfish", "shellfish"], ["seafood", "seafood"], ["fish", "fish"],
  ["allergen", "allergen"], ["allergy", "allergen"],
  // es / pt
  ["gluten", "gluten"], ["trigo", "gluten"], ["lacteos", "dairy"], ["lactosa", "dairy"], ["leche", "dairy"], ["leite", "dairy"], ["lactose", "dairy"],
  ["huevo", "egg"], ["ovo", "egg"], ["mani", "peanut"], ["amendoim", "peanut"], ["frutos secos", "nut"], ["nueces", "nut"], ["castanhas", "nut"],
  ["mariscos", "shellfish"], ["frutos do mar", "seafood"], ["alergenos", "allergen"],
  // C2 (red team 2026-12-11): more es / pt / en claim terms. Matching is accent-insensitive (normalize strips accents).
  ["soja", "soy"], ["sesamo", "sesame"], ["ajonjoli", "sesame"], ["gergelim", "sesame"],
  ["pescado", "fish"], ["peixe", "fish"], ["crustaceos", "shellfish"], ["crustaceo", "shellfish"], ["moluscos", "shellfish"],
  ["nozes", "nut"], ["nuez", "nut"], ["tacc", "gluten"], ["t.a.c.c.", "gluten"],
  ["mollusc", "shellfish"], ["mollusk", "shellfish"], ["crustacean", "shellfish"],
];
/** Standalone generic claims that carry no free-from cue word. */
const C7F_STANDALONE: readonly (readonly [string, C7FClaim])[] = [
  ["allergy friendly", "allergen"], ["allergen friendly", "allergen"], ["nutfree", "nut"],
];
const C7F_COMPILED: readonly { term: CompiledTerm; claim: C7FClaim; needsCue: boolean }[] = [
  ...C7F_TERMS.map(([t, claim]) => ({ term: compileTerm(t), claim, needsCue: true })),
  ...C7F_STANDALONE.map(([t, claim]) => ({ term: compileTerm(t), claim, needsCue: false })),
];

/** Fixed expansions: the keys one claim raises (ruling §2). `allergen` = all 15. */
export const C7F_KEYS: Readonly<Record<C7FClaim, readonly AllergenKey[]>> = Object.freeze({
  nut: ["tree_nuts", "peanuts"],
  peanut: ["peanuts"],
  gluten: ["wheat", "gluten_cereals"],
  dairy: ["milk"],
  egg: ["egg"],
  soy: ["soy"],
  sesame: ["sesame"],
  shellfish: ["crustacean_shellfish", "molluscs"],
  seafood: ["fish", "crustacean_shellfish", "molluscs"],
  fish: ["fish"],
  allergen: ALLERGEN_KEYS,
});

/** Sentence ends: . ! ? ; or a line break, where the period is followed by white space or the end (so "T.A.C.C." stays whole). */
const SENTENCE_SPLIT = /(?:[.!?;]+(?=\s|$)|[\r\n]+)/u;

function sentenceClaims(sentence: string, cl: CompiledLexicon): Set<C7FClaim> {
  const t = prepare(sentence);
  const out = new Set<C7FClaim>();
  const termClaims = new Set<C7FClaim>();
  let cued = false;
  for (const c of C7F_COMPILED) {
    for (const [s, e] of findSpans(t, c.term)) {
      if (!c.needsCue) out.add(c.claim);
      else {
        termClaims.add(c.claim);
        if (isFreeFromHit(t, s, e, cl)) {
          cued = true;
          out.add(c.claim); // a cued term always raises its own claim, `allergen` included
        }
      }
    }
  }
  // List expansion (red team C1) stays inside this sentence and never pulls in the generic all-15 `allergen` claim (red team N1).
  if (cued) for (const c of termClaims) if (c !== "allergen") out.add(c);
  return out;
}

/**
 * Claims a menu-level notice makes, sentence by sentence. A sentence with at least one claim (a claim term with a free-from cue
 * next to it, or a standalone generic claim) raises every other claim term in THAT sentence, so list claims ("gluten, dairy and
 * nut free", "Sin gluten ni lacteos") name all their keys (red team C1). A bare "allergy information" never expands (N1).
 * Over-raises only; never lowers.
 */
export function c7fClaims(notice: string, cl: CompiledLexicon): Set<C7FClaim> {
  const out = new Set<C7FClaim>();
  for (const sentence of notice.split(SENTENCE_SPLIT)) for (const c of sentenceClaims(sentence, cl)) out.add(c);
  return out;
}

/**
 * C-7F (ruling free-from-floor-and-diet-gold-ruling.md §2): a menu-level free-from claim ("100% NUT-FREE") raises each named
 * allergen from `not_expected` to the notice floor (`possible`) on EVERY dish, with fixed evidence (the notice is never quoted).
 * Never lowers: any level above `not_expected` (incl. `ask`) is untouched. Runs with C-7, before the C-6 re-check and diets.
 */
export function applyC7F(dishes: readonly WorkDish[], notices: readonly string[], cl: CompiledLexicon): void {
  const byKey = new Map<AllergenKey, C7FClaim>();
  for (const notice of notices) {
    for (const claim of c7fClaims(notice, cl)) {
      for (const k of C7F_KEYS[claim]) if (!byKey.has(k)) byKey.set(k, claim);
    }
  }
  if (byKey.size === 0) return;
  for (const d of dishes) {
    for (const [k, claim] of byKey) {
      if (d.flags[k].level === "not_expected") raise(d, k, cl.lex.noticeFloor, c7fEvidence(claim), "C-7F");
    }
  }
}

/**
 * Diet ceilings from final levels (PD §4.B step 8, ARR ALG-20). Keys per diet; mapping to be reviewed by
 * nutrition-dietitian. stated/likely => `no`; possible/ask => at most `unclear`.
 */
export const DIET_CEILINGS: Readonly<Record<DietKey, readonly AllergenKey[]>> = Object.freeze({
  vegetarian: ["fish", "crustacean_shellfish", "molluscs"],
  vegan: ["milk", "egg", "fish", "crustacean_shellfish", "molluscs"],
  pescatarian: [],
  gluten_free: ["wheat", "gluten_cereals"],
  dairy_free: ["milk"],
  halal: [],
  kosher_style: ["crustacean_shellfish", "molluscs"],
});

const FIT_RANK: Readonly<Record<Fit, number>> = { yes: 2, unclear: 1, no: 0 };
const lowerFit = (a: Fit, b: Fit): Fit => (FIT_RANK[a] <= FIT_RANK[b] ? a : b);

function ceilingFor(level: Level): Fit {
  if (level === "stated" || level === "likely") return "no";
  if (LEVEL_SEVERITY[level] >= LEVEL_SEVERITY.possible) return "unclear";
  return "yes";
}

/** Diet step: ceilings, then C-5F-D (memo 2026-12-10-diets-on-c5f.md). Diets never move toward `yes`. */
export function applyDietStep(d: WorkDish): void {
  for (const diet of DIET_KEYS) {
    for (const k of DIET_CEILINGS[diet]) {
      const next = lowerFit(d.diets[diet], ceilingFor(d.flags[k].level));
      if (next !== d.diets[diet]) {
        d.diets[diet] = next;
        d.hits.push(`DIET:${diet}`);
      }
    }
  }
  // C-5F-D: on a checked receiver, every `yes` becomes `unclear`; `no`/`unclear` unchanged; note added.
  // A failed receiver is already all `unclear` (C-3) and gets no note (D5F-11).
  if (d.c5f_received && !d.analysis_failed) {
    for (const diet of DIET_KEYS) {
      if (d.diets[diet] === "yes") {
        d.diets[diet] = "unclear";
        d.hits.push(`C-5F-D:${diet}`);
      }
    }
    d.diet_notes = appendNote(d.diet_notes, C5F_DIET_NOTE);
  }
}

function appendNote(existing: string | null, note: string): string {
  if (existing === null || existing.trim().length === 0) return note;
  const room = LIMITS.maxDietNotesChars - note.length - 1;
  return `${clip(existing.trim(), room)} ${note}`;
}

/** C-8 final pass on every evidence string (model- and code-built) and on diet notes. */
export function applyC8Final(d: WorkDish, cl: CompiledLexicon, lang?: string): void {
  for (const k of ALLERGEN_KEYS) {
    const f = d.flags[k];
    // Skip C-8 only for the exact C-7F template AND only when C-7F itself raised this key (provenance, red team C3).
    const c7fWrote = isC7FEvidence(f.evidence) && d.hits.includes(`C-7F:${k}`);
    if (f.evidence !== null && !c7fWrote) {
      const out = filterC8(f.evidence, FALLBACK_EVIDENCE, cl.lex, (rule) => d.hits.push(`${rule}:evidence`), lang);
      if (out !== f.evidence) d.flags[k] = { level: f.level, evidence: out };
    }
  }
  if (d.diet_notes !== null) {
    const out = filterC8(d.diet_notes, FALLBACK_DIET_NOTES, cl.lex, (rule) => d.hits.push(`${rule}:diet_notes`), lang);
    if (out !== d.diet_notes) d.diet_notes = d.c5f_received && !d.analysis_failed ? appendNote(FALLBACK_DIET_NOTES, C5F_DIET_NOTE) : out;
  }
}

/** All whole-menu rules in PD order. Returns whether C-5F fired on a checked dish. */
export function applyWholeMenu(dishes: readonly WorkDish[], notices: readonly string[], cl: CompiledLexicon, lang?: string): boolean {
  applyC5(dishes);
  applyC5W(dishes, cl);
  const c5fFired = applyC5F(dishes);
  applyC7(dishes, notices, cl);
  applyC7F(dishes, notices, cl);
  for (const d of dishes) applyC6(d, cl);
  for (const d of dishes) applyDietStep(d);
  for (const d of dishes) applyC8Final(d, cl, lang);
  return c5fFired;
}
