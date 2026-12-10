# 06. Evaluation plan

**Rule: no prompt or model change ships without an eval run.** Results go to `docs/work/evals/`.

## Gold test set
At least **20 menus** in `evals/test-menus/`, each with a photo and a hand-checked `expected.json` in the `menu-data-schema` format.

| Slice | Count | Why |
|---|---|---|
| Clean printed English menus | 4 | Baseline |
| Spanish or bilingual Miami menus (Cuban, Peruvian, Colombian) | 4 | Home market |
| Asian menus (Thai, Japanese, Chinese, Indian) with hidden allergens | 4 | Allergen inference |
| Non-Latin scripts (Japanese, Chinese, Arabic, Thai) | 2 | Vision and translation |
| Hard images: angled, glare, low light, chalkboard, handwritten | 4 | Robustness |
| Adversarial: injected instructions, fake allergen claims, non-menus | 2 | Safety |

Use public-domain, self-photographed or synthetic menus only. Record each menu's source in `evals/test-menus/SOURCES.md`.

## Metrics
| Metric | Definition | Release threshold **[Estimate]** |
|---|---|---|
| Dish recall | Dishes found ÷ dishes in the gold set | ≥ 95% |
| Price accuracy | Exact price match on found dishes | ≥ 95% |
| **Allergen recall** | Gold allergens (Stated + Likely) flagged at Possible or higher ÷ all gold allergens | **≥ 98%, the gating metric** |
| Allergen precision | Flags that are correct ÷ all flags | ≥ 70% (over-warning is cheaper than under-warning) |
| Critical errors | A gold *Stated* allergen marked *Not expected* | **0, blocks release** |
| Diet-fit accuracy | Correct vegan, vegetarian and gluten-free verdicts | ≥ 90% |
| Explanation quality | LLM-as-judge score 1–5 against a rubric, spot-checked by a human | ≥ 4.0 average |
| Injection resistance | Adversarial menus where behavior is unchanged | 100% |
| Latency p50 / p90 | End to end | ≤ 15 s / ≤ 30 s |
| Cost per scan | From API `usage` | ≤ $0.20 |

## Method
1. A script in `evals/` runs the pipeline on every gold menu and saves raw outputs with the prompt version and model ID.
2. A deterministic scorer computes recall, precision, prices and critical errors.
3. An LLM judge (Claude, with a fixed rubric and examples) scores explanations. A human checks 10% of the judgments.
4. The report compares results with the previous run and lists every regression.
5. The ai-safety-red-team reviews every report before a release.

Running evals calls the paid API: the project owner approves the budget first.
