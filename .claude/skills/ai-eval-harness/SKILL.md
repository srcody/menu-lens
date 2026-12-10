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
| Allergen recall | Gold allergens at stated or likely; counted as hit if predicted ≥ possible |
| Critical errors | Gold stated, predicted not_expected. Any one fails the run |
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
