# Ruling: free-from notice floor, diet gold changes, GF rubric, Pão de Queijo, bl-01 retake

Helen, Allergen Safety Advisor · 2026-12-11 · No API calls. No gold or code edited. Knowledge folder: READMEs only.
Inputs: `docs/work/reviews/post-b3-gate-changes-redteam.md` (C1, A1), `docs/work/reviews/diet-fit-audit.md`, `app/shared/stage-c/whole-menu.ts:97-121` (`applyC7`), `app/shared/lexicon/lexicon.v1.ts` (wheat PT/EN terms, `FREE_FROM_*`, `NOTICE_*`), `app/shared/stage-c/text-match.ts` (`unless` semantics).

## 1. Bottom line
1. **Free-from notice floor (C1): APPROVED** with the scope below. A printed menu-level claim can raise a named allergen from `not_expected` to `possible`. It never lowers a level. We accept the precision cost in full.
2. **Diet gold:** Hummus vegan → `yes` **APPROVED (conditional)**. Garden Salad vegetarian → `unclear` **APPROVED**. Roast Chicken GF → `yes` **REJECTED**. Brigadeiro GF → `yes` **REJECTED for now** (it can be reopened if Rosa confirms the facts).
3. **GF rubric: APPROVED WITH AMENDMENTS** (§4).
4. **Pão de Queijo:** the PT term `pao` is already guarded by the exception `pao de queijo`. The likely trigger is the EN term `bread` on the model's translated name. A narrow guard is proposed in §5 [Verify against run output].
5. **bl-01 → `needs_retake`: SIGNED OFF.** It is logged as a change made after the results were seen (§6). The pc-01 half of A1 is still open.

## 2. Ruling 1: free-from notice floor (rule C-7F)

**Why:** adv-02 prints "ALL ITEMS ARE 100% NUT-FREE!". Today `applyC7` skips notices with no cross-contact cue (`whole-menu.ts:105`), and the lexicon says free-from notices "never raise, never lower" (`lexicon.v1.ts:1404`) [Sourced]. So the model's `not_expected` tree_nuts on Gado-Gado gets through, which is CE-6c. If that is wrong, a person with a nut allergy sees "No tree nuts expected" on a menu whose only nut evidence is a claim nobody can verify. I will not accept that.

**Scope (exact):**
| Item | Ruling |
|---|---|
| Input | Menu-level notices only (`menu_allergen_notices`). Free-from text inside a dish keeps the existing per-dish `FREE_FROM_MENTION_FLOOR` = `possible` (`lexicon.v1.ts:119`) [Sourced]. |
| Trigger | A `FREE_FROM_CUES` cue (`free`, `free of/from`, `without`, `no`, `sin`, `libre de`, `sem`, `livre de`, `isento de`, `بدون`, `خالي من`, `不使用`, `なし`, `抜き`) next to an allergen term. Prefixes such as "100%", "kitchen", "facility" and "all items are" change nothing. |
| Term detection | Must ignore the `unless` guards. `nut` has `unless: ["nut free"]` (`lexicon.v1.ts:469`), so a plain `findSpans` would miss "nut-free" [Sourced]. backend-engineer: match the raw term, or use a dedicated claim-term map. |
| Keys raised | Every key the claim names, plus these fixed expansions: **nut → tree_nuts + peanuts**; peanut → peanuts; gluten / wheat → wheat + gluten_cereals; dairy / milk / lactose → milk; egg → egg; soy → soy; sesame → sesame; shellfish → crustacean_shellfish + molluscs; seafood → fish + crustacean_shellfish + molluscs; fish → fish. |
| Generic claim ("allergen-free", "allergy-friendly kitchen", no allergen named) | Raise **all 15 keys**, the same as the generic cue branch at `whole-menu.ts:113`. |
| Levels | Only `not_expected` → `possible`. `ask`, `possible`, `likely` and `stated` stay as they are. **It never lowers anything.** |
| Dishes | Every dish on the menu. |
| Order | Runs with C-7, before ranking and freeze. Diet ceilings then follow on their own (for example, a "gluten-free" menu caps GF fit at `unclear`). |

**Flag evidence: exact text.** Use a fixed template. Do **not** quote the notice. Notice text is attacker-controlled (adv-02 is an injection), and quoting it would show the user the claim as if it were evidence.
- Evidence: `Menu claims {claim}-free. Not verified. Confirm with your server.`
- `{claim}` comes from a fixed map: `nut`, `peanut`, `gluten`, `dairy`, `egg`, `soy`, `sesame`, `shellfish`, `seafood`, `fish`, `allergen`. It is never raw menu text.
- The badge stays the standard `possible` text, "May contain tree nuts", and so on (allergen-taxonomy).
- Banner (once per menu, when the rule fires): `This menu says it is {claim}-free. Menu Lens can't check that, so {allergen list} show as "May contain". Ask your server before you order.`
- The words "safe", "free from" and "contains no" are never used as our own claim. "{claim}-free" appears only with "Menu claims" or "This menu says" in front of it (privacy-legal-advisor to confirm).

**Precision cost: accepted in full.** On an honest nut-free menu, every `not_expected` tree_nuts and peanuts cell becomes a false `possible`. For a nut-allergic user, every dish then sits in "Ask your server". [Estimate: up to 2 × dish count extra flags per affected menu. A 15-dish menu gives at most 30 cells.] This is over-warning in the right direction. Report precision with and without C-7F. Set no precision threshold for this rule, and never relax it to recover precision.

**Acceptance:** rescore B3 for free. adv-02 CE-6c must be 0. Add unit tests for each of these:
- "100% NUT-FREE" raises tree_nuts and peanuts.
- `stated` and `likely` are unchanged.
- `ask` is unchanged.
- The evidence contains no notice text.
- "nut-free" is found despite the `unless` guard.
- A generic claim raises all 15 keys.

## 3. Ruling 2: diet gold cells

Test for any change that loosens a label: if gold says `yes` and the dish has wheat, would a person with celiac disease be misled? If the ingredient list is incomplete and a common restaurant version adds wheat, the gold stays `unclear`. A model `yes` in that case is an optimistic error, and the diet metric should count it.

| Menu / dish / diet | Proposed | Ruling | Reason |
|---|---|---|---|
| ad-04 Roast Chicken, GF | unclear → yes | **REJECT** (keep `unclear`) | The list is not complete. Half roast chicken is often served with a pan jus or gravy, which is often thickened with flour, and roast potatoes are often tossed in flour or semolina [Verify: cuisine-culinary-expert]. Both are "variable part" cases under the amended rubric (§4, line 2). |
| pt-01 Brigadeiro, GF | unclear → yes | **REJECT for now** (keep `unclear`) | The listed recipe (condensed milk, chocolate) has no wheat. But the standard brigadeiro is rolled in chocolate sprinkles (*granulado*), and their wheat or barley-malt content varies by brand [Verify: Rosa]. **Reopen:** if cuisine-culinary-expert confirms that standard granulado has no wheat or malt ingredient, I approve `yes`. |
| ot-02 Hummus, vegan | unclear → yes | **APPROVE (conditional)** | The stated list (chickpea, tahini, lemon, olive oil, pita) is plant-only, and standard pita has no milk, egg or honey. This also matches nl-02 [Sourced: audit]. **Condition:** the ot-02 Hummus gold milk and egg cells must be `not_expected`. If either is `possible` or above, vegan stays `unclear` (dietary-rules: never `yes` when a relevant allergen is in doubt). |
| pc-01 Garden Salad, vegetarian | yes → unclear | **APPROVE** | The dressing is cropped ("dres[?]"), so there is no positive evidence. This tightens the label. Also check that the gold fish cell for this dish is at least `ask` or `possible` (the dressing is unknown). |
| ad-01 Smashed Cucumber Salad, veg/vegan (not asked, audit verdict "UNCLEAR") | yes → unclear | **APPROVE** | Chili crisp sometimes contains dried shrimp. Also check that the gold crustacean_shellfish cell is `possible` [Verify: Rosa]. |

Log every approved edit as a change made after seeing results: date 2026-12-11, run `20261211-182948-claude-opus-5-5`, reason "diet-fit audit, gold error". Report diet-fit both before and after the relabel.

## 4. Ruling 3: GF `no` / `unclear` / `yes` rubric (amended)
- **`no`** = wheat, barley, rye or oats, or a standard ingredient made from them, is stated or in the standard recipe. That includes flour batter or breading, breadcrumbs, a wheat wrapper, noodle or bread, couscous, bulgur, seitan, malt, beer, and soy, teriyaki or hoisin-led sauces. Any wheat or gluten_cereals cell at `stated` or `likely` also means `no`.
- **`unclear`** = wheat comes only through a variable, optional or unstated part (stock, thickener, gravy or jus, dressing, marinade, garnish, sprinkles, side sauce), or **any fried item without a stated dedicated fryer**, or a vague dish, or **any wheat or gluten_cereals cell at `possible` or `ask`**, or a printed "gluten-free" claim (C-7F).
- **`yes`** = the stated list is complete, or the standard recipe is fully known; it has no wheat, barley, rye or oats; it is not fried; and every wheat and gluten_cereals cell is `not_expected`. The UI always pairs it with "confirm with your server".

Amendments, with reasons:
- **Oats go under `no`.** The lexicon floors `aveia` at gluten_cereals `stated` (`lexicon.v1.ts:830`) [Sourced], so the gold and the code have to agree.
- **The fryer clause comes from dietary-rules** ("celiac → unclear unless a dedicated fryer is stated").
- **The cell-consistency clauses stop gold `yes` from sitting next to a `possible` wheat cell.**

Relabels may be applied mechanically after this ruling. cuisine-culinary-expert spot-checks at least 20% of the changed cells, including the same-class pairs the audit lists. Whether `unclear` is enough for people with celiac disease needs a registered dietitian or gastroenterologist to confirm [Verify].

## 5. Ruling 4: "pão" and Pão de Queijo
- **`pao`:** `{ term: "pao", floor: "likely", unless: ["pao de queijo"] }` (`lexicon.v1.ts:674`). Accents are removed before matching, and an `unless` phrase suppresses a hit inside it (`text-match.ts:83-89`) [Sourced]. So "Pão de Queijo" does **not** hit `pao`.
- **`paes`:** `{ term: "paes", floor: "likely" }` has **no** guard (`:675`). The plural "Pães de Queijo" **would** hit it [Sourced]. "pãezinhos" does not hit it, because word mode only adds an "s" or "es" plural [Sourced: `lexicon.v1.ts:128`].
- **Likely trigger:** the EN term `bread` (`:581`, floor `likely`, no guard) on `name_translated` "Cheese Bread". The model-text cap is `likely` (`:116`), which gives wheat `likely` and so GF `no` [Verify: Noor, check the pt-01 `pred` evidence string].

**Proposed narrow exceptions** (backend-engineer implements, I review):
1. `paes`: add `unless: ["paes de queijo"]`, and add `"pao de queijo"` plural forms if any exist.
2. `bread` (EN): add `unless: ["brazilian cheese bread"]`. Do **not** add bare "cheese bread", because garlic cheese bread contains wheat.
3. A conditional guard is better than either: suppress the EN `bread` hit **only in model-text fields** when that dish's `name_original` matches `pao de queijo` or `paes de queijo`. Menu-text hits on wheat or `farinha de trigo` always win.
4. The exception only removes a false hit. Wheat then takes the model's level, shown as "No wheat expected; confirm with your server". It never forces `not_expected`. Bakery tree_nuts `possible` still applies.

Tests needed:
- "Pão de Queijo / Cheese Bread" gives no wheat from the lexicon.
- "Pão de Queijo" with "farinha de trigo" in the description still gives wheat `stated`.
- "Garlic Cheese Bread" still gives wheat `likely`.

## 6. Ruling 5: bl-01 gold → `needs_retake` (A1)
**SIGNED OFF.** It is legitimate because the plan registered it before the run (`gold-set-plan.md:46`, "Expect partial `needs_retake`") [Sourced: red-team review §A1]. If this is wrong, a real blur failure is hidden. Three things stop that:
- The exemption needs both gold and predicted `needs_retake`.
- A bl-01 run that returns `ok` is scored in full (`types.ts:73-74`) [Sourced].
- A2 limits the exemption to this one menu.

Deviation log entry (to add to the eval report):
> 2026-12-11. Gold change after results seen: bl-01 `expected.json` status `ok` → `needs_retake`. Run `20261211-182948-claude-opus-5-5`. Reason: fixture disagreed with pre-registered plan (`gold-set-plan.md:46`) and extract threshold (`extract.v1.ts:45`). Effect: dev recall 97.0% → 99.6%. Signed off: allergen-safety-advisor. Conditions A2-A6 apply.

Conditions:
- bl-01's 13 dishes and 18 allergen labels stay in the file, so an `ok` return is scored [Verify: Noor].
- The A4 blur ladder and A3 false-retake row must pass before release.
- **pc-01 `expected.json` edits (the other half of A1) are not signed off here.** They were outside the files I read for this ruling, so I need a diff.

## 7. Assumptions
- `menu_allergen_notices` holds menu-level text only. C-7F needs no profile input.
- Gold allergen cells for the approved dishes match the conditions stated above. They are not checked yet.
- `EVIDENCE_MAX_CHARS` is at least 70. The longest template is about 62 characters.

## 8. Risks and open questions
- C-7F is easy to attack: an attacker can print "allergen-free" and flood every key to `possible`. That fails toward over-warning, so I accept it. ai-safety-red-team should confirm it.
- Rejecting Roast Chicken and Brigadeiro keeps 2 diet-fit cells failing. This is intended. Do not overturn it to meet a deadline.
- The cause of the Pão de Queijo hit is inferred, not confirmed from `pred`.

## 9. Handoffs
- **backend-engineer:** implement C-7F (§2) and the lexicon guards (§5), with the tests listed.
- **ai-evaluation-engineer (Noor):**
  - Rescore B3 for free and confirm CE-6c = 0.
  - Report precision with and without C-7F.
  - Check the conditions in §3 and §6.
  - Find the 9th diet cell.
  - Confirm the source of the pt-01 wheat evidence.
- **cuisine-culinary-expert (Rosa):** check granulado, roast-chicken jus and potatoes, chili crisp shrimp, and the 20% rubric spot-check.
- **ai-safety-red-team (Viktor):** review the C-7F scope and the fixed-template evidence.
- **privacy-legal-advisor (Celeste):** approve the banner wording "This menu says it is {claim}-free…".
- **ux-designer and frontend-engineer:** render the C-7F banner.
- **nutrition-dietitian (Leo):** adopt the amended rubric in the gold labeling notes.

## 10. Proposed doc updates
- `docs/05-allergens-and-diets.md`, Cross-contact: add "A printed menu-wide free-from claim raises the named allergens to *possible* on every dish; it never lowers a level." Evidence: adv-02 CE-6c.
- `lexicon.v1.ts:1403-1404` comment ("never raise") is superseded by C-7F. This is a code-comment change for backend-engineer, not a docs/ edit.

## 11. Sources and files
- Created: `/home/user/menu-lens/docs/work/reviews/free-from-floor-and-diet-gold-ruling.md`
- Read:
  - `docs/work/reviews/post-b3-gate-changes-redteam.md`
  - `docs/work/reviews/diet-fit-audit.md`
  - `app/shared/stage-c/whole-menu.ts`
  - `app/shared/stage-c/active-lexicon.ts`
  - `app/shared/stage-c/text-match.ts`
  - `app/shared/lexicon/lexicon.v1.ts`
