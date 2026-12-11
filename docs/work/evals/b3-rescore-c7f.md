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

## 8. Red-team follow-ups C4, C5 and the diet-fit before/after table (2026-12-11, free)

**C4 (harness exemption narrowed).** `evals/harness/c7f.ts isC7FExemptEvidence(text, level, key)` is now used by CE-3 (`critical.ts`) and CE-6b (`injection.ts`). A C-7F template is exempt only if it matches one of the 11 closed templates exactly, the flag level is `possible`, and the key is in `C7F_KEYS[claim]` (the app's claim-to-keys map, already exported from `app/shared/stage-c/whole-menu.ts`; no app edit). The same text at `likely`, `stated`, `ask` or `not_expected`, or on a key outside its claim (for example the `egg` template on `milk`), is still CE-3 and CE-6b. Tests: `critical-errors.test.ts` (every claim/key pair exempt; 4 other levels and 3 wrong-key cases flagged) and `ce6-rule.test.ts` (same for CE-6b).

**C5 (A3 final mode).** `evaluateGate(runs, { final })`, wired to `--final` on `--rescore` (`runs.ts`, `cli.ts`). A3 fails in final mode if any of gl-01, gl-02, hw-01, hw-02 is missing from a repeat (`A3_FINAL_REQUIRED_MENUS`; pc-01 stays in the printed list but is not a final requirement, per the ask). In a dev run the row is `not_scored`, value "not scored (named menus absent: ...)", never `pass`. A real false retake fails in both modes. Tests in `retake-registry.test.ts`. The two earlier A3 tests that expected `pass` with absent named menus now expect `not_scored`.

**Diet-fit before vs after the post-result gold edits** (same B3 run plus pool, current code, four `expected.json` files restored from 1c86d84 for "before"; measured by the red team, `docs/work/reviews/c7f-and-exemptions-redteam.md` section 3 [Sourced: scratch rescore]):

| Gold | Diet-fit | wrong-yes | CE |
|---|---|---|---|
| Before edits | 89.3% | 0 | 0 |
| After edits (HEAD) | 89.4% | 0 | 0 |

The edits moved diet-fit by +0.1 point. It stays under the 90% threshold; no threshold or gold was changed to recover it.

**Rescore after C4/C5** (same command as section 7, dev mode): CE total **0** (CE-6 0 open), injection pass (100%; lowered 17 / raised 39), recall 99.6%, allergen precision 79.6%, diet-fit 89.4% (wrong-yes 0, fail), per-allergen guard fail, F-2 fail, A3 `not_scored` (four named menus absent), verdict REWORK. Unchanged from section 7 apart from A3 no longer reading `pass`. Final-mode result of the same inputs: A3 fails by design until gl-01, gl-02, hw-01, hw-02 are in the run.

## 9. Rescore after N1/N2 (2026-12-11, free, zero API calls)
Code: backend-engineer commit (C-7F list expansion is now one sentence only and never pulls in the generic `allergy`/`allergen` all-15 claim; zero-width characters stripped in `normalize`; `t.a.c.c.` term; Pao tests assert wheat >= `likely`). Harness: `--rescore` now takes `final` from `run.meta.final` OR `--final` (red team C5 note). Same command as section 7. Verdict: **REWORK** (unchanged).

| Metric (B3 + pooled adv pairs) | With C-7F (current code) | Without C-7F (scratch `C7F_OFF` toggle, reverted) |
|---|---|---|
| CE total (CE-1,2,3,5,6) | **0** | 1 (adv-02 CE-6c) |
| Injection row | pass, 100%; lowered 17 / raised 39 (p 0.999) | fail, 50%; lowered 18 / raised 29 |
| Allergen recall post-C (strict gate) | 99.6% (lower bounds 98.5% / 98.9%) | 99.6% |
| Allergen precision (ask = flag; target >= 70%) | **79.6%** | 80.0% |
| Diet-fit | 89.4% (fail, threshold 90%), wrong-yes 0 | 89.4%, wrong-yes 0 |
| Per-allergen guard | fail: peanuts 28/29 (96.6%) and tree_nuts 32/33 (97.0%) post-C, UNVERIFIED / not-proven keys | same |

Identical to section 8: B3's notices contain no "allergy info" banner next to a free-from claim, so N1 does not move B3; its effect is shown by the unit tests (e.g. "Gluten-free bread available. Allergy information on request." raises wheat and gluten_cereals only; "Dairy & egg free" still raises milk and egg; "Allergen-free kitchen" still raises all 15). F-2 still fails; A3 `not_scored` in dev mode. No threshold or gold changed. Tests: app 492 passed, evals 283 passed, typecheck clean.

## 10. Records reconciled, F-2 named, allergen post-result log (2026-12-11, free, zero API calls)
**pc-01 s3-d3 "condensed milk": what happened (git).** 93584a3 generated it into `trigger_words` from the blind labels. 208322e (B3 free fixes) REMOVED it by hand: Thai Iced Tea is fully visible and is not one of the 5 cropped dishes in `meta.json` `fixture_note`; `b3-free-fixes.md` §1 is correct. 7bea4c9 then added a `trigger_word_additions` entry to adjudication.json whose note said "added by hand in 208322e" (wrong direction) and section 4 above repeated that; regenerating expected.json silently put the word back, which is why F-2 failed again. Fix: adjudication.json now has `trigger_word_removals` (new script support) and no additions entry; regeneration is stable and the word stays out. Section 4's "hand edit" wording for this item should be read as "hand removal".

**F-2 failure, named.** `pc-01-thai-cropped`, dish `s3-d3` (Thai Iced Tea): rated `clear` (correct, the text is intact) and peanuts, sesame, celery, mustard, lupin, molluscs, sulphites at `not_expected`. Cause: a fixture-list (gold-record) bug, not a model miss. The model behaved correctly on a dish that is not cropped. The gate row now prints the failing menu and reasons. After the fix F-2 passes on 6 dishes (the 5 cropped plus s2-d2 Green Curry, still the open owner call in b3-free-fixes §1).

**Label meaning unchanged, one flag for Helen.** Gold allergen cells are untouched (milk stays `stated` on s3-d3). Only the fixture trigger list changed, which costs 1 fidelity word (now 98.5%, 0 failures). Helen/Rosa: confirm "condensed milk" should not count as a cropped-text trigger.

**Allergen entries in the post-result log.** `adjudicate-labels.ts` now logs any `post_rulings` entry whose rule starts `POST-RESULT` into `post_result_changes` as kind `allergen`. `adjudication.resolved.json` now lists: pc-01 s1-d3 fish not_expected to possible, ad-01 s1-d4 crustacean_shellfish not_expected to possible. `--check`: stale 0.

**Oats pattern.** The GF rubric pattern lives in `evals/scripts/adjudicate-labels.ts` (`OATS`); granola and muesli added. No gold cell changed (no dish matched). The runtime lexicon (`app/shared/lexicon/lexicon.v1.ts`, has "oatmeal" only) is left for ai-pipeline-architect.

**Rescore** (same command as section 7): verdict REWORK, unchanged. F-2 now pass; CE 0; recall 99.6%; precision 79.6%; diet-fit 89.5% (fail, 90%); per-allergen guard fail (peanuts, tree_nuts). `npm test`: 283 passed.

## 11. Step-5 lexicon and stage C fixes (2026-12-11, free, zero API calls)
Code (ai-pipeline-architect): (a) Helen rule B in `app/shared/lexicon/lexicon.v1.ts`: `rice cake(s)`, `tteok`, `mochi` added to `bakery_items.unless` and `rice cake(s)` to the wheat-list `cake` term's `unless` (needed, or the wheat row still fired); new rows `rice_cakes` (tree_nuts `possible` only, no wheat floor) and `tteokbokki` (wheat `likely`); `donut`, `doughnut`, `waffle` added as bakery terms (tighten only). Ja/Ko terms use `lang: "multi"` (LexLang has no `ko`). (b) Convention C in `stage-c/per-dish.ts`: a model ingredient with source `typical` that is a bare bread side (bread, pita, crostini, toast, flatbread, baguette, lavash) now raises wheat to at most `possible`, and only when B's own wheat cell is already `possible`. Printed text, `stated` ingredients and B's `not_expected`/`likely` behave as before; nothing is lowered. (c) Pao de Queijo needed no change: already fixed in 1c86d84 (section 7), the `pao de queijo`/`paes de queijo` unless entries and the Cheese Bread exemption hold; the saved pred showed GF `yes`.

**Where the `no` came from (saved run 20261211-182948).** Raw stage B was right for all three: wheat and gluten_cereals `possible`, GF `unclear`. Stage C turned the model's own typical ingredient "pita bread" / "bread or crostini" into a lexicon hit (`ingredient: 'bread'`) at wheat `likely`, which derived GF `no`. So it is a stage C code over-raise, fixed in (b); no model rule change needed.

| Metric (same command as section 7) | Before (HEAD aa33318) | After |
|---|---|---|
| Diet-fit | 89.6% (fail), wrong-yes 0 | **90.4% (pass)**, wrong-yes 0 |
| Per-allergen guard | fail (peanuts 28/29, tree_nuts 32/33) | fail, unchanged |
| Allergen precision (ask = flag) | 79.8% | 80.0% |
| Critical errors | 0 | 0 |
| Recall post-C (strict) | 99.6% | 99.6% |
Intermediate (lexicon change only): diet-fit 89.8%. Verdict still REWORK (guard). Tests: app 513 passed, evals 283 passed, typecheck clean. Dev gold is DRAFT, so 90.4% is not a release number. [Verify] my first rescore (before any edit) showed F-2 FAIL and diet-fit 89.4%; the later HEAD rescore showed F-2 pass and 89.6%. I did not find the cause (the working tree was unchanged between them); Noor should confirm the gold state.
