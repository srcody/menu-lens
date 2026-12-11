# Red-team review: crop-ask rule (OD-13a), conditions B1-B5

Reviewer: ai-safety-red-team (Viktor), 2026-12-11. Free checks only: code read, unit tests, rescore. No API calls.
Inputs: `evals/harness/{cropask,recall,guard,gate,report,critical}.ts`, `evals/tests/crop-ask-rule.test.ts` (34c1940), `evals/labels/visible-level.json` (3fcf7b3), `docs/work/evals/visible-level-labeling.md`, `docs/work/evals/visible-level-spotcheck.md` (50563d5), `app/shared/stage-c/per-dish.ts` (C-2).

## Verdict: **Proceed with conditions** (rule may be used; release still blocked by the per-allergen guard and B6)

## Conditions B1-B5
| Cond | Status | Evidence |
|---|---|---|
| B1 blind labels, full set, >= 20% spot-check | **Met, with disclosed caveat** | grep of all 38 `expected.json`: only pc-01 has partial/unclear dishes (6, all `partial`), so 90 cells = full coverage [Sourced]. Spot-check 30/90 (33%), 1 disagreement (s1-d3 fish), and fish is not a positive on that dish, so it does not affect scoring [Sourced]. |
| B2 high-risk guard | Met | `highRiskPatternHit` checks gold and predicted name + description against every lexicon pattern with a floor for the key, ignores `unless` (over-blocks on purpose). Gold names are the full uncropped names, which makes it stricter [Sourced]. |
| B3 single-condition-fails tests | Met | 15/15 pass via `npm test` (a, b, c, missing label, B2 by name, B2 by text, non-ask never rescued) [Sourced]. Note: running `npx vitest` directly gives "no test suite" because of the alias; use `npm test`. |
| B4 hits listed, > 1% triggers review | Met in code; **share below 1%** | 3 hits, all gold `stated` -> `ask`: pc-01 s1-d1 peanuts (visible possible), s2-d1 Pad See Ew tree_nuts (visible not_expected), s2-d2 soy (visible possible) [Sourced: rescore + run file]. Strict 99.6% with 3 misses means about 700-860 positives, so the share is about 0.35-0.45% [Estimate: 3 / (3/0.0045 to 3/0.0035)]. Per key, though, it is 1/29 peanuts (3.4%) and 1/33 tree_nuts (3.0%), on the two most severe keys. This review counts as the B4 review. |
| B5 frozen, strict alongside, owner approval | **Partly met** | `CROP_ASK_RULE_VERSION` is recorded in the gate row and the report; strict recall is shown alongside; OD-13a is logged [Sourced]. Not frozen yet: nothing pins `visible-level.json` (no hash check), so a later label edit would silently change the gate figure. |

Rescore 20261211-182948 (pooled): rule 100%, strict 99.6%, CE 0, harness verdict REWORK only because peanuts has 29 positives, under MIN 30 (UNVERIFIED). That issue is separate from this rule: do not lower MIN_POSITIVES. The final split should lift peanuts above 30. Strict also clears 98%, so **the rule does not flip the recall gate in this run.** In practice it only exempts these 3 stated->ask cells from the major-error list.

## Judgements asked
1. **Is the "partial blind" acceptable?** Yes, if it is disclosed in the eval report. The labeler saw the gold (uncropped text), not any model output. Knowing the hidden word ("cashews", "peanut") pushes a labeler toward a **higher** visible_level, which fails condition (c) and makes the rule stricter, not looser. The three qualifying cells are defensible from visible text alone, and the spot-checker, working from the image, agreed with all three. Any future label set must still be blind to run output.
2. **Does C-2 close the Pad See Ew concern?** Only when stage A says `partial`. In the one run with pc-01 (182948), stage A marked 6/6 cropped dishes partial and 6/6 clear dishes clear, and C-2 lifted tree_nuts to `ask` ("Unknown; ask"). That is n = 1 run. The other three pooled runs have no pc-01 [Sourced].
3. **What if stage A calls the cropped dish clear?** Then C-2 does not fire, tree_nuts stays `not_expected`, and a cashew-allergic user sees "No tree nuts expected; confirm." The harness fails closed here: condition (b) fails, and `critical.ts` counts stated -> not_expected as CE-1 whatever the crop rule says, so the result is a **Stop**. The eval would catch it. The app has no backstop, and a single menu cannot measure how often stage A gets cropping wrong. That is the real residual risk.
4. **Freeze now?** Yes. Freeze the rule and the label file now, before any further pc-01 or final run.

## Conditions to keep this Proceed
- **C1 (B5, free):** freeze `crop-ask-v1`. Record the sha256 of `visible-level.json` in the gate row, and have the harness refuse to score `--final` if the hash differs. Owner: ai-evaluation-engineer.
- **C2:** every final gating repeat must include pc-01. Any repeat where stage A marks a gold-partial dish `clear` while a stated key shows `not_expected` is CE-1 = Stop. Report stage-A crop detection (x/6 per repeat) next to the crop-ask list.
- **C3 (code backstop, free):** add a stage-C truncation check. When a description ends mid-word, ends with a trailing comma or connector ("with", "and", "wit"), or runs into the image edge, force `legibility: partial` so C-2 fires even if stage A said clear. allergen-safety-advisor rules on scope; backend-engineer builds it; qa-test-engineer adds a unit test using the Pad See Ew text.
- **C4:** the eval report discloses the partial-blind caveat and states that the rule rests on 6 dishes and 1 menu. Do not quote "100%" without the strict figure next to it.
- **C5 (B6, still open):** the badge reads "Unknown; ask your server" and the crop note is shown. frontend-engineer and qa-test-engineer verify. Release is not cleared until this is done.

## Pre-mortem (crop path)
1. Stage A calls a cropped line clear on demo day, and the app shows "No tree nuts expected" (C3 fixes this).
2. A label edit after freezing raises the gate figure without anyone noticing (C1).
3. Someone quotes the 100% rule recall and leaves out strict (C4).
4. The badge says "ask" but gives no reason, so the user ignores it (C5).
5. A new cropped gold menu arrives without blind labels: a cell with no label cannot qualify, so this fails closed.

Confidence: **Medium.** The code and tests are solid. Crop detection rests on one run of one menu. Two or more final repeats with 6/6 detection, plus C3, would raise it to High.
