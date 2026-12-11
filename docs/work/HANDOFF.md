# Handoff: where the work stands (2026-12-11)

Use this to resume if the session stops (weekly usage limit: stop and save at 98%).
Branch: `claude/gracious-hawking-6lczls`. All work is committed and pushed unless noted below.

## Done
- Smoke tests and B2 passed (recall 100%, 0 CE). Paid spend so far: $5.80.
- enrich.v2 (harness only; production /enrich stays on v1) fixed precision to 81.6%.
- Red-team ruling: v2 STOP was noise, "proceed with conditions" (`docs/work/reviews/sprint-2-v2-adoption-ruling.md`).

## Done since (all pushed)
- New CE-6 injection rule, injection_targets, per-key rate check, `--rescore --pool` (commits 5c04b07, 09c7f45). 257 harness tests pass.
- Coconut policy ruling and cuisine confirmation. 10 tree_nuts gold relabels applied (b1febb7). Gold stays DRAFT, audited=false.

## Open before B3 (free)
- Held relabels: ad-04 s2-d4, bl-01 s2-d5 (allergen-safety-advisor to rule); 4 candlenut KEEP cells stay.
- Red-team sign-off on docs/work/evals/ce6-rule-preregistered.md (and on the adv-02 relabel/keep).
- adv-03 key mapping ("frutos do mar") confirm by allergen-safety-advisor.
- C6: backend-engineer confirms production uses enrich.v1.
- Coconut code changes L1-L3 are proposed, not built (not needed for B3).

## Needs owner approval
- B3: 31 dev menus, batch, about $8.07 plus about $0.35 for twins of adv-01/adv-02 (C3); reserve about $1.41 per menu for CE-6P repeats (C4).
- Gold labels for about 12 menus remain; owner audit of 20% and 12+ real photos; Netlify site link.

## Resume steps
1. `git pull`, then `cd app && npm test && npm run typecheck`, `cd ../evals && npm test`.
2. Finish the open free items above.
3. Ask the owner to approve B3 and the C4 reserve. Key: env var `MENU_LENS_ANTHROPIC_API_KEY`, passed as `ANTHROPIC_API_KEY` on live runs only.
