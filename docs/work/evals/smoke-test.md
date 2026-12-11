# B1 backend smoke test

Status: **APPROVED, NOT RUN.** The run is waiting on the API key and the A12 red-team check (see the gate below).

## Owner approval (gate item 13)

- **Step:** B1 backend smoke. One 30-dish, 2-page scan through `/extract` and `/enrich`, a few runs. It records the response `model`, `usage`, streaming limits and latency.
- **Cost shown to the owner first:** about $1.40–5.00 (3 scans × $0.46 = $1.38, plus retries up to the cap) **[Estimate: sprint-2-plan B1 row]**.
- **Cap:** **$5.00**
- **Date:** 2026-12-11
- **Question asked:** "Do you approve the paid backend smoke at a $5 cap, to run in a new session once the key is added?"
- **Owner's reply (verbatim):** "Yes"
- B2 (harness smoke) is **not** covered by this approval.

## Gate status before the paid call (2026-12-11)

| Item | Status | Evidence |
|---|---|---|
| App tests | Pass, 406/406 | `cd app && npm test` |
| Eval harness tests | Pass, 208/208 | `cd evals && npm test` |
| Typecheck | Pass, 0 errors | `cd app && npm run typecheck`. 9 strict-index errors in `evals/scripts/compare-labels.ts` fixed; script output unchanged |
| Harness dry run | Pass, 19 dev menus, `claude-opus-5-5`, no API calls | `npm run eval -- --split dev` |
| 13: Owner approval | **Yes** | Above |
| 19: Network path to `api.anthropic.com` | **Open** | Network secrets can't hold an Anthropic key. The owner adds `ANTHROPIC_API_KEY` as an environment variable, which only a new session picks up |
| 20: A12 red-team verdict | **Yes, with 5 conditions** | `docs/work/reviews/sprint-2-prepaid-check.md`: opus-only `meta.model` check by hand, manual spend stop at $3.50, key only in env or git-ignored `.env`, fixture plan, QA sign-off |
| 22: Fixture plan | **Open** | To be written with the run |

## Results

None yet. Measured `usage`, latency and `model` go here after the run, then the stop-loss re-price (item 15).
