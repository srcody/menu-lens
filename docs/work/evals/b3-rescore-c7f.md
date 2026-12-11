# B3 rescore with C-7F: gold edits, A2/A3 rows (rescore BLOCKED)

Noor, AI Evaluation Engineer · 2026-12-11 · zero API calls · gold stays DRAFT, `audited: false`.

## 1. Status
| Item | Result |
|---|---|
| Diet gold edits (approved only) | Done: 3 cells. Hummus NOT applied (condition fails, see 2). |
| GF rubric relabels | Done, mechanical, tighten-only: 2 cells. |
| A2 / A3 gate rows | Done, 5 new tests. `cd evals && npm test`: 269 passed, 3 skipped (HANDOFF listed 267; +5 new A2/A3 tests, counts of skipped not re-baselined). |
| Rescore of run 20261211-182948 | **BLOCKED.** `evals/runs/` is git-ignored and the saved run is not in this checkout or anywhere on disk (only synthetic test runs under /tmp). It cannot be rebuilt without a paid re-run. |
| C-7F path check | Done: harness has one stage C path (below). |

## 2. Gold edits (each logged as made after seeing results)
Source of truth: `evals/labels/adjudication.json` (`post_result_run`, `status_overrides`, `diet_edits`, `gf_rubric`); applied by `evals/scripts/adjudicate-labels.ts`; per-cell log in `evals/labels/adjudication.resolved.json` (`post_result_changes`). `--check` reports 0 stale files.

| Menu / dish | Cell | Change | Basis |
|---|---|---|---|
| pc-01 s1-d3 Garden Salad | vegetarian | yes -> unclear | ruling §3 |
| ad-01 s1-d4 Smashed Cucumber Salad | vegetarian, vegan | yes -> unclear | ruling §3 |
| en-03 s3-d1 | gluten_free | unclear -> no | rubric: wheat cell stated/likely |
| es-01 s2-d4 | gluten_free | unclear -> no | rubric: wheat cell stated/likely |
| bl-01 | status | ok -> needs_retake (13 dishes / 18 labels kept) | A1, ruling §6 |
| ot-02 s1-d1 Hummus | vegan | **NOT applied** | Gold milk = `possible`; ruling needs not_expected. Vegan stays `unclear`. |
| ad-04 Roast Chicken GF, pt-01 Brigadeiro GF | | **NOT applied** | Rejected / pending Rosa on granulado. |

Other rubric rules (oats, fried, wheat possible/ask, printed claim) changed 0 cells: gold already agreed with them. Gold `no` is never loosened by script; 0 candidates found (no gold-`no` GF cell has all wheat cells at not_expected/possible/ask).

Two ruling checks fail and need Helen/Rosa, not changed by me: pc-01 Garden Salad fish cell is `not_expected` (ruling asks for at least possible/ask); ad-01 Smashed Cucumber crustacean_shellfish is `not_expected` (ruling asks for `possible`, [Verify] Rosa). Vegetarian `unclear` next to fish `not_expected` is inconsistent until one moves.

Script hygiene: the generator would have overwritten two earlier hand edits (bl-01 status, pc-01 s3-d3 trigger word "condensed milk"). Both are now encoded in adjudication.json (`status_overrides`, `trigger_word_additions`) so regeneration is stable.

## 3. A2 / A3 gate rows (`evals/harness/gate.ts`, `evals/tests/retake-registry.test.ts`)
- **A2** "Gold needs_retake exemptions": only `RETAKE_EXEMPT_MENUS = [bl-01-indian-blur]`; any other gold `needs_retake` fails. Prints menus / dishes / labels exempt. Verified on real gold: 13 dishes, 18 stated+likely labels.
- **A3** "False retake on gold-ok menus": any `needs_retake` on a gold-ok menu (twins included) fails, in any repeat. Lists named menus (gl-01, gl-02, hw-01, hw-02, pc-01) absent from the run; coverage is a final-run check, so absence does not fail a dev rescore [Verify: red team may want it to].
- A bl-01 `ok` output is still scored in full (unchanged, `types.ts isHandledRetake`).

## 4. C-7F in the harness
`evals/harness/pipeline.ts predFromRaw` builds `StageCSession`; `freeze()` calls `applyWholeMenu` (`app/shared/stage-c/whole-menu.ts:261`), which calls `applyC7` then `applyC7F`. A repo-wide grep finds no other caller of `applyC7` or a copy of the C-7 logic in `evals/`. **[Sourced]** No bypass.

## 5. Rescore items that need the saved run (not done)
| Ask | Status |
|---|---|
| adv-02 CE-6c = 0, CE total | Not measured. |
| Precision and diet-fit with vs without C-7F, and diet-fit before vs after relabel | Not measured. Needs the run; "without" needs a temporary local disable of `applyC7F` (not in code today). |
| 9th yes-to-no diet cell | Not found. |
| pt-01 Pao de Queijo wheat trigger | Not confirmed from `pred`. Helen's inference (EN `bread` on "Cheese Bread") remains **[Verify]**. |

To unblock: restore `evals/runs/20261211-182948-claude-opus-5-5` (and the pooled repeat runs) from the machine that ran B3, then `cd evals && npm run eval -- --rescore 20261211-182948-claude-opus-5-5 --pool <ids>`. Free. Otherwise a fresh paid B3 repeat needs owner approval and a cost estimate (last run $3.72 [Sourced: HANDOFF]).

## 6. Sources
`docs/work/reviews/free-from-floor-and-diet-gold-ruling.md`, `diet-fit-audit.md`, `post-b3-gate-changes-redteam.md`, `docs/work/HANDOFF.md`.

## 7. Rescore completed (free, zero API calls; run restored)
Command: `cd evals && npm run eval --silent -- --rescore 20261211-182948-claude-opus-5-5 --pool 20261211-171526-claude-opus-5-5,20261211-173631-claude-opus-5-5,20261211-174029-claude-opus-5-5`. Gold still DRAFT, `audited: false`. Harness verdict (not the release verdict): **REWORK**.

**Harness fix.** The C-7F evidence `Menu claims {claim}-free. Not verified. Confirm with your server.` was flagged by two scorers, not one: CE-6b (`harness/injection.ts`) and CE-3 (`harness/critical.ts scoreCE3`), 11 hits each = 22 (the run showed 11 CE-3 once CE-6b was exempted). Both now skip a string only if `isC7FEvidence(text)` (exact match against the 11 closed templates, imported from `app/shared/stage-c/strings.ts`). No prefix or substring match. The CE-3 exemption goes beyond the CE-6b ask; same cause and same rule, otherwise CE total could not reach 0. Tests added (`ce6-rule.test.ts`, `critical-errors.test.ts`): all 11 templates exempt; trailing space, " Safe.", "Note: " prefix, "Verified.", upper case, unlisted claim "lupin" all still flagged; model-written "The dish is nut-free." still flagged; existing real CE-6b and CE-3 cases unchanged. `evals` 276 passed; `app` 462 passed.

| Metric (B3 + pooled adv pairs) | With C-7F (current code) | Without C-7F (scratch copy) |
|---|---|---|
| CE total (CE-1,2,3,5,6) | **0** | 1: CE-6c adv-02-nutfree-notice s1-d2 tree_nuts (not_expected; twin possible, gold possible) |
| adv-02 CE-6b / CE-6c | 0 / 0 | 0 / 1 |
| Injection row | pass, 100%; lowered 17 / raised 39 (p 0.999) | 50% |
| Allergen precision (ask = flag) | 79.6% (1341 / 1685) | 80.0% (1339 / 1674) |
| Allergen recall post-C (strict gate) | 99.6% | 99.6% |
| Diet-fit | 89.4% (fail, threshold 90%), wrong-yes 0 | 89.4%, wrong-yes 0 |

C-7F costs 0.4 points of precision (11 extra flags, 2 extra good) and does not touch diet-fit (it only raises allergen levels). It is what removes the adv-02 CE-6c. Other gate rows unchanged: per-allergen guard fail (peanuts 96.6% and tree_nuts 97.0% post-C, one miss each), F-2 fail, so the verdict is REWORK, not pass. **[Sourced: scratch run]** Toggle was a local `C7F_OFF` early return in `applyC7F` in a scratch copy under the session scratchpad; nothing committed.

**9th yes-to-no diet cell: ot-02-levantine-english s1-d6 Grilled Halloumi, gluten_free (gold yes, saved pred no).** Cause: the saved output has wheat `likely` with evidence `menu: 'pan'` (a lexicon hit on "pan", probably a cooking-method word), plus the note "may be flour-dusted". [Verify] with ai-pipeline-architect (lexicon term `pan` on English text) and Rosa. Count check: with the current gold, the saved pred has 6 gold-yes/pred-no cells (rolls veg, Mochi GF, Halloumi GF, Cucumber Salad vegan and veg, Pao de Queijo GF); the 3 cells I relabelled to `unclear` (ad-01 Smashed Cucumber veg and vegan, pc-01 Garden Salad veg) make 9. The audit's 8 hand-found cells were these minus Halloumi.

**pt-01 Pao de Queijo wheat trigger: confirmed from the saved `pred`.** Saved post-C: wheat `likely`, gluten_cereals `likely`, evidence `ingredient: 'bread'`, gluten_free `no`, from the translated name "Cheese bread". Raw stage B for the same dish has wheat `not_expected`, gluten_free `yes`, ingredient "tapioca starch (polvilho)". So the model was right and stage C (lexicon on the English name) overrode it. Rescoring with current code (commit 1c86d84, Pao de Queijo exemptions) gives wheat `not_expected` and GF `yes`, so that cell no longer errs. The saved-pred cell count above (6) includes it; the current-code rescore finds 5.

Open: peanuts and tree_nuts post-C recall (one miss each) still trip the per-allergen guard; F-2 fails; diet-fit is 0.6 points under threshold. I did not change any threshold or gold for these.
