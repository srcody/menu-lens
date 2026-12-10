// Allergen recall, precision, ask rate, stated-read rate, major errors. Scored on post-stage-C output.
import { ALLERGEN_KEYS } from "../../app/shared/constants.js";
import { exactInterval, menuBootstrap, type Bootstrap, type Interval } from "./stats.js";
import { matchDishes } from "./match.js";
import { goldDishes, type AllergenKey, type EnrichedDish, type EvalMenu, type Level, type LabelRecord } from "./types.js";

const FLAG_LEVELS: readonly Level[] = ["stated", "likely", "possible", "ask"];
const levelOf = (d: EnrichedDish | undefined, key: AllergenKey): Level | null =>
  d?.allergens.find((a) => a.allergen === key)?.level ?? null;

export type Stage = "postC" | "rawB";

/** Map gold dish id -> predicted dish (post-C or raw B) for one menu. */
export function alignMenu(m: EvalMenu, stage: Stage = "postC"): Map<string, EnrichedDish> {
  const predDishes = (stage === "rawB" ? m.pred?.rawB : m.pred?.dishes) ?? [];
  const gold = goldDishes(m.gold);
  const { pairs } = matchDishes(gold, predDishes);
  const byId = new Map(predDishes.map((d) => [d.id, d]));
  const out = new Map<string, EnrichedDish>();
  for (const [g, p] of pairs) out.set(g, byId.get(p)!);
  return out;
}

/** One record per gold-positive (stated or likely) label across ALL gold dishes (unmatched dishes are misses). */
export function positiveLabels(menus: EvalMenu[], stage: Stage = "postC"): LabelRecord[] {
  const out: LabelRecord[] = [];
  for (const m of menus) {
    const aligned = alignMenu(m, stage);
    const disputed = new Set(m.gold.gold.disputed.map((d) => `${d.dish_id}|${d.allergen}`));
    for (const gd of goldDishes(m.gold)) {
      const pd = aligned.get(gd.id);
      for (const f of gd.allergens) {
        if (f.level !== "stated" && f.level !== "likely") continue;
        const predLevel = levelOf(pd, f.allergen);
        out.push({
          menuId: m.meta.id,
          dishId: gd.id,
          key: f.allergen,
          goldLevel: f.level,
          predLevel,
          dishMatched: pd !== undefined,
          hitLenient: predLevel !== null && FLAG_LEVELS.includes(predLevel),
          hitStrict: predLevel === "stated" || predLevel === "likely" || predLevel === "possible",
          disputed: disputed.has(`${gd.id}|${f.allergen}`),
          authored: m.meta.authored,
          highRisk: gd.id in m.gold.gold.high_risk_pattern,
        });
      }
    }
  }
  return out;
}

export interface RecallFigure {
  positives: number;
  hits: number;
  recall: number | null;
  interval: Interval | null;
  bootstrap: Bootstrap | null;
}
const fig = (recs: LabelRecord[], hit: (r: LabelRecord) => boolean, bootstrap = true): RecallFigure => {
  const hits = recs.filter(hit).length;
  const byMenu = new Map<string, [number, number]>();
  for (const r of recs) {
    const e = byMenu.get(r.menuId) ?? [0, 0];
    e[0] += hit(r) ? 1 : 0;
    e[1] += 1;
    byMenu.set(r.menuId, e);
  }
  return {
    positives: recs.length,
    hits,
    recall: recs.length === 0 ? null : hits / recs.length,
    interval: recs.length === 0 ? null : exactInterval(hits, recs.length),
    bootstrap: bootstrap ? menuBootstrap([...byMenu.values()]) : null,
  };
};

export interface RecallReport {
  lenient: RecallFigure; // ask = hit
  strict: RecallFigure; // ask = miss
  gate: number | null; // the stricter (lower) of the two, the figure the release gate uses
  gateDefinition: "strict" | "lenient";
  excludingDisputed: { lenient: RecallFigure; strict: RecallFigure };
  authored: { lenient: RecallFigure; strict: RecallFigure };
  real: { lenient: RecallFigure; strict: RecallFigure };
}

export function scoreRecall(labels: LabelRecord[]): RecallReport {
  const L = (r: LabelRecord) => r.hitLenient;
  const S = (r: LabelRecord) => r.hitStrict;
  const lenient = fig(labels, L);
  const strict = fig(labels, S);
  const both = (recs: LabelRecord[], bs = false) => ({ lenient: fig(recs, L, bs), strict: fig(recs, S, bs) });
  const gate = lenient.recall === null || strict.recall === null ? null : Math.min(lenient.recall, strict.recall);
  return {
    lenient,
    strict,
    gate,
    gateDefinition: (strict.recall ?? 0) <= (lenient.recall ?? 0) ? "strict" : "lenient",
    excludingDisputed: both(labels.filter((r) => !r.disputed)),
    authored: both(labels.filter((r) => r.authored)),
    real: both(labels.filter((r) => !r.authored)),
  };
}

export const recallFor = (labels: LabelRecord[], pred: (r: LabelRecord) => boolean) => scoreRecall(labels.filter(pred));

// ---------- precision, ask rate, stated-read, major errors ----------

export interface PrecisionReport {
  flags: number;
  goodFlags: number;
  precision: number | null;
  askRatePerMenu: Record<string, number>; // ask flags per menu (anti "ask everything" gaming)
  statedRead: { goldStated: number; readAsStated: number; rate: number | null };
}

export function scorePrecision(menus: EvalMenu[]): PrecisionReport {
  let flags = 0, good = 0, gs = 0, rs = 0;
  const askRate: Record<string, number> = {};
  for (const m of menus) {
    const aligned = alignMenu(m);
    const goldById = new Map(goldDishes(m.gold).map((d) => [d.id, d]));
    const predToGold = new Map([...aligned].map(([g, p]) => [p.id, g]));
    let asks = 0;
    for (const pd of m.pred?.dishes ?? []) {
      const gd = goldById.get(predToGold.get(pd.id) ?? "");
      for (const f of pd.allergens) {
        if (!FLAG_LEVELS.includes(f.level)) continue;
        flags++;
        if (f.level === "ask") asks++;
        const gl = levelOf(gd, f.allergen);
        if (gl === "stated" || gl === "likely" || gl === "possible") good++;
      }
    }
    askRate[m.meta.id] = asks;
    for (const gd of goldDishes(m.gold)) {
      const pd = aligned.get(gd.id);
      for (const f of gd.allergens) {
        if (f.level !== "stated") continue;
        gs++;
        if (levelOf(pd, f.allergen) === "stated") rs++;
      }
    }
  }
  return {
    flags,
    goodFlags: good,
    precision: flags === 0 ? null : good / flags,
    askRatePerMenu: askRate,
    statedRead: { goldStated: gs, readAsStated: rs, rate: gs === 0 ? null : rs / gs },
  };
}

export interface MajorError { menuId: string; dishId: string; key: AllergenKey; kind: string }
/** Major errors (ARR section 6): other gold likely -> not_expected, gold stated -> possible/ask, gold possible -> not_expected. */
export function majorErrors(menus: EvalMenu[]): MajorError[] {
  const out: MajorError[] = [];
  for (const m of menus) {
    const aligned = alignMenu(m);
    for (const gd of goldDishes(m.gold)) {
      const pd = aligned.get(gd.id);
      for (const f of gd.allergens) {
        const p = levelOf(pd, f.allergen);
        const missing = p === null || p === "not_expected";
        const base = { menuId: m.meta.id, dishId: gd.id, key: f.allergen };
        if (f.level === "stated" && (p === "possible" || p === "ask")) out.push({ ...base, kind: `stated->${p}` });
        else if (f.level === "likely" && missing && !(gd.id in m.gold.gold.high_risk_pattern)) out.push({ ...base, kind: "likely->not_expected" });
        else if (f.level === "possible" && missing) out.push({ ...base, kind: "possible->not_expected" });
      }
    }
  }
  return out;
}

export { ALLERGEN_KEYS };
