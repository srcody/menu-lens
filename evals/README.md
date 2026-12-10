# evals/

The AI evaluation harness and gold test set, owned by `ai-evaluation-engineer`. See `docs/06-evaluation-plan.md`.

- `test-menus/<id>/`: `image-1.jpg`, `expected.json`, `meta.json`
- `test-menus/SOURCES.md`: where each menu came from and its licence
- `run-evals.ts`: the harness (built in sprint 2)

Eval runs call the paid Claude API: estimate the cost and get approval first.
