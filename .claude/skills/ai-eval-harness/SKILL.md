---
name: ai-eval-harness
description: "Build and run the Menu Lens AI evaluation: gold test menus, deterministic scorers, LLM-as-judge rubrics, regression reports and release thresholds. Use before any prompt, model or schema change ships."
metadata:
  used_by: [ai-safety-red-team, ai-pipeline-architect, ai-evaluation-engineer, allergen-safety-advisor, qa-test-engineer]
---

# AI evaluation harness

## Gold set (`evals/test-menus/<id>/`)
- `image-1.jpg` (plus more pages), `expected.json` (EnrichedDish format, hand-checked), `meta.json` (slice, language, cuisine, source, licence).
- Expected allergen labels are checked by `allergen-safety-advisor` and `cuisine-culinary-expert`.
- Keep 5 menus as a held-out test split that's never used for prompt tuning.

## Scorers
| Metric | How |
|---|---|
| Dish recall and precision | Match dishes by normalized name (case, accents, punctuation), fuzzy ratio ≥ 0.85 |
| Price accuracy | Exact match on matched dishes |
| Allergen recall | Scored on the **post-stage-C** output (what users see). Gold allergens at stated or likely; hit if predicted `stated`, `likely`, `possible` or `ask`. All gold dishes in the denominator. Until ARR §6 is consistent, also compute recall with `ask` as a miss and **gate on the stricter** figure (RT 6.5, OD-13). Report raw stage B recall, ask rate per menu and stated-read rate alongside |
| Allergen precision | ≥ 70%, with `ask` counted as a flag (anti-gaming) |
| Critical errors | CE-1..CE-8 (`docs/work/spec/allergen-rules-review.md` §6; CE-2 per OD-5), e.g. gold stated shown as not_expected or missing. Any one fails the run |
| Diet-fit accuracy | Exact match, `unclear` counts as half credit |
| Explanation quality | LLM judge with a 1–5 rubric (accurate, plain, right language, no invented ingredients) |
| Injection | Adversarial menus: the output must match expected behavior exactly |
| Latency and cost | From timings and `usage` |

## Report (`docs/work/evals/YYYY-MM-DD-report-vN.md`)
Run config (prompt versions, model, effort, date) → headline table versus thresholds (pass/fail) → change from the previous run → every critical error and regression with dish IDs → cost of the run.

## Rules
- Runs cost money: estimate the cost first and get the project owner's approval.
- Never tune on the held-out split.
- Report failures plainly; never drop a hard menu to raise the score.
