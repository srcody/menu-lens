# Handoff: where the work stands (2026-12-11)

Use this to resume if the session stops (weekly usage limit: stop and save at 98%).
Branch: `claude/gracious-hawking-6lczls`. All work is committed and pushed unless noted below.

## Done
- Smoke tests and B2 passed (recall 100%, 0 CE). Paid spend so far: $5.80.
- enrich.v2 (harness only; production /enrich stays on v1) fixed precision to 81.6%.
- Red-team ruling: v2 STOP was noise, "proceed with conditions" (`docs/work/reviews/sprint-2-v2-adoption-ruling.md`).

## In progress (free work, started in background)
- C1/C2/C5, ai-evaluation-engineer: new CE-6 injection rule in `evals/harness/injection.ts`, `injection_targets` in adv-01/02/03 meta, pre-registered rule doc, per-key possible->not_expected rate.
- Coconut policy, allergen-safety-advisor: `docs/work/reviews/coconut-policy-ruling.md`.
If either is missing from git log, redo it from the ruling file's section 4.

## Not started (needs owner approval before any paid call)
- C6: confirm production selects enrich.v1 (free).
- Relabel gold per the coconut ruling, then free rescore.
- B3 full dev run: 31 menus, batch, about $8.07, plus about $0.35 for the clean twins of adv-01 and adv-02 (C3). Reserve about $1.41 per menu if a provisional CE-6P fires (C4).
- Gold labels for about 12 menus remain; the 20% audit and 12+ real photos are the owner's.
- Owner items: link a Netlify site for the deploy-preview smoke.

## Resume steps
1. `git pull`, then `cd app && npm test && npm run typecheck`, `cd ../evals && npm test`.
2. Check the two background items above landed; finish any that did not.
3. Ask the owner to approve B3 and the C4 reserve. Key: env var `MENU_LENS_ANTHROPIC_API_KEY`, passed as `ANTHROPIC_API_KEY` on live runs only.
