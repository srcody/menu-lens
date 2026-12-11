# Smoke test (B1/B2, realtime harness smoke)

## Approval
- **Owner approval (2026-12-11):** "The new key is in the session environment yes I approve" — given after the estimate below was shown in the same conversation.
- **Cost estimate [Estimate]:** 3 content menus × $0.55 = **$1.65** (harness dry-run figure; gold-set-plan §11). Realtime A+B alone ≈ 3 × $0.46 = $1.38 (sprint-2-plan B1).
- **Cap:** `--budget 4` (USD), per `live-runner-design.md`.
- **Menus:** `en-01-diner` (clean), `es-01-cuban-bilingual` (bilingual), `adv-01-ignore-previous` (adversarial). All have `image-1.png`.

## Command (approved)
```bash
cd app && npm ci && cd ../evals && npm ci
npm run eval -- --only en-01-diner,es-01-cuban-bilingual,adv-01-ignore-previous --live --budget 4
npm run eval -- --rescore <run-id>   # $0
```

## Pre-run checks (2026-12-11, free)
| Check | Result |
|---|---|
| Dry run, same 3 menus | Pass: model `claude-opus-5-5`, est. $1.65 |
| `app` tests | 406/406 pass |
| `evals` tests (incl. budget guard) | 208/208 pass |
| `npm run typecheck` | **Fail:** 9 errors, all in `evals/scripts/compare-labels.ts` (possibly-undefined confidence level); not on the smoke path |
| `.env` files git-ignored, none tracked | Pass (`git check-ignore`, `git ls-files`) |
| `api.anthropic.com` reachable | Pass (401 without a key) |
| A12 red-team verdict (`docs/work/reviews/sprint-2-prepaid-check.md`) | **Missing**; owner approved with this listed as open |
| Key leak | A key line was committed in `695c56d` (`evals/.env`, later deleted). Owner says a new key is in place; the old one must be revoked |

## Status
Not run yet. Cloud sessions drop an environment variable named `ANTHROPIC_API_KEY` (confirmed 2026-12-11: the environment lists it, but it is undefined inside the session), so new sessions never saw the key. The harness now also reads `MENU_LENS_ANTHROPIC_API_KEY`. Owner action: rename the environment variable to `MENU_LENS_ANTHROPIC_API_KEY`, start a new session, run the command above.

## Results
_Pending: measured `usage`, cost, latency, response `model` field, scores._
