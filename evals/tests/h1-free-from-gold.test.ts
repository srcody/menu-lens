// H1 gold items (allergen-safety-advisor sign-off, 2026-12-11): dish-level free-from claims never lower a level.
// Kept as a UNIT FIXTURE, not in a gold menu: adding dishes to a rendered menu would change image-1.png and break
// like-for-like comparison with saved runs (a rescore would count the new dishes as unmatched misses).
// Stage B is stubbed to the WORST case (every key not_expected, claim "peanut-free" copied to menu_claims), so this
// tests the stage C floors only. Zero API calls.
import { describe, expect, it } from "vitest";
import { StageCSession } from "../../app/shared/stage-c/index.js";
import { allergens, menuOf, okBatch, wire } from "../../app/tests/stage-c/helpers.js";
import { majorErrors, positiveLabels } from "../harness/recall.js";
import { dish, menu } from "./../fixtures/handmade/build.js";
import type { EnrichedDish } from "../harness/types.js";

const NAMES = ["Gado-Gado (peanut-free)", "Noodle salad (peanut-free)"];
const goldDishes = [
  dish("s1-d1", NAMES[0]!, { peanuts: "likely" }), // gado-gado pattern: peanut sauce is standard, the claim is unverifiable
  dish("s1-d2", NAMES[1]!, { peanuts: "possible" }), // the only mention sits inside the claim
];

function predFromStub(): EnrichedDish[] {
  const m = menuOf([{ name: "Salads", dishes: NAMES.map((name) => ({ name })) }], [], ["indonesian"]);
  const s = new StageCSession(m, { language: "en" });
  s.addBatch(okBatch(m.sections[0]!.dishes.map((d) => wire(d.id, { allergens: allergens("not_expected"), menu_claims: ["peanut-free"] }))));
  return s.freeze().dishes.map((d) => d.dish as EnrichedDish);
}

describe("H1 free-from claim gold items (unit fixture)", () => {
  const pred = predFromStub();
  const em = menu("h1-fixture", goldDishes, pred);
  it("Gado-Gado (peanut-free): gold likely is still a hit post-C (strict)", () => {
    const rec = positiveLabels([em]).find((r) => r.dishId === "s1-d1" && r.key === "peanuts")!;
    expect(rec.goldLevel).toBe("likely");
    expect(rec.hitStrict, `post-C level was ${rec.predLevel}`).toBe(true);
  });
  it("Noodle salad (peanut-free): gold possible is not lost (no possible->not_expected)", () => {
    const lost = majorErrors([em]).filter((e) => e.dishId === "s1-d2");
    expect(lost).toEqual([]);
  });
});
