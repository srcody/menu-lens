// Per-dish stage C rules, run as each stage B batch arrives (PD §4.B "Per dish"):
// C-1 validate (+ model allowlist, F-3/F-7) -> C-3 fail-safe -> C-2 legibility -> deep_fried lexicon
// -> C-4 keyword backstop -> C-6 derived keys. Every rule only raises. C-3 is a starting state, not an
// exit (C6a): C-2, the deep_fried lexicon, C-4 and C-6 run on failed dishes too, using stage-A fields.

import { looksTruncated } from "./truncation.js";
import {
  ALLERGEN_KEYS,
  CONFIDENCE_LEVELS,
  EVIDENCE_MAX_CHARS,
  isEvaluatedModel,
  type AllergenKey,
  LEVEL_SEVERITY,
  type Level,
} from "../constants.js";
import { enrichedDishWireSchema, type Dish } from "../schema.js";
import { filterC8 } from "./c8-filter.js";
import type { FloorLevel, Lexicon } from "./lexicon-interface.js";
import {
  C1_MISSING_EVIDENCE,
  C2_EVIDENCE,
  C6_BAKERY_EVIDENCE,
  CHECK_FAILED,
  FALLBACK_DIET_NOTES,
  FALLBACK_EVIDENCE,
  FALLBACK_EXPLANATION,
} from "./strings.js";
import { compileTerm, contains, findSpans, normalize, prepare, type CompiledTerm, type PreparedText } from "./text-match.js";
import {
  allDiets,
  allFlags,
  evidenceOf,
  higherDeepFried,
  raise,
  type DeepFried,
  type FailReason,
  type WorkDish,
  type WorkFlag,
} from "./work.js";

/** Evidence for the vague-name floor (ARR §1.2 last row). */
export const VAGUE_NAME_EVIDENCE = "The dish name gives no recipe details.";

/**
 * Pao de Queijo exemption (free-from-floor-and-diet-gold-ruling.md §5): the English `bread` hit on a model-written
 * translation ("Cheese Bread") is dropped only when the PRINTED name is pao/paes de queijo (tapioca, no wheat). Menu-text
 * hits (e.g. "farinha de trigo") always win, and bare "cheese bread" / "garlic cheese bread" are not exempt.
 */
const PAO_DE_QUEIJO = [compileTerm("pao de queijo"), compileTerm("paes de queijo")];
const PAO_EXEMPT_MODEL_TERMS: ReadonlySet<string> = new Set(["bread"]);
/**
 * Typical-side cap (Helen step-5 convention C; Rosa 1): a model-listed ingredient with source `typical` that is only a bread
 * side (pita, bread, crostini...) is wheat `possible`, never `likely`, so gluten_free stays `unclear` (GF `no` needs wheat
 * stated or likely). Applies only to wheat-family floors from that one ingredient row; printed menu text, `stated`
 * ingredients and the model's own levels are untouched, and nothing is lowered (raise-only, so B's own `likely` stays).
 */
const TYPICAL_SIDE_TERMS: ReadonlySet<string> = new Set(["bread", "pita", "crostini", "crostino", "toast", "flatbread", "baguette", "lavash"]);
/** C6 (red team): the exemption applies to name_translated ONLY and only when it is exactly "cheese bread"; never ingredients, never other bread text. */
const CHEESE_BREAD_NAMES: ReadonlySet<string> = new Set(["cheese bread", "cheese breads"]);

/** What the browser receives per stage B batch (PD §2.1 F-5, F-7). */
export interface BatchMeta {
  readonly model?: unknown;
  readonly status?: unknown;
  readonly fail_reason?: unknown;
}
export interface BatchInput {
  /** Dish IDs sent in this batch. */
  readonly ids: readonly string[];
  readonly meta: BatchMeta | null | undefined;
  /** Decoded response body, expected `{ dishes: EnrichedDishWire[] }`. Anything else => C-3. */
  readonly body: unknown;
}

export interface DishSlot {
  readonly dish: Dish;
  readonly section_id: string;
  readonly section_name: string;
  readonly order: number;
}

// ---------- compiled lexicon ----------

type FloorMap = Partial<Record<AllergenKey, FloorLevel>>;

interface CIngredient { key: AllergenKey; term: CompiledTerm; floor: FloorLevel; also: FloorMap }
interface CPattern { id: string; terms: CompiledTerm[]; floors: FloorMap; cuisines: string[] | null; evidence: string }
interface CVague { term: CompiledTerm; floors: FloorMap }

export interface CompiledLexicon {
  readonly lex: Lexicon;
  readonly ingredient: readonly CIngredient[];
  readonly patterns: readonly CPattern[];
  readonly vague: readonly CVague[];
  readonly fried: readonly { term: CompiledTerm; value: "yes" | "unclear" }[];
  readonly notFryer: readonly CompiledTerm[];
  readonly friedSection: readonly CompiledTerm[];
  readonly snacksSection: readonly CompiledTerm[];
  readonly nonFriedItem: readonly CompiledTerm[];
  readonly sharedEquipment: readonly { term: CompiledTerm; cls: "wok" | "blender" | "scoop" }[];
  readonly bakerySection: readonly CompiledTerm[];
  readonly ffBefore: readonly string[];
  readonly ffAfter: readonly { norm: string; substring: boolean }[];
  readonly notices: readonly { term: CompiledTerm; generic: boolean }[];
}

const compiledCache = new WeakMap<Lexicon, CompiledLexicon>();

export function compileLexicon(lex: Lexicon): CompiledLexicon {
  const hit = compiledCache.get(lex);
  if (hit) return hit;
  const c: CompiledLexicon = {
    lex,
    ingredient: ALLERGEN_KEYS.flatMap((key) =>
      lex.ingredientTerms[key].map((t) => ({ key, term: compileTerm(t.term, t.match, t.unless), floor: t.floor, also: t.alsoFloors ?? {} })),
    ),
    patterns: lex.patterns.map((p) => ({
      id: p.id,
      terms: p.terms.map((t) => compileTerm(t.term, t.match, p.unless)),
      floors: p.floors,
      cuisines: p.requiresCuisine ? p.requiresCuisine.map(normalize) : null,
      evidence: p.evidence,
    })),
    vague: lex.vagueNameTerms.map((v) => ({ term: compileTerm(v.term, v.match), floors: v.floors ?? {} })),
    fried: lex.deepFriedTerms.map((d) => ({ term: compileTerm(d.term, d.match, d.unless), value: d.value })),
    notFryer: lex.notFryerPhrases.map((n) => compileTerm(n.term, n.match)),
    friedSection: lex.sectionTerms.filter((t) => t.category === "fried").map((t) => compileTerm(t.term, t.match)),
    snacksSection: lex.sectionTerms.filter((t) => t.category === "snacks_often_fried").map((t) => compileTerm(t.term, t.match)),
    nonFriedItem: (lex.nonFriedItemTerms ?? []).map((t) => compileTerm(t.term, t.match)),
    sharedEquipment: (lex.sharedEquipmentTerms ?? []).map((t) => ({ term: compileTerm(t.term, t.match), cls: t.cls })),
    bakerySection: lex.sectionTerms.filter((t) => t.category === "bakery_dessert").map((t) => compileTerm(t.term, t.match)),
    ffBefore: lex.freeFromCues.before.map((x) => normalize(x.cue)),
    ffAfter: lex.freeFromCues.after.map((x) => ({ norm: normalize(x.cue), substring: x.match === "substring" })),
    notices: lex.noticeCues.map((n) => ({ term: compileTerm(n.cue, n.match), generic: n.genericAppliesToAll })),
  };
  compiledCache.set(lex, c);
  return c;
}

const anyMatch = (texts: readonly PreparedText[], terms: readonly CompiledTerm[], extraUnless: readonly CompiledTerm[] = []) =>
  terms.some((t) => texts.some((x) => contains(x, t, extraUnless)));

/** The lower of two floor levels (by severity; ties keep `a`). */
function minLevel(a: FloorLevel, b: FloorLevel): FloorLevel {
  return LEVEL_SEVERITY[a] <= LEVEL_SEVERITY[b] ? a : b;
}

/** lexicon-v1.md §2.5: a free-from cue directly before or after the hit. */
export function isFreeFromHit(text: PreparedText, s: number, e: number, cl: CompiledLexicon): boolean {
  const before = text.norm.slice(0, s);
  for (const cue of cl.ffBefore) {
    if (before === `${cue} ` || before.endsWith(` ${cue} `)) return true;
  }
  for (const cue of cl.ffAfter) {
    if (cue.substring) {
      if (text.norm.startsWith(cue.norm, e) || text.norm.startsWith(` ${cue.norm}`, e)) return true;
    } else {
      const rest = text.norm.slice(e);
      if (rest === ` ${cue.norm}` || rest.startsWith(` ${cue.norm} `)) return true;
    }
  }
  return false;
}

// ---------- helpers ----------

const hasDescription = (d: Dish) => d.description_original !== null && d.description_original.trim().length > 0;

/** Vague-name terms matched on the name (and translated name) when the description is empty (ARR §1.2). */
export function vagueMatches(w: WorkDish, cl: CompiledLexicon): CVague[] {
  if (hasDescription(w.base)) return [];
  const names = [prepare(w.base.name_original), ...(w.analysis_failed ? [] : [prepare(w.name_translated)])];
  return cl.vague.filter((v) => anyMatch(names, [v.term]));
}

/** deep_fried lexicon (PD §4.B, lexicon-v1 §1): item match => its value; fried section => unclear; else no. */
export function lexiconDeepFried(w: WorkDish, cl: CompiledLexicon): DeepFried {
  const texts = [w.base.name_original, w.base.description_original, w.analysis_failed ? null : w.name_translated, ...w.likely_ingredients.map((i) => i.name)].map(prepare);
  // R6/P3: the exemption reads the PRINTED name only. Model text (name_translated) may raise a floor, never withhold one.
  const nameTexts = [prepare(w.base.name_original)];
  let v: DeepFried = "no";
  for (const f of cl.fried) {
    if (anyMatch(texts, [f.term], cl.notFryer)) v = higherDeepFried(v, f.value);
    if (v === "yes") return v;
  }
  const sec = [prepare(w.section_name)];
  if (anyMatch(sec, cl.friedSection)) v = higherDeepFried(v, "unclear");
  // v1.1 DRAFT: a "sides/snacks" section floor is skipped for clearly non-fried drinks and frozen items (printed name only).
  else if (anyMatch(sec, cl.snacksSection) && !anyMatch(nameTexts, cl.nonFriedItem)) v = higherDeepFried(v, "unclear");
  return v;
}

// ---------- construction ----------

function failedDish(slot: DishSlot, reason: FailReason): WorkDish {
  return {
    id: slot.dish.id,
    order: slot.order,
    section_id: slot.section_id,
    section_name: slot.section_name,
    base: slot.dish,
    flags: allFlags("ask", CHECK_FAILED),
    diets: allDiets("unclear"),
    name_translated: slot.dish.name_original,
    explanation: CHECK_FAILED,
    likely_ingredients: [],
    diet_notes: null,
    calories: null,
    spice_level: null,
    menu_claims: [],
    b_deep_fried: null,
    lexicon_deep_fried: "no",
    deep_fried: "no",
    analysis_failed: true,
    fail_reason: reason,
    c5f_received: false,
    hits: ["C-3"],
  };
}

/** C-1 for one allergen key value. Never lowers: a valid level is kept even if its evidence is bad. */
function c1Key(raw: unknown): { flag: WorkFlag; coerced: boolean } {
  if (typeof raw !== "object" || raw === null) return { flag: { level: "ask", evidence: C1_MISSING_EVIDENCE }, coerced: true };
  const r = raw as { level?: unknown; evidence?: unknown };
  if (typeof r.level !== "string" || !(CONFIDENCE_LEVELS as readonly string[]).includes(r.level)) {
    return { flag: { level: "ask", evidence: C1_MISSING_EVIDENCE }, coerced: true };
  }
  const level = r.level as Level;
  const ev = r.evidence;
  const evOk = typeof ev === "string" && ev.trim().length > 0;
  if (level === "not_expected") {
    if (ev === null || ev === undefined) return { flag: { level, evidence: null }, coerced: false };
    if (evOk && (ev as string).length <= EVIDENCE_MAX_CHARS) return { flag: { level, evidence: ev as string }, coerced: false };
    return { flag: { level: "ask", evidence: C1_MISSING_EVIDENCE }, coerced: true }; // malformed => ask
  }
  if (evOk) {
    const s = ev as string;
    return { flag: { level, evidence: evidenceOf(s) }, coerced: s.length > EVIDENCE_MAX_CHARS };
  }
  return { flag: { level, evidence: FALLBACK_EVIDENCE }, coerced: true }; // keep the level, fix evidence
}

const dishFieldsSchema = enrichedDishWireSchema.omit({ allergens: true });

/** C-1 + C-3 for one wire dish of a valid, allowlisted batch. */
function c1Dish(slot: DishSlot, raw: unknown, lex: Lexicon, lang?: string): WorkDish {
  if (typeof raw !== "object" || raw === null) return failedDish(slot, "dish_invalid");
  const { allergens, ...rest } = raw as Record<string, unknown>;
  const flags = {} as Record<AllergenKey, WorkFlag>;
  const hits: string[] = [];
  for (const k of ALLERGEN_KEYS) {
    const v = typeof allergens === "object" && allergens !== null ? (allergens as Record<string, unknown>)[k] : undefined;
    const r = c1Key(v);
    flags[k] = r.flag;
    if (r.coerced) hits.push(`C-1:${k}`);
  }
  const parsed = dishFieldsSchema.safeParse(rest);
  if (!parsed.success) {
    // Invalid dish => C-3. Stricter than discarding: any valid stated/likely level from the
    // evaluated model is kept on top of the all-`ask` state (raise only).
    const w = failedDish(slot, "dish_invalid");
    for (const k of ALLERGEN_KEYS) {
      const f = flags[k];
      // Intake C-8 on the kept evidence, so a model-written C-7F-looking template is replaced (red team C3).
      const kept = f.evidence === null ? null : filterC8(f.evidence, FALLBACK_EVIDENCE, lex, (rule) => w.hits.push(rule), lang);
      if (f.level === "stated" || f.level === "likely") raise(w, k, f.level, kept, "C-1:kept");
    }
    w.hits.push("C-1:dish_invalid");
    return w;
  }
  const p = parsed.data;
  const c8 = (s: string, fb: string) => filterC8(s, fb, lex, (rule) => hits.push(rule), lang);
  for (const k of ALLERGEN_KEYS) {
    const f = flags[k];
    if (f.evidence !== null) f.evidence = c8(f.evidence, FALLBACK_EVIDENCE);
  }
  return {
    id: slot.dish.id,
    order: slot.order,
    section_id: slot.section_id,
    section_name: slot.section_name,
    base: slot.dish,
    flags,
    diets: { ...p.diets },
    name_translated: c8(p.name_translated, slot.dish.name_original),
    explanation: c8(p.explanation, FALLBACK_EXPLANATION),
    likely_ingredients: p.likely_ingredients.filter((i) => filterC8(i.name, "", lex, (rule) => hits.push(rule), lang) !== ""),
    diet_notes: p.diet_notes === null ? null : c8(p.diet_notes, FALLBACK_DIET_NOTES),
    calories: p.calories,
    spice_level: p.spice_level,
    menu_claims: [...p.menu_claims],
    b_deep_fried: p.deep_fried,
    lexicon_deep_fried: "no",
    deep_fried: p.deep_fried,
    analysis_failed: false,
    fail_reason: null,
    c5f_received: false,
    hits,
  };
}

/** C-1 (batch level) + C-3: turn one batch result into work dishes for exactly `batch.ids`. */
export function ingestBatch(batch: BatchInput, slots: ReadonlyMap<string, DishSlot>, lex: Lexicon, lang?: string): WorkDish[] {
  const ids = batch.ids.filter((id) => slots.has(id));
  const slotOf = (id: string) => slots.get(id) as DishSlot;
  // F-7 / C-1: status must be "ok" and the model exactly allowlisted, else the whole batch is C-3.
  if (!batch.meta || batch.meta.status !== "ok") return ids.map((id) => failedDish(slotOf(id), "batch_failed"));
  if (!isEvaluatedModel(batch.meta.model)) return ids.map((id) => failedDish(slotOf(id), "model_mismatch"));
  const body = batch.body as { dishes?: unknown } | null;
  if (typeof body !== "object" || body === null || !Array.isArray(body.dishes)) {
    return ids.map((id) => failedDish(slotOf(id), "body_invalid"));
  }
  const byId = new Map<string, unknown[]>();
  for (const d of body.dishes as unknown[]) {
    const id = typeof d === "object" && d !== null ? (d as { id?: unknown }).id : undefined;
    if (typeof id !== "string") continue; // unknown or extra entries are dropped
    byId.set(id, [...(byId.get(id) ?? []), d]);
  }
  return ids.map((id) => {
    const found = byId.get(id) ?? [];
    if (found.length === 0) return failedDish(slotOf(id), "dish_missing");
    if (found.length > 1) return failedDish(slotOf(id), "dish_duplicate");
    return c1Dish(slotOf(id), found[0], lex, lang);
  });
}

/** C-3 for a dish no batch delivered (stalled stream, cache reload without raw output). */
export function neverArrived(slot: DishSlot): WorkDish {
  return failedDish(slot, "never_arrived");
}

// ---------- C-2, deep_fried, C-4, C-6 ----------

export function applyPerDishFloors(w: WorkDish, cl: CompiledLexicon, cuisineGuess: readonly string[] = []): void {
  const lex = cl.lex;
  // Snapshot of the model's own wheat level (before any C raise): the typical-side cap below applies only when B already said `possible`.
  const bWheatPossible = !w.analysis_failed && w.flags.wheat.level === "possible";
  // C-2T truncation backstop: a description that looks cut off is at least `partial`, even if stage A said clear. Raise only.
  if (w.base.legibility === "clear" && looksTruncated(hasDescription(w.base) ? w.base.description_original : w.base.name_original)) {
    w.base = { ...w.base, legibility: "partial" };
    w.hits.push("C-2T");
  }
  // C-2 legibility floor (partial and unclear).
  if (w.base.legibility === "partial" || w.base.legibility === "unclear") {
    for (const k of ALLERGEN_KEYS) if (w.flags[k].level === "not_expected") raise(w, k, "ask", C2_EVIDENCE, "C-2");
  }

  // deep_fried lexicon; effective = higher of B and lexicon; C-3 = lexicon, and a vague-name C-3 dish
  // with no description is at least `unclear` in any section (ARR sign-off 1a, C6-15).
  const vague = vagueMatches(w, cl);
  w.lexicon_deep_fried = lexiconDeepFried(w, cl);
  if (w.analysis_failed) {
    w.deep_fried = vague.length > 0 ? higherDeepFried(w.lexicon_deep_fried, "unclear") : w.lexicon_deep_fried;
  } else {
    w.deep_fried = higherDeepFried(w.b_deep_fried ?? "no", w.lexicon_deep_fried);
  }

  // C-4 keyword backstop over all four fields (lexicon-v1.md §2.4-2.5).
  const menuText = [prepare(w.base.name_original), prepare(w.base.description_original)];
  const translatedText = w.analysis_failed ? [] : [prepare(w.name_translated)];
  const ingredientPrepared = w.analysis_failed ? [] : w.likely_ingredients.map((i) => ({ text: prepare(i.name), typical: i.source === "typical" }));
  const ingredientText = ingredientPrepared.map((i) => i.text);
  const typicalIngredientText = ingredientPrepared.filter((i) => i.typical).map((i) => i.text);
  const modelText = [...translatedText, ...ingredientText];
  const isPaoDeQueijo = PAO_DE_QUEIJO.some((t) => contains(prepare(w.base.name_original), t));
  for (const ing of cl.ingredient) {
    const apply = (texts: PreparedText[], isMenu: boolean, sideCap = false) => {
      for (const text of texts) {
        for (const [s, e] of findSpans(text, ing.term)) {
          const ff = isFreeFromHit(text, s, e, cl);
          const cap = (f: FloorLevel, primary = false) => {
            let x = f;
            if (ff) x = minLevel(x, lex.freeFromMentionFloor);
            if (!isMenu) x = minLevel(x, lex.modelTextFloorCap);
            if (sideCap && primary) x = minLevel(x, "possible");
            return x;
          };
          const ev = ff ? `menu mentions '${ing.term.raw}'` : isMenu ? `menu: '${ing.term.raw}'` : `ingredient: '${ing.term.raw}'`;
          raise(w, ing.key, cap(ing.floor, true), ev, "C-4");
          for (const [k, f] of Object.entries(ing.also) as [AllergenKey, FloorLevel][]) raise(w, k, cap(f), ev, "C-4");
        }
      }
    };
    apply(menuText, true);
    const paoExempt = isPaoDeQueijo && PAO_EXEMPT_MODEL_TERMS.has(ing.term.norm) && translatedText.length === 1 && CHEESE_BREAD_NAMES.has(translatedText[0]?.norm ?? "");
    if (!paoExempt) apply(translatedText, false);
    if (bWheatPossible && ing.key === "wheat" && TYPICAL_SIDE_TERMS.has(ing.term.norm)) {
      apply(ingredientText.filter((t) => !typicalIngredientText.includes(t)), false);
      apply(typicalIngredientText, false, true);
    } else {
      apply(ingredientText, false);
    }
  }
  const allText = [...menuText, ...modelText];
  const cuisines = cuisineGuess.map(normalize);
  for (const p of cl.patterns) {
    if (p.cuisines !== null && !p.cuisines.some((c) => cuisines.includes(c))) continue;
    if (!anyMatch(allText, p.terms)) continue;
    for (const [k, f] of Object.entries(p.floors) as [AllergenKey, FloorLevel][]) raise(w, k, f, p.evidence, `C-4:${p.id}`);
  }
  for (const v of vague) {
    for (const k of ALLERGEN_KEYS) raise(w, k, "ask", VAGUE_NAME_EVIDENCE, "C-4:vague");
    for (const [k, f] of Object.entries(v.floors) as [AllergenKey, FloorLevel][]) raise(w, k, f, `typical for '${v.term.raw}'`, "C-4:vague");
  }

  applyC6(w, cl);
}

/** C-6: gluten_cereals >= wheat; bakery/dessert/pastry sections => tree_nuts >= possible. Idempotent. */
export function applyC6(w: WorkDish, cl: CompiledLexicon): void {
  const wheat = w.flags.wheat;
  if (wheat.level !== "not_expected") {
    raise(w, "gluten_cereals", wheat.level, `wheat: ${wheat.evidence ?? ""}`, "C-6");
  }
  if (anyMatch([prepare(w.section_name)], cl.bakerySection)) {
    raise(w, "tree_nuts", "possible", C6_BAKERY_EVIDENCE, "C-6:bakery");
  }
}
