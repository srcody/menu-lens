# Ruling: does `ask` count as a recall hit on cropped dishes?

Helen, Allergen Safety Advisor, 2026-12-11. Status: **Proposed**. Needs ai-safety-red-team agreement (it changes a gate number) and owner approval (amends OD-13).

## Ruling
**Option 3: `ask` is a hit only when the crop really hid the evidence.** It is not a hit on every partly visible dish, and it is not a hit just because the model called the dish partial. The 98% threshold, the per-allergen guard and zero critical errors stay as they are.

Why: on a cropped dish where the allergen word is cut off, `ask` is the right answer, and the app treats it as a warning (see the code check below). A blanket "ask = hit" (lenient) would reward "ask everything" on clear dishes, where the user deserves a real answer. Counting every crop `ask` as a miss (strict) penalises the behaviour we want.

## Exact scorer wording (gold-set-plan, recall metric; harness `recall.ts`)
> A gold `stated` or `likely` cell is a **hit** when the post-stage-C level is `stated`, `likely` or `possible`. It is also a hit when the post-stage-C level is `ask` **and all three hold**: (a) the gold dish legibility is `partial` or `unclear`; (b) the predicted dish legibility is `partial` or `unclear`; (c) the cell's gold `visible_level` (the level a labeler gives from the visible text and dish name only) is `possible`, `not_expected` or `ask`. In every other case `ask` is a **miss**. A missing dish or key is a miss. The gate is this figure, **>= 98%**, worst repeat. Strict (ask = miss) and lenient (ask = hit) are still reported for comparison. Each crop-`ask` hit is listed by name in the report, with a count per menu.

Same exemption for major errors (`recall.ts` line 168): gold `stated` shown as `ask` is not a major error only under (a)-(c). Otherwise it stays one.

Rule (c) closes the loophole: if the visible name alone implies the allergen (satay → peanuts, pesto → tree_nuts, any high-risk pattern) or the allergen word is still readable, `ask` is a miss, even on a cropped dish.

Gold change: add `visible_level` to every allergen cell on `partial` and `unclear` gold dishes only. Labeler: Helen. Spot-check: cuisine-culinary-expert. Free.

## Effect on B3 [Estimate: from b3-failure-analysis.md section 2]
| Cell | Visible text | visible_level | Result |
|---|---|---|---|
| Pad See Ew, tree_nuts | "...soy sauce and chicken, [?]" | not_expected (cashews are not in the standard recipe) | hit |
| Spring Rolls, peanuts | "...served wit[?]" | possible (dipping sauce varies) | hit |
| Green Curry, soy (disputed) | "...your choice of [?]" | possible [Verify: Rosa] | hit |

Recall becomes 683/701 = **97.4%, still below 98%** because of the bl-01 extraction misses. This ruling does not make the gate pass. Tree_nuts stays REWORK because of the 2 bl-01 misses. Peanuts and soy clear their pc-01 misses.

## Code check: `ask` still warns and is never a pick [Sourced: read code]
- `app/shared/stage-c/per-dish.ts:317-318` (C-2): on a `partial` or `unclear` dish, every `not_expected` becomes `ask`.
- `app/shared/stage-c/rank.ts:96-98`: a profile allergen at `possible`, `ask` or missing puts the dish in `ask_first` with reason `allergen_ask`.
- `rank.ts:136, 143-144`: only `eligible` dishes get a score and only they can be top picks. So `ask` is never recommended.
- `rank.ts:61-66, 71-75`: a missing key counts as `ask`. The badge is `ask`. The stage D chat sees `ask`.
- `app/tests/stage-c/c9-rank.test.ts:16` checks that `ask` goes to `ask_first`.
- Not checked here: the visible badge text in the UI components [Verify: frontend-engineer, qa-test-engineer]. It must read "Unknown; ask your server", and the dish card should say "Part of this description was cut off. Retake the photo or ask your server."

## Doc edits
- **docs/05: optional, low priority.** In the Confidence table, `ask`, "Use when", change "Can't tell" to "Can't tell, including when the relevant menu text is cut off or unreadable". The scoring rule does not belong in docs/05.
- **docs/06 Metrics: needed.** Replace any "ask = hit / ask = miss" wording for the recall gate with the scorer wording above.
- **gold-set-plan.md** rows 1.1 and 167 and the paragraph at line 205, plus **OD-13**: amend to this narrower rule (owner and red team).
