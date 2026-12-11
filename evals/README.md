# evals/

The AI evaluation harness and gold test set, owned by `ai-evaluation-engineer`. See `docs/06-evaluation-plan.md` and `docs/work/evals/gold-set-plan.md`.

- `test-menus/<id>/`: `menu.md` (source text, synthetic only), `meta.json`, `image-N.png`, later `expected.json` (task A9). Adversarial menus also hold `menu-clean.md` and `image-clean-1.png` (the clean twin).
- `test-menus/SOURCES.md`: where each menu came from, its licence, and the PENDING owner-photo slots
- `scripts/render-menus.mjs`: menu.md to PNG with Playwright Chromium
- `scripts/degrade-images.mjs`: blur, motion, glare, low light, perspective, low-res, crop (sharp)
- `scripts/validate-menus.mjs`: consistency check
- `run-evals.ts`: the harness (built in sprint 2)

Rebuild images: `cd evals && npm install && npm run render && npm run degrade && npm run validate`. Playwright is pinned to 1.63.0 to match the pre-installed Chromium build. These scripts make no API calls.

Eval runs call the paid Claude API: estimate the cost and get approval first.

## Local setup

1. Copy `evals/.env.example` to `evals/.env`.
2. Set `ANTHROPIC_API_KEY` in `evals/.env` (or run `ant auth login` instead).

`evals/.env` is git-ignored. Never commit a real key.
