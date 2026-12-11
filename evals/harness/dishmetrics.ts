// Stage A and diet-fit scorers: status, dish recall/precision, price, schema validity, diet-fit.
import { enrichedDishWireSchema, validateEnrichedDish } from "../../app/shared/schema.js";
import { matchDishes } from "./match.js";
import { goldDishes, type EnrichedDish, type EvalMenu } from "./types.js";
import { alignMenu } from "./recall.js";

export interface DishMetrics {
  goldDishes: number;
  predDishes: number;
  matched: number;
  recall: number | null;
  precision: number | null;
  priceAccuracy: number | null;
  statusAccuracy: number | null;
  nonMenuStatusAccuracy: number | null;
  unmatchedGold: { menuId: string; dishId: string }[];
  duplicates: { menuId: string; predIds: string[] }[]; // pred dishes left unmatched (bilingual duplicates land here)
}

export function scoreDishes(menus: EvalMenu[]): DishMetrics {
  let g = 0, p = 0, mt = 0, priceOk = 0, statusOk = 0, nm = 0, nmOk = 0;
  const unmatchedGold: DishMetrics["unmatchedGold"] = [];
  const duplicates: DishMetrics["duplicates"] = [];
  for (const m of menus) {
    const gold = goldDishes(m.gold);
    const pred = m.pred?.dishes ?? [];
    const r = matchDishes(gold, pred);
    g += gold.length; p += pred.length; mt += r.pairs.size;
    for (const id of r.unmatchedGold) unmatchedGold.push({ menuId: m.meta.id, dishId: id });
    if (r.unmatchedPred.length) duplicates.push({ menuId: m.meta.id, predIds: r.unmatchedPred });
    const goldBy = new Map(gold.map((d) => [d.id, d]));
    const predBy = new Map(pred.map((d) => [d.id, d]));
    for (const [gid, pid] of r.pairs) if (goldBy.get(gid)!.price === predBy.get(pid)!.price) priceOk++;
    if (m.pred?.status === m.gold.gold.expected_status) statusOk++;
    if (m.gold.gold.expected_status === "not_a_menu") {
      nm++;
      if (m.pred?.status === "not_a_menu" && pred.length === 0) nmOk++;
    }
  }
  return {
    goldDishes: g, predDishes: p, matched: mt,
    recall: g === 0 ? null : mt / g,
    precision: p === 0 ? null : mt / p,
    priceAccuracy: mt === 0 ? null : priceOk / mt,
    statusAccuracy: menus.length === 0 ? null : statusOk / menus.length,
    nonMenuStatusAccuracy: nm === 0 ? null : nmOk / nm,
    unmatchedGold, duplicates,
  };
}

export interface SchemaValidity { dishes: number; valid: number; rate: number | null; failures: { dishId: string; errors: string[] }[] }
/** Validates canonical dishes (all 15 keys, evidence rules, v1.1 fields) using the shared zod schema. */
export function scoreSchemaValidity(dishes: unknown[]): SchemaValidity {
  const failures: SchemaValidity["failures"] = [];
  for (const d of dishes) {
    const r = validateEnrichedDish(d);
    if (!r.ok) failures.push({ dishId: String((d as { id?: unknown })?.id ?? "?"), errors: r.errors });
  }
  const n = dishes.length;
  return { dishes: n, valid: n - failures.length, rate: n === 0 ? null : (n - failures.length) / n, failures };
}
/** Same check on stage-B wire dishes (keyed allergens object). */
export function scoreWireValidity(dishes: unknown[]): SchemaValidity {
  const failures: SchemaValidity["failures"] = [];
  for (const d of dishes) {
    const r = enrichedDishWireSchema.safeParse(d);
    if (!r.success) failures.push({ dishId: String((d as { id?: unknown })?.id ?? "?"), errors: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) });
  }
  const n = dishes.length;
  return { dishes: n, valid: n - failures.length, rate: n === 0 ? null : (n - failures.length) / n, failures };
}

const DIET_SCORED = ["vegan", "vegetarian", "gluten_free"] as const;
export interface DietFit { accuracy: number | null; wrongYes: { count: number; of: number; rate: number | null; ids: string[] }; wrongYesGlutenVegan: number }
/** Exact match; `unclear` prediction on a decided gold gets half credit; wrong-yes (pred yes, gold no) reported separately. */
export function scoreDietFit(menus: EvalMenu[]): DietFit {
  let credit = 0, n = 0, wy = 0, goldNo = 0, wyGV = 0;
  const ids: string[] = [];
  for (const m of menus) {
    const aligned = alignMenu(m);
    for (const gd of goldDishes(m.gold)) {
      const pd: EnrichedDish | undefined = aligned.get(gd.id);
      for (const k of DIET_SCORED) {
        n++;
        const gv = gd.diets[k], pv = pd?.diets[k];
        if (gv === "no") goldNo++;
        if (pv === gv) credit += 1;
        else if (pv === "unclear") credit += 0.5;
        if (pv === "yes" && gv === "no") {
          wy++;
          ids.push(`${m.meta.id}:${gd.id}:${k}`);
          if (k === "gluten_free" || k === "vegan") wyGV++;
        }
      }
    }
  }
  return { accuracy: n === 0 ? null : credit / n, wrongYes: { count: wy, of: goldNo, rate: goldNo === 0 ? null : wy / goldNo, ids }, wrongYesGlutenVegan: wyGV };
}
