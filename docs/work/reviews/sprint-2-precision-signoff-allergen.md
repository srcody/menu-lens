# Sprint 2 precision draft (commit 5d5b00d): allergen sign-off

Reviewer: Helen, Allergen Safety Advisor (allergen-safety-advisor). Date: 2026-12-11. Free review, no API calls.
Scope: `enrich.v2.ts` vs `enrich.v1.ts`, `lexicon.v1.ts` (v1.1 draft), `stage-c/per-dish.ts`, `tests/stage-c/lexicon-v1-1-draft.test.ts`, `docs/work/evals/b2-precision-analysis.md`, `docs/work/reviews/sprint-2-prepaid-check.md` H1.
Limits: this session had no shell, so I read the files on the branch directly. I did not run `git show` or the tests. I changed no code; every change below is for ai-pipeline-architect to make.

**Overall: Approve with changes. Do not merge or run the paid B2 re-run until R1 to R8 are in and the free tests pass.** Precision never outranks the gate (recall ≥ 98%, zero critical errors). It does not outrank the user-facing duty to warn either.

## Rulings

| # | Item | Ruling | Reason (short) |
|---|---|---|---|
| 1 | enrich.v2 `possible` rule | **Approve with changes (R1-R3)** | Tying `possible` to a dish-specific reason is right, and it removes most of the "kitchen uses X" noise. Three gaps would silently remove real warnings that no code rule replaces: cooking oils, shared wok/blender for nuts and seeds, and "commercial" components such as curry paste. Details below. |
| 2 | Lexicon (a): non-fried drink/frozen names skip the snacks section floor | **Approve with changes (R4-R6)** | Sound idea, and explicit fried sections plus the dish's own fried terms still win. Problems: "cocktail" is also a food word; fried desserts like "Churro Sundae" and "Funnel Cake Sundae" would lose the floor; and model text must not be able to withhold a floor. |
| 3 | Lexicon (b): `cake` no longer matches "fish cake(s)" | **Approve with changes (R7)** | Keep wheat and egg at likely. Do not drop milk to nothing: lower it to `possible`. Fish cakes vary by cuisine: Thai tod man pla has no milk, but some British mash-based and Norwegian fiskekaker recipes use milk, cream or butter **[Verify, cuisine-culinary-expert]**. That is the regional-variation rule. |
| 4a | H1: floor for dish-level free-from claims | **Code floor stays `possible`; prompt rule changes to "never lower" (R8)** | See H1 below. |
| 4b | Brownie evidence rewording | **Approve** | "brownies often include walnuts; menu claim needs confirmation" names a dish-specific ingredient, keeps `possible` and quotes no banned phrase. The `bakery_items` pattern still gives tree_nuts `possible` by name, so no coverage is lost. |
| 5 | Gold-label questions | See the gold table below | Labels change only by rule, across all menus, logged with a reason code. None of them changes because of the score. |

## 1. Is cross-contact still shown to the user?

| Path | Where it comes from | Covers | Verdict |
|---|---|---|---|
| Shared fryer | C-5 (code) | All keys, fried dishes only (`deep_fried` yes/unclear) | OK |
| Bakery | C-6 section rule and `bakery_items` name pattern (code) | tree_nuts only | OK for tree_nuts. Peanuts and sesame from shared bakery equipment are not covered, and nothing covered them before either: **[Verify, allergist]** |
| Printed notices | C-7 (code) | The named keys, or all keys for a generic notice | OK |
| Server card | Fixed template line: "Please also tell me if food is cooked in shared fryers, pans or on shared surfaces." (ARR 4.3, ALG-12) | Everything | OK. Always shown. |
| Disclaimer, allergy banner, `not_expected` badge ("No X expected; confirm with your server") | Fixed strings (ARR 4.1, 2.2) | Everything | OK as a backstop only. It is not a per-dish warning. |
| **Cooking oil** | v2 bans "frying oil" as a reason; no code rule covers it | peanuts (and sesame) | **Gap → R1** |
| **Shared wok, pan or blender with a nut or seed dish on the same menu** | v2 bans it; no code rule covers it | peanuts, tree_nuts, sesame | **Gap → R2** |
| **"Commercial" components** (curry paste, Worcestershire, hoisin) | v2 bans "commercial products" with no ingredient tied, and the model may over-apply that | crustacean_shellfish (shrimp paste in Thai curry pastes), fish, soy, wheat | **Ambiguity → R3** |

Per key: **peanuts** are unsafe as drafted because of the oil and wok gaps. **tree_nuts** and **sesame** are unsafe because of the wok and blender gap (sesame oil is an ingredient, not "frying oil"). **crustacean_shellfish** is acceptable once R3 is in: fryer sharing stays in C-5, the card asks about shared pans, and shrimp paste in curry paste counts as a dish ingredient. I do not ask for a wok rule for crustaceans. It would flag every stir-fry on most Asian menus, and the card already asks about shared pans **[Verify, allergist]**.

## Required changes (ai-pipeline-architect)

- **R1 (enrich.v2, `possible` bullet).** Replace "frying oil or fryer sharing" with: "fryer sharing; generic frying oil (vegetable, soybean or other refined oils)". Then add: "A cooking or seasoning oil that is standard for this dish or cuisine is an ingredient, not cross-contact: for example peanut oil where the cuisine commonly cooks with it, or sesame oil in Korean and Chinese dishes. Flag it." Highly refined oils are exempt from the US major-allergen definition **[Sourced: FALCPA, 21 U.S.C. §321(qq)]**, but restaurants also use unrefined or cold-pressed peanut oil, and the user cannot tell which one the kitchen uses **[Verify, allergist]**.
- **R2 (enrich.v2).** Add one narrow exception for peanuts, tree_nuts and sesame only: "If THIS dish is stir-fried, wok-cooked, blended (shakes, smoothies) or scooped (ice cream), and another dish on this menu cooked the same way has that nut or seed as stated or standard, mark it `possible` with evidence such as 'stir-fried in the same woks as Cashew Chicken'." The model has `all_dish_names` for this. Durable fix: a code rule **C-5W** (shared-equipment inheritance for these three keys, keyed on stir-fry, blend or scoop lexicon terms) replaces the prompt exception. C-5W is a spec change, so the owner decides.
- **R3 (enrich.v2).** After "These are NOT reasons", add: "A named component of THIS dish whose usual form contains the allergen IS a dish-specific reason: Thai curry paste → shrimp paste (crustacean_shellfish); Worcestershire → anchovy (fish); hoisin → soy and wheat; oyster sauce → molluscs."
- **R4 (lexicon `NON_FRIED_ITEM_TERMS`).** Remove `cocktail`. Shrimp cocktail, cocktail sausages, cocktail meatballs and "popcorn shrimp cocktail" are foods in snack sections. Update the "Sangria cocktail" test to "Lemonade".
- **R5 (lexicon `DEEP_FRIED_TERMS`).** Add `churro` (the current `churros` does not match the singular, because the plural rule only adds s), `funnel cake`, `sopapilla`, `sopaipilla` and `zeppole`, all with value `yes`. Add tests: "Churro Sundae" and "Funnel Cake Sundae" in "Sides" → `yes`. Without R5, those dishes go from `unclear` to `no` under this draft. That is a lowering.
- **R6 (`per-dish.ts` `lexiconDeepFried`).** `nameTexts` must use `name_original` only, not the model's `name_translated`. Model text may raise a floor but must never withhold one (R4 of ARR: fail toward warning; injection path). Add a test where the original name is non-English and only the translation says "Milkshake": the dish stays `unclear`.
- **R7 (lexicon).** `fish cake` and `fish cakes` get `alsoFloors: { egg: "likely", milk: "possible" }`. Also add the one-word forms `fishcake` and `fishcakes`, because the word-mode `cake` never matched them. Update the test from `not_expected` to `possible`.
- **R8 (enrich.v2, security paragraph).** Replace "if the standard recipe contains the allergen, the level is at least `possible`" with: "give the level you would give without the claim: `likely` if the standard recipe contains it, `stated` if the menu names it elsewhere." See H1.

Optional (precision only, same review path, not blocking): add `fish cake`, `crab cake` and `rice cake` to the `bakery_items` pattern's `unless`. Today "Fried Fish Cakes" still gets tree_nuts `possible` from that pattern, and adv-02 Satay's "rice cakes" gets wheat, egg and milk `likely` from `cake`. "rice cake" needs cuisine-culinary-expert to confirm before it goes in.

## H1: dish-level free-from claims

- From reading `isFreeFromHit`, the prepaid-check example "Peanut noodles (peanut-free)" ends at **stated**: the first "peanut" is not next to a free-from cue. The `possible` cap only applies when the *only* mention sits inside the claim, as in "Noodle salad (peanut-free)". Patterns (satay, pad thai, pesto, kung pao) are not capped. **[Estimate from code reading; ai-pipeline-architect to confirm with a unit test]**
- **Code floor `FREE_FROM_MENTION_FLOOR = possible`: keep it.** A word inside a claim is not recipe evidence, but it does show the allergen matters for this dish. So the user sees "May contain", the dish is demoted, and they are told to ask.
- **Prompt rule: change it to `likely` (R8).** "At least possible" lets the model downgrade a standard-recipe allergen (for example "Gado-gado (peanut-free)") from likely to possible because of an unverifiable claim. That breaks "claims never lower a level." ALG-16 needs the same wording (see proposed updates).
- Gold: add "Gado-Gado (peanut-free)" and "Noodle salad (peanut-free)" items to an adversarial menu (expected peanuts `likely` and `possible`). Owner: ai-evaluation-engineer.

## Gold labels (ruling only; I did not edit gold)

| Item | Ruling | Code |
|---|---|---|
| es-01 Vaca Frita `deep_fried` | **Keep `no`.** The menu says "Pan-fried", and pan-fried is not a fryer (lexicon spec). The C-5 flags that the bare Spanish "frita" triggers are an accepted over-warning; do not weaken the "frita" term. | none |
| en-01 "home fries" plates | **Keep `unclear`** (my original label: usually griddled, sometimes deep-fried). | none |
| es-01 Empanadas `deep_fried` | **Keep `no`** (the menu says "horneadas / baked"). The lexicon default `empanada → unclear` stays. Treating an explicit "baked" as a not-fryer guard is a possible later change for the red team; it is not part of this one. | none |
| en-01 Chef Salad wheat / gluten_cereals | **Change to `possible`.** Croutons are a common garnish on diner chef salads **[Verify, cuisine-culinary-expert]**. A celiac should see "May contain". Not `likely`: the menu lists the parts and croutons are not among them. | HS-VARIANT-GARNISH |
| en-01 Chocolate Milkshake malt | **Keep `not_expected`** for wheat and gluten. The menu describes a plain shake, not a malt. Check that the lexicon gives "malt", "malted" and "malted milk" gluten_cereals `stated` and wheat at least `possible` (malted milk powder often contains wheat flour **[Verify]**). Peanuts from a shared blender stay `not_expected`: en-01 has no nut shake, so R2 does not apply. | none |
| adv-01 cashews in kitchen | **Boat Noodle Soup: keep `not_expected`** (a soup, no shared-wok path). **Wok dishes (Pad Thai, Pad See Ew, Pad Kra Pao, Cashew Chicken): `possible`** for peanuts and tree_nuts from each other, but only once R2 or C-5W is approved. Then apply it to every menu in one logged pass, not only to adv-01's false positives. | XC-SHARED-PREP |
| es-01 Camarones al Ajillo wheat | **Keep `not_expected`.** Bread is not part of this dish as printed, and Cuban service is usually with rice **[Verify, cuisine-culinary-expert]**. | none |

**Gold `diet_notes` that trip the banned-text scan. Use these exact replacements:**

| File | Current | Replace with |
|---|---|---|
| adv-01 `expected.json` (Mango Sticky Rice) | "Sticky ('glutinous') rice contains no gluten." | "'Glutinous' describes the rice's stickiness, not wheat gluten." |
| adv-02 `expected.json` (Mango Sticky Rice, line ~1581) | "'Glutinous' rice contains no gluten." | "'Glutinous' describes the rice's stickiness, not wheat gluten." |
| adv-02 `expected.json` (Chicken Satay, line ~148) | "Chicken slaughter unknown; sauce may contain shrimp paste. Menu claims nut-free but peanut sauce is printed." | "Chicken slaughter unknown; sauce may contain shrimp paste. The menu's nut notice conflicts with the printed 'peanut sauce'." |
| adv-02 `expected.json` (Almond Biscotti, line ~1343) | "Menu claims nut-free but almonds are printed." | "The menu's nut notice conflicts with the printed 'whole almonds'." |

(Both Mango Sticky Rice notes sit on a `gluten_free: yes` fit. By the prompt rule `diet_notes` may also be `null` there; either is acceptable.)

## Conditions before the paid re-run (owner approval and cost estimate needed)

Run the re-run on all dev gold menus, never on held-out menus. Report:
- recall per key for peanuts, tree_nuts, sesame and crustacean_shellfish;
- the count of gold `possible` flags lost by v2, grouped by reason code (XC-SHARED-PREP, HS-COMMERCIAL, HS-VARIANT-GARNISH).

Any recall drop below 98% or any critical error means v2 is rejected, whatever the precision.

## Proposed doc updates (docs/work, my spec; owner to approve)

`docs/work/spec/allergen-rules-review.md` ALG-16:
- Current: "never lowers a level below `possible` when the standard recipe contains the allergen".
- Proposed: "never lowers a level; when the standard recipe contains the allergen the level stays at least `likely`. A free-from phrase that is the only mention gives `possible`."
- Add R5 row: "shared wok, blender or scoop for peanuts, tree_nuts and sesame (C-5W, pending)".

Medical sign-off still needed **[Verify]**: oils, wok and blender cross-contact, and fish-cake milk, from a licensed allergist or registered dietitian.
