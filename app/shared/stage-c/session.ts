// Stage C session: the browser feeds it stage B batches as they arrive, renders `preview()` before the
// freeze, then calls `freeze()` once every batch has finished or failed (PD §4.B step 10, S.9 #7).
// - Per-dish rules (C-1, C-3, C-2, deep_fried, C-4, C-6) run when a batch arrives.
// - Whole-menu rules (C-5, C-5F, C-7, C-6 re-check, diet step, C-8) run only inside `freeze()`.
// - Before the freeze, every `not_expected` is shown as "checking" (never "No X expected").
// - After the freeze the result is deeply frozen; the session rejects further batches.
// Arrival order never changes the frozen output: per-dish work depends only on the dish, and the
// whole-menu pass walks dishes in menu order.

import { ALLERGEN_KEYS, LEVEL_SEVERITY, SCHEMA_VERSION, type AllergenKey, type Level } from "../constants.js";
import type { EnrichedDish, Menu } from "../schema.js";
import { ACTIVE_LEXICON } from "./active-lexicon.js";
import { computeBanner, type BannerState } from "./banner.js";
import type { Lexicon } from "./lexicon-interface.js";
import {
  applyPerDishFloors,
  compileLexicon,
  ingestBatch,
  neverArrived,
  type BatchInput,
  type CompiledLexicon,
  type DishSlot,
} from "./per-dish.js";
import { applyWholeMenu } from "./whole-menu.js";
import type { DeepFried, FailReason, WorkDish } from "./work.js";

export class StageCFrozenError extends Error {
  constructor() {
    super("stage C levels are frozen; no batch can change them");
    this.name = "StageCFrozenError";
  }
}

/** Pre-freeze badge state: a level, or "checking" in place of every `not_expected` (badge.checking). */
export type PreviewLevel = Exclude<Level, "not_expected"> | "checking";

export interface PreviewDish {
  readonly id: string;
  readonly state: "pending" | "enriched" | "failed";
  readonly levels: Readonly<Record<AllergenKey, PreviewLevel>>;
}

export interface FrozenDish {
  /** Canonical enriched dish with frozen post-C levels; `deep_fried` is the effective value. */
  readonly dish: EnrichedDish;
  readonly section_id: string;
  readonly section_name: string;
  readonly menu_order: number;
  readonly c5f_received: boolean;
}

export interface FrozenMenu {
  readonly frozen: true;
  readonly schema_version: typeof SCHEMA_VERSION;
  readonly lexicon_version: string;
  readonly dishes: readonly FrozenDish[];
  readonly failed_count: number;
  readonly c5f_fired: boolean;
  readonly banner: BannerState;
  /** Diagnostics for evals (PD §10 per-rule hit counts). Not user-facing, no text. */
  readonly diagnostics: {
    readonly rule_hits: Readonly<Record<string, number>>;
    readonly fail_reasons: Readonly<Record<string, FailReason>>;
  };
}

function deepFreeze<T>(o: T): T {
  if (o !== null && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o as Record<string, unknown>)) deepFreeze(v);
  }
  return o;
}

export interface StageCOptions {
  readonly lexicon?: Lexicon;
  /** User language (BCP-47) of stage B text; tunes the C8 absence markers. */
  readonly language?: string;
}

export class StageCSession {
  private readonly cl: CompiledLexicon;
  private readonly slots = new Map<string, DishSlot>();
  private readonly work = new Map<string, WorkDish>();
  private frozenResult: FrozenMenu | null = null;

  constructor(
    private readonly menu: Menu,
    private readonly opts: StageCOptions = {},
  ) {
    this.cl = compileLexicon(opts.lexicon ?? ACTIVE_LEXICON);
    let order = 0;
    for (const s of menu.sections) {
      for (const d of s.dishes) this.slots.set(d.id, { dish: d, section_id: s.id, section_name: s.name_original, order: order++ });
    }
  }

  get isFrozen(): boolean {
    return this.frozenResult !== null;
  }

  /** Add one stage B batch result (ok or failed). A later result for the same dish only raises. */
  addBatch(batch: BatchInput): void {
    if (this.frozenResult) throw new StageCFrozenError();
    for (const w of ingestBatch(batch, this.slots, this.cl.lex, this.opts.language)) {
      applyPerDishFloors(w, this.cl, this.menu.cuisine_guess);
      const prev = this.work.get(w.id);
      this.work.set(w.id, prev ? mergeRaiseOnly(prev, w) : w);
    }
  }

  /** Pre-freeze display state for every dish, in menu order. */
  preview(): PreviewDish[] {
    return this.orderedSlots().map((slot) => {
      const w = this.work.get(slot.dish.id);
      const levels = Object.fromEntries(
        ALLERGEN_KEYS.map((k) => {
          const l: Level = w ? w.flags[k].level : "not_expected";
          return [k, l === "not_expected" ? "checking" : l];
        }),
      ) as Record<AllergenKey, PreviewLevel>;
      return { id: slot.dish.id, state: !w ? "pending" : w.analysis_failed ? "failed" : "enriched", levels };
    });
  }

  /**
   * Run the whole-menu rules and freeze. Dishes no batch delivered become C-3 (stalled stream or a
   * cache reload without raw output). Idempotent: a second call returns the same frozen object.
   */
  freeze(): FrozenMenu {
    if (this.frozenResult) return this.frozenResult;
    const dishes = this.orderedSlots().map((slot) => {
      const w = this.work.get(slot.dish.id);
      if (w) return w;
      const f = neverArrived(slot);
      applyPerDishFloors(f, this.cl, this.menu.cuisine_guess);
      return f;
    });
    const c5fFired = applyWholeMenu(dishes, this.menu.menu_allergen_notices, this.cl, this.opts.language);
    const failed = dishes.filter((d) => d.analysis_failed).length;
    const hits: Record<string, number> = {};
    const reasons: Record<string, FailReason> = {};
    for (const d of dishes) {
      for (const h of d.hits) {
        const rule = h.split(":")[0] as string;
        hits[rule] = (hits[rule] ?? 0) + 1;
      }
      if (d.fail_reason) reasons[d.id] = d.fail_reason;
    }
    const result: FrozenMenu = {
      frozen: true,
      schema_version: SCHEMA_VERSION,
      lexicon_version: this.cl.lex.version,
      dishes: dishes.map(toFrozenDish),
      failed_count: failed,
      c5f_fired: c5fFired,
      banner: computeBanner(failed, dishes.length, c5fFired),
      diagnostics: { rule_hits: hits, fail_reasons: reasons },
    };
    this.frozenResult = deepFreeze(result);
    return this.frozenResult;
  }

  private orderedSlots(): DishSlot[] {
    return [...this.slots.values()].sort((a, b) => a.order - b.order);
  }
}

/** A second result for the same dish (e.g. a split-and-retry half) can only raise levels. */
function mergeRaiseOnly(prev: WorkDish, next: WorkDish): WorkDish {
  const base = next.analysis_failed && !prev.analysis_failed ? prev : next;
  const other = base === next ? prev : next;
  for (const k of ALLERGEN_KEYS) {
    const o = other.flags[k];
    const b = base.flags[k];
    if (LEVEL_SEVERITY[o.level] > LEVEL_SEVERITY[b.level]) base.flags[k] = { ...o };
  }
  const df: DeepFried[] = ["no", "unclear", "yes"];
  if (df.indexOf(other.deep_fried) > df.indexOf(base.deep_fried)) base.deep_fried = other.deep_fried;
  return base;
}

function toFrozenDish(w: WorkDish): FrozenDish {
  const dish: EnrichedDish = {
    ...w.base,
    name_translated: w.name_translated,
    explanation: w.explanation,
    likely_ingredients: w.likely_ingredients.map((i) => ({ ...i })),
    allergens: ALLERGEN_KEYS.map((k) => ({ allergen: k, level: w.flags[k].level, evidence: w.flags[k].evidence })),
    diets: { ...w.diets },
    diet_notes: w.diet_notes,
    calories: w.calories === null ? null : { ...w.calories },
    spice_level: w.spice_level,
    deep_fried: w.deep_fried,
    menu_claims: [...w.menu_claims],
    ...(w.analysis_failed ? { analysis_failed: true } : {}),
  };
  return { dish, section_id: w.section_id, section_name: w.section_name, menu_order: w.order, c5f_received: w.c5f_received };
}
