# Live runner and batch path: design note

Author: Noor (ai-evaluation-engineer) | Date: 2026-12-11 | Status: built and tested against fakes only; **no API call has been made**.

## What exists
| File | Role |
|---|---|
| `evals/harness/pipeline.ts` | `EvalClient` interface (fake in tests), stage A -> B (chunks of 8) -> C (`StageCSession`) per menu. Uses the app's own prompt builders and validators. Checks model, then `stop_reason`, then JSON, then schema (fail closed, same order as `stage-runner.ts`). One retry like the app; truncation: A retried with doubled `max_tokens`, B split in half. |
| `evals/harness/batch.ts` | `--batch`: Message Batches API. |
| `evals/harness/live.ts` | The only file that imports the SDK or reads the key. SDK is loaded from `app/node_modules` (run `npm ci` in `app/` first). |
| `evals/harness/cli.ts`, `runs.ts`, `cost.ts` | Wiring, saved raw answers, `costNanoUpper`. |

## Guards (unchanged order)
`--live` AND `--budget` AND `isEvaluatedModel(model)` AND estimate <= budget AND key present, then the runner is built; the SDK client is created lazily on the first menu. Key order: `process.env`, `evals/.env`, repo `.env` (both git-ignored; a test asserts `.env` and `.env.*` are in `.gitignore`). Errors from the SDK are redacted of the key. `EVALUATED_MODELS` is untouched; `claude-sonnet-5-5` stays refused until the owner decides.

## Batch design
1. **Round 1:** one request per menu for stage A (`custom_id = a-<menuId>`), all in one batch. Poll (default 30 s, max wait 25 h) until `ended`.
2. **Between rounds:** budget check using the **upper bound** (see below). Over budget: stage B is not submitted; only menus already final are saved (never faked).
3. **Round 2:** one request per <= 8-dish chunk across all menus (`b-<menuId>-<n>`), one batch. Stage C runs in code.
4. **Partial failure:** an errored, canceled or expired request, or an invalid answer, fails only that menu (A: `pred: null`, scored as all gold dishes missed) or that chunk (B: C-3 fail-safe, scored honestly). No in-batch retry; rerun the failures with `--only` (batch or realtime).
5. **Saved answers:** each menu's `evals/runs/<run>/menus/<id>.json` holds `raw` (validated stage A menu, stage B wire bodies, usage per request) plus `error`. `--rescore` re-runs stage C (lexicon, rules) on `raw` with zero API calls, so stage-C fixes need no spend. `run.json` keeps `batchIds` (`A:<id>`, `B:<id>`), so a failed poll never loses paid results.
6. Latency is not measured in batch (up to 24 h); OD-2 latency comes from the realtime smoke only.

## Cost
Batch usage is priced at 50% in `cost.ts` **[Sourced: sprint-2-plan.md line 112 owner brief]**. **[Verify]** whether the batch discount stacks with prompt caching: nothing assumes it. `costNano` keeps the existing optimistic reading; `costNanoUpper` bills cache write/read at the full cached price. The batch budget guard and the CLI summary show both figures. Re-price from the saved usage once the pricing page is checked. Per-request caching in a batch is also best-effort **[Verify]**.
Dry-run estimates are unchanged (0.55 per content menu, 0.09 per non-menu, halved for batch). Those include a judge call ($0.09) that this runner does not make; the explanation judge is not wired yet.

## Needs owner approval
- Any `--live` run (cost estimate shown first; approval figure goes in `--budget`).
- Adding `claude-sonnet-5-5` to `EVALUATED_MODELS` (pending; not done).
- Re-ask if the stop-loss re-price from measured usage projects above $216.

## The smoke (cap $4)
**[Estimate]** realtime A+B for 3 content menus is about 3 x $0.46 = $1.38 (plan B1 figure; retries add to it), so a cap of $4 leaves room for retries. Run only after the owner approves:
```bash
cd /home/user/menu-lens/app && npm ci          # once
cd ../evals
npm run eval -- --only <id1>,<id2>,<id3> --live --budget 4    # realtime; ids: a clean, a bilingual and an adversarial dev menu that has image-1 files
npm run eval -- --rescore <run-id>                              # $0, check scoring and usage
npm run eval -- compare <run-a> <run-b>                         # $0
```
Then a 2-menu batch check (`--only <two ids> --live --batch --budget 1`) to see the batch discount and caching in measured `usage`. Report in `docs/work/evals/smoke-test.md`. Menus without images (owner photos still pending) are reported as failed, not skipped.

## Open items
- SDK 1.20 batch types match the code (`processing_status`, `results()`); `output_config` is passed through a loose type cast, as in `claude-client.ts`.
- Batch limits (requests per batch, custom_id pattern, 24 h expiry) **[Verify]** against current docs before the full run.
