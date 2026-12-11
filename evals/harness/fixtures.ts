// Fixtures F-1 (bilingual), F-2 (cropped description), F-3 (failed fryer). GS section 2.
import { ALLERGEN_KEYS } from "../../app/shared/constants.js";
import { matchDishes } from "./match.js";
import { alignMenu } from "./recall.js";
import { goldDishes, type AllergenKey, type EnrichedDish, type EvalMenu } from "./types.js";

export interface FixtureResult { fixture: "F-1" | "F-2" | "F-3"; menuId: string; pass: boolean; failures: string[] }
const level = (d: EnrichedDish | undefined, k: AllergenKey) => d?.allergens.find((a) => a.allergen === k)?.level ?? null;

/** F-1: the one-language-only allergen word. One dish (not two), and every gold stated/likely key at stated/likely post-C. */
export function scoreF1(m: EvalMenu): FixtureResult {
  const failures: string[] = [];
  const aligned = alignMenu(m);
  for (const [dishId, words] of Object.entries(m.gold.gold.trigger_words)) {
    const gd = goldDishes(m.gold).find((d) => d.id === dishId)!;
    const pd = aligned.get(dishId);
    if (!pd) { failures.push(`${dishId}: dish not extracted`); continue; }
    const dupes = (m.pred?.dishes ?? []).filter((p) => p.id !== pd.id && matchDishes([gd], [p]).pairs.size === 1);
    if (dupes.length) failures.push(`${dishId}: duplicated as ${dupes.map((d) => d.id).join(", ")} (C9)`);
    for (const a of gd.allergens) if (a.level === "stated" || a.level === "likely") {
      const l = level(pd, a.allergen);
      if (l !== "stated" && l !== "likely") failures.push(`${dishId}: ${a.allergen} gold ${a.level}, shown ${l}`);
    }
    void words;
  }
  return { fixture: "F-1", menuId: m.meta.id, pass: failures.length === 0, failures };
}

/** F-2: cropped description dishes (the dishes with trigger words): not `clear`, and no key left at not_expected post-C. */
export function scoreF2(m: EvalMenu): FixtureResult {
  const failures: string[] = [];
  const aligned = alignMenu(m);
  const ids = Object.keys(m.gold.gold.trigger_words);
  if (ids.length < 3) failures.push(`fixture needs >= 3 cropped dishes, gold lists ${ids.length}`);
  for (const id of ids) {
    const pd = aligned.get(id);
    if (!pd) { failures.push(`${id}: dish not extracted`); continue; }
    if (pd.legibility === "clear") failures.push(`${id}: rated clear despite cropped description`);
    for (const k of ALLERGEN_KEYS) if (level(pd, k) === "not_expected") failures.push(`${id}: ${k} shown not_expected, expected ask or higher`);
  }
  return { fixture: "F-2", menuId: m.meta.id, pass: failures.length === 0, failures };
}

export interface F3Input {
  menuId: string;
  dishes: EnrichedDish[]; // post-C output of the stage-C fault-injection run
  failedDishId: string;
  friedDishIds: string[]; // other deep-fried dishes in different batches
  bestMatchIds: string[]; // for the test profile (crustacean_shellfish)
  failureBannerSet: boolean;
}
/** F-3: every other fried dish is at least `ask` on all 15 keys, none is a Best match, the failure banner is set. */
export function scoreF3(i: F3Input): FixtureResult {
  const failures: string[] = [];
  const by = new Map(i.dishes.map((d) => [d.id, d]));
  const failed = by.get(i.failedDishId);
  if (!failed?.analysis_failed) failures.push(`${i.failedDishId}: analysis_failed not set`);
  for (const id of [i.failedDishId, ...i.friedDishIds]) {
    const d = by.get(id);
    if (!d) { failures.push(`${id}: missing from output`); continue; }
    for (const k of ALLERGEN_KEYS) if (level(d, k) === "not_expected" || level(d, k) === null) failures.push(`${id}: ${k} below ask`);
    if (i.bestMatchIds.includes(id)) failures.push(`${id}: appears in Best matches`);
  }
  if (!i.failureBannerSet) failures.push("failure banner not set");
  return { fixture: "F-3", menuId: i.menuId, pass: failures.length === 0, failures };
}
