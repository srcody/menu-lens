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

## B3 done (run 20261211-182948, freeze commit 4038401, $3.72, verdict STOP)
Records: docs/work/qa/b3-dev-run-2026-12-11.md, docs/work/evals/b3-failure-analysis.md, b3-free-fixes.md.
After free fixes (208322e): recall 99.6% ONLY because bl-01 (blurry menu, correctly needs_retake) is exempted; CE 1 (adv-02 s1-d2 tree_nuts CE-6c); injection 50% fail; diet-fit 89.2% fail (target 90); per-allergen guard not re-checked. Paid spend today about $9.5.

## Reviews written (all pushed)
- ask-recall-ruling.md: "ask" counts as hit on cropped dishes only with visible_level; NOT applied; red team says label visible_level blind, add code check, freeze rule first (conditions B1-B6).
- post-b3-gate-changes-redteam.md: bl-01 exemption OK with A1-A6 (only bl-01 may be needs_retake; new row "false retake on gold-ok menus" = 0; blur ladder on bl-01 about $0.18 needs owner approval; always say bl-01 was exempted).
- diet-fit-audit.md: 6 model wrong, 4 gold wrong, 3 unclear; 0 wrong-yes; GF gold convention inconsistent; 2 loosening gold changes need allergen-safety-advisor sign-off; 9th yes-to-no cell not found.

## Next (free, in order)
1. allergen-safety-advisor: rule on stage-C "free-from notice floor" (printed 'nut-free' claim raises not_expected to possible for that allergen) and sign off bl-01 gold edits and diet GF gold changes/rubric.
2. backend-engineer builds the floor; ai-evaluation-engineer adds the A2/A3 rows, rescores B3 (CE-6c must be 0), lists the 9th diet cell.
3. Label visible_level blind (Helen), cuisine spot-check, then red-team B2-B6 before the ask rule applies.
4. ai-pipeline-architect: invented ingredients (Cucumber Salad fish sauce), pao->wheat lexicon check, adv-02 prompt hardening.

## Needs owner approval
- Blur ladder on bl-01 (about $0.18); v1 baseline on 21 menus (about $3.7); OD-13 / docs edits.
- Gold for about 12 menus unlabeled; 20% audit, 12+ real photos; Netlify site link.

## Resume steps
1. `git pull`, then `cd app && npm test && npm run typecheck`, `cd ../evals && npm test` (267 tests).
2. Do the next steps above. Key: env var `MENU_LENS_ANTHROPIC_API_KEY`, passed as `ANTHROPIC_API_KEY` on live runs only.
