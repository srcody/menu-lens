# Smoke test: 2-page menu, live: 2026-12-11

**Bottom line:** The pipeline works end to end on a 2-page, 28-dish menu: 100% allergen recall, 0 critical errors, $0.58. This is **not** the deploy-preview smoke test: no Netlify deploy or CLI login was available, so the run went through the eval harness. The harness uses the same `extract.v1` / `enrich.v1` request builders, schema validation and stage C code as the functions.

| Item | Result |
|---|---|
| Menu | `mp-01-trattoria-2page` (slice 7, 2 images, 28 dishes) |
| Model | `claude-opus-5-5` on all 4 calls (1 extract + 3 enrich batches) |
| Cost | **[Sourced: harness `usage`]** 0.5847 USD (owner approved about $0.50 a scan, under $5) |
| Prompt caching | Enrich batches 2 and 3 read 6,022 cached tokens |
| Allergen recall after stage C | 100% (strict and lenient); critical errors 0 |
| Dish recall / precision / price | 100% / 100% / 100% |
| Diet fit | 98.5%, 0 wrong-yes |
| Allergen precision | 80.3% |
| Harness verdict | REWORK. Only because one menu can't prove the bounds: the per-allergen guard is UNVERIFIED and the recall lower bound is 95.9%. Not a release verdict. |

Run ID: `20261211-162857-claude-opus-5-5`. Rescore with `npm run eval -- --rescore <id>` (no API calls).

## Bug found and fixed
`meta.json` stores `slice` as a number (13 = adversarial), but `fidelity.ts` and `gate.ts` call `meta.slice.startsWith("adversarial")`. Scoring crashed on every real menu, so adversarial menus could never be detected and the injection gate could not run. Fix: `loadMenus` turns a numeric slice into the lower-cased `slice_name` (`sliceKey` in `harness/cli.ts`), and `tests/slice-key.test.ts` checks it against the real gold set.

## Still open
- Deploy-preview smoke test (Netlify limits C17, fail-closed fallback C5): needs a Netlify deploy preview.
- Latency was not measured, because the harness doesn't record timings.
