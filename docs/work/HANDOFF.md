# Handoff: where the work stands (2026-12-11)

Use this to resume if the session stops (weekly usage limit: stop and save at 98%).
Branch: `claude/dazzling-dijkstra-uf8448` (continues `claude/gallant-wozniak-89rbxc`, which continued `claude/gallant-volta-bsj4u5`, merged in; that branch continued `claude/gracious-hawking-6lczls`). Note: `main` is far behind; start new sessions from this branch, not main. All work is committed and pushed unless noted below.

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

- free-from-floor-and-diet-gold-ruling.md (allergen-safety-advisor, DONE, pushed):
  - C-7F floor APPROVED: menu-level free-from claim raises named allergens not_expected -> possible on every dish; never lowers; ask unchanged. Expansions: nut -> tree_nuts+peanuts; gluten/wheat -> wheat+gluten_cereals; dairy/milk/lactose -> milk; shellfish -> crustacean_shellfish+molluscs; seafood -> fish+crustacean_shellfish+molluscs; generic "allergen-free" -> all 15. Detection must ignore `unless` guards (lexicon.v1.ts:469 nut has unless "nut free"). Fixed evidence text "Menu claims {claim}-free. Not verified. Confirm with your server." (never quote the notice). Report precision with and without C-7F. Banner wording needs Celeste (privacy-legal-advisor).
  - Diet gold: APPROVE Hummus vegan->yes (only if gold milk/egg cells are not_expected), pc-01 Garden Salad vegetarian->unclear, ad-01 Smashed Cucumber Salad veg/vegan->unclear. REJECT Roast Chicken GF->yes and Brigadeiro GF->yes (keep unclear; Brigadeiro may become yes if Rosa confirms granulado is gluten-free). Log each as a change made after seeing results.
  - GF rubric approved with amendments: oats=no; fried with no dedicated fryer=unclear; any wheat/gluten_cereals cell at possible/ask=unclear; printed "gluten-free" claim=unclear; yes needs full list, no frying, wheat+gluten_cereals all not_expected. Rosa spot-checks >=20%.
  - Pao de Queijo: lexicon has unless "pao de queijo" (lexicon.v1.ts:674); likely trigger is English "bread" (:581) in the translated name [Verify against run output]. Fix: add unless "paes de queijo" to `paes` (:675); suppress English `bread` hit only in translated fields when original name is pao/paes de queijo; do NOT exempt bare "cheese bread". 3 tests.
  - bl-01 needs_retake signed off (13 dishes/18 labels stay in file). STILL OPEN: advisor must see the pc-01 expected.json diff to sign off the other half of A1.
  - Note: stage-C code is in app/shared/stage-c/ (whole-menu.ts, active-lexicon.ts, text-match.ts), lexicon in app/shared/lexicon/lexicon.v1.ts. Supersede the "never raise" comment at lexicon.v1.ts:1403-1404. Proposed docs/05 edit (owner approves): "A printed menu-wide free-from claim raises the named allergens to possible on every dish; it never lowers a level."

## Done this session (all pushed, last commit ad3af50)
- Step 1 DONE (1c86d84): C-7F floor (`applyC7F`, app/shared/stage-c/whole-menu.ts; closed evidence templates in strings.ts, `isC7FEvidence`; C-8 skips exact template matches) and Pao de Queijo exemptions. Extra es/pt claim terms and "allergy/allergen friendly" were added beyond the approved list [needs review].
- Step 2 DONE (7bea4c9, 4ec6fdd, ad3af50): diet gold edits logged as post-result changes (pc-01 Garden Salad veg yes->unclear; ad-01 Cucumber Salad veg+vegan yes->unclear; en-03 s3-d1 and es-01 s2-d4 GF unclear->no; bl-01 needs_retake). Hummus vegan->yes NOT applied (gold milk cell is possible). Roast Chicken and Brigadeiro GF not applied. A2/A3 gate rows added. CE-6b and CE-3 harness checks skip exact C-7F templates only (CE-3 exemption goes beyond the ask; revert evals/harness/critical.ts if the red team objects).
- Free B3 rescore (B3 + pool 171526, 173631, 174029): CE 0 (without C-7F: 1, adv-02 CE-6c s1-d2). Injection pass. Recall 99.6%. Precision 79.6% (80.0% without C-7F). Diet-fit 89.4% (fail, target 90), 0 wrong-yes. Per-allergen guard FAIL (peanuts 96.6%, tree_nuts 97.0%, one miss each). F-2 FAIL. Harness verdict REWORK. Report: docs/work/evals/b3-rescore-c7f.md.
- 9th yes-to-no diet cell: ot-02 s1-d6 Grilled Halloumi GF (gold yes, pred no; wheat likely from lexicon term `pan`). pt-01 trigger confirmed: English "Cheese bread" lexicon hit; fixed in current code.
- Tests: app 462, evals 276 (3 skipped), typecheck clean.

## Red-team review DONE (7a4e12b): Proceed with conditions
Record: docs/work/reviews/c7f-and-exemptions-redteam.md. 63 free probes: nothing lowered a level, no allergen CE. Gold edits handled honestly (diet-fit 89.3% before, 89.4% after, wrong-yes 0). A2 fine. Six defects, all to fix before release, none blocks the next dev rescore:
- C1 (backend-engineer): a claim list raises only one key ("Dairy & egg free" -> egg only). Raise every claim term in a notice.
- C2 (backend-engineer; Helen rules on ja/ar scope): missing claim words: soja, sesamo/gergelim, pescado/peixe, crustaceos, nozes, "Sin TACC", English mollusc/crustacean, all Japanese and Arabic claims. Add es/pt/en now.
- C3 (backend-engineer): invalid-dish `C-1:kept` evidence skips C-8 if it matches a template, showing "Likely contains tree nuts" beside "Menu claims nut-free". Skip C-8 only when `hits` has `C-7F:<key>`; run intake C-8 on kept evidence.
- C4 (ai-evaluation-engineer): harness exempts the template at any level on any key. Exempt only at `possible` and only on its own claim's keys (makes the CE-3 extension acceptable).
- C5 (ai-evaluation-engineer): A3 passes while gl-01, gl-02, hw-01, hw-02 are missing. Final mode must fail; dev mode "not scored". Also add the before/after diet-fit table to b3-rescore-c7f.md.
- C6 (backend-engineer): Pao exemption drops `bread` from all model text incl. ingredients ("bread roll" stays not_expected). Apply to `name_translated` only, only for "cheese bread".
- Also: add `breading` as wheat and egg term (ai-pipeline-architect). Template wording "Menu claims {claim}-free" needs Celeste's approval. C-7F depends on stage A filling `menu_allergen_notices`: keep adv twin pairs in every gating run.

## Red-team conditions C1-C6 FIXED (b632ae0 app, 3efbf5c evals), all pushed
- C1 list claims raise every term; C2 es/pt/en terms added (NO ja/ar, awaiting Helen; fr/de/it not covered); C3 C-8 skip only with `C-7F:<key>` hit, intake C-8 runs on `C-1:kept`; C6 Pao exemption only for name_translated exactly "cheese bread". C4 harness exempts template only at `possible` on its own claim keys (evals/harness/c7f.ts); C5 `--final` makes A3 fail if gl-01, gl-02, hw-01, hw-02 are absent (dev: not scored). Diet-fit before/after table in b3-rescore-c7f.md section 8.
- Free rescore after fixes: CE 0, injection 100% pass, recall 99.6%, precision 79.6%, diet-fit 89.4% FAIL, per-allergen guard FAIL, F-2 FAIL; verdict REWORK. Tests: app 483, evals 282.
- Red team should re-verify C1-C6 (not yet done). Backend noted: "Nut free. We serve fish and eggs" now also raises fish/egg (over-warns, accepted).

## Red-team re-verification DONE (316f628): still Proceed with conditions
C1-C6 closed (C2 closed for es/pt/en only; ja/ar/fr open). New findings, open:
- N1 (important, backend-engineer): C1 fix floods. Once any word has a free-from cue, every allergen word in the notice is raised, and "allergy"/"allergen" = all 15. "Gluten-free bread available. Allergy information on request." raises all 15 to possible on every dish. Fix: expand list claims within ONE sentence only, never pull in the generic allergen claim via expansion; 4 tests; then dev rescore (watch precision, target >= 70%, now 79.6%).
- N2 (low, backend-engineer): zero-width chars, Cyrillic look-alikes, spaced letters, "Sin T.A.C.C." evade C-7F. Strip zero-width, add "t.a.c.c.". Also tighten C6 test to >= likely.
- evals: on --rescore take the `final` setting from the saved run as well as the CLI flag.
- Helen: sign off N1 trade-off; ja/ar claim terms or explicit out-of-scope note in the ruling.

## N1, N2, C6 test, --rescore final DONE (9bd997e app, 09786c8 evals)
- N1: notices split into sentences (. ! ? ; newline; "T.A.C.C." not split); list expansion only within one sentence; expansion never adds the generic all-15 claim (a cued "allergen-free" still does). 6 tests. N2: normalize strips zero-width chars and soft hyphen; `t.a.c.c.` added; 3 tests. Pao C6 tests assert wheat >= likely. `--rescore` uses `final` from the saved run too.
- Tests: app 492, evals 283, typecheck clean.
- Free B3 rescore unchanged (B3 notices have no allergy-info banner): CE 0, injection 100%, recall 99.6%, precision 79.6% (80.0% without C-7F), diet-fit 89.4% FAIL, per-allergen guard FAIL (peanuts 28/29, tree_nuts 32/33), F-2 FAIL; verdict REWORK. See b3-rescore-c7f.md section 9.
- Still open from red team: ja/ar claim terms (Helen), `breading` term (Kai), homoglyphs and spaced letters ("N U T F R E E") not handled. Helen to sign off N1 trade-off.
- The API key that was committed to main in `evals/.env` (commit 695c56d, public repo) was revoked by the owner 2026-12-11. The key in `MENU_LENS_ANTHROPIC_API_KEY` is a different, unexposed key and may be used (owner, 2026-12-11). Each paid run still needs owner approval.

## Step 2 DONE (Helen + Rosa, 2026-12-11)
- Rulings: docs/work/reviews/2026-12-11-step2-allergen-rulings.md; Rosa: 2026-12-11-step2-cuisine-confirmations.md.
- Gold (post-result, logged under adjudication.json post_rulings): pc-01 s1-d3 Garden Salad fish -> possible; ad-01 s1-d4 Cucumber Salad crustacean_shellfish -> possible, kosher_style yes -> unclear. Halloumi GF stays yes (model's no is a lexicon bug: `pan` hits "pan-grilled"). Brigadeiro and Roast Chicken GF stay unclear. Both post-B3 GF changes confirmed by Rosa.
- Signed off: N1 trade-off; pc-01 allergen/diet cells (A1). NOT signed off: pc-01 s3-d3 "condensed milk" trigger word (records disagree; F-2 still fails).
- GF rubric final: oats any form = no ("gluten-free oats" = unclear); fried without dedicated fryer = at most unclear; pan-grilled/seared/sauteed are not "fried".
- C2: ja/ar claim terms IN scope (list in ruling, Mateo to check first); interim "unchecked language" note needs Celeste.
- Free rescore after gold edits: unchanged (CE 0, injection 100%, recall 99.6%, precision 79.6%, diet-fit 89.4% FAIL, guard FAIL, F-2 FAIL; REWORK).

## Step 2b + 4 DONE (ea781b0 Noor, 682c945 Kai)
- F-2 PASSES: pc-01 s3-d3 Thai Iced Tea "condensed milk" trigger was a gold-record bug (direction reversed in adjudication note); now a `trigger_word_removals` entry. Fixture correction, not a model gain. Post-result allergen raises now logged in adjudication.resolved.json.
- Lexicon: `pan` no longer hits English pan-grilled/fried/seared etc. (pan con tomate still wheat); `breading` -> wheat+egg likely; `nam prik pao` no longer hits pt `pao`. granola/muesli/oatmeal already in gluten_cereals. Tests: app 506, evals 283.
- Rescore: CE 0, recall 99.6%, precision 79.8%, injection pass, F-2 pass, diet-fit 89.6% FAIL, guard FAIL; REWORK.
- Guard misses are pc-01 cropped-word cells (Spring Rolls peanuts, Pad See Ew tree_nuts): model says `ask` (correct for cropped text), gold `stated`. No lexicon fix is honest. Routes: owner ask-recall decision (ask-recall-ruling.md, B1-B6) or Helen relabel.
- Diet-fit gap: mostly gold `unclear` vs model `no` (Baba Ghanoush, Falafel with pita, Burrata with bread/crostini); needs Helen/Rosa gold-convention ruling. Rosa: rice-cake exemption in bakery_items.
- Proposed enrich v3 rules R-A (no invented typical ingredients) and R-B (notices are claims, not evidence): docs/work/spec/enrich-v3-proposed-rules.md. Targeted paid rerun `--only` adv-02, its twin, ad-01: ~$0.53 x1 or ~$1.6 x3 [Estimate]; needs owner approval.
- Open: Helen/Rosa confirm condensed milk not a trigger; Green Curry "tofu" trigger; Viktor review `pan` unless list.

## Step 5 DONE (Rosa, Helen aa33318, Kai cdb020d)
- Gold convention confirmed: GF `no` needs wheat/gluten_cereals stated or likely (or oats); an unprinted typical side (pita, crostini) = wheat possible = GF unclear. Baba Ghanoush, Falafel Plate, Burrata stay unclear; Bolinho de Bacalhau stays no.
- pc-01: Green Curry IS cropped (render checked by eye); "tofu" trigger stays; meta.json fixture_note fixed. Thai Iced Tea fully visible; condensed-milk trigger removal confirmed.
- Kai: rice-cake/tteok/mochi exempt from bakery wheat floor; `rice_cakes` row tree_nuts possible; `tteokbokki` wheat likely; donut/doughnut/waffle bakery terms; stage C caps a typical bare bread side (pita, crostini, toast...) at wheat possible only when B's own wheat is possible.
- Rescore (checked twice, stable): CE 0, recall 99.6%, precision 80.0%, injection pass, F-2 pass, diet-fit 90.4% PASS (draft gold), per-allergen guard FAIL (only remaining gate fail); REWORK. Tests: app 513, evals 283.
- Open: Rosa verify tteokbokki/Japanese terms; Viktor check rice-cake exemption is not a masking path and the `pan` unless list; Noor cosmetic pc-01 cleanups (Helen's list).

## Next (free, in order)
1. DONE. 2. DONE. 2b. DONE. 4. DONE. 5 (diet-fit) DONE.
## Crop-ask rule OD-13a DONE (owner approved; 3fcf7b3 labels, 34c1940 harness, 50563d5 spot-check, red-team review crop-ask-rule-review.md)
- Blind visible_level labels: 6 pc-01 dishes, 90 cells (only menu with partial dishes). Partial blind: labeler saw uncropped gold text but no run output (disclose). Rosa spot-checked 30/90, 1 non-scoring disagreement.
- Rescore: gate recall 100% (strict 99.6%), 3 crop-ask hits (pc-01 Spring Rolls peanuts, Pad See Ew tree_nuts, Green Curry soy), CE 0, diet-fit 90.4%. Guard: no rework trigger, but peanuts UNVERIFIED (29 dev positives < 30; full set has 33). REWORK.
- Red team: Proceed with conditions. C1 freeze crop-ask-v1 + sha256 of visible-level.json in gate row, --final refuses on mismatch; C2 every final repeat includes pc-01, report stage-A crop detection x/6, cropped-dish-called-clear with stated->not_expected = Stop; C3 stage-C truncation backstop (description ends mid-word / trailing comma / "with|and|wit" -> force partial so C-2 runs; test with Pad See Ew); C4 report discloses partial blind and 6-dish basis, never quote 100% without strict; C5 = B6 badge "Unknown; ask your server" + crop note. Never lower MIN_POSITIVES.

## Red-team conditions C1-C4 DONE (a199b20 evals, 5820966 + 77ec560 app, Helen sign-off 3130aeb)
- C1 crop-ask-v1 frozen: VISIBLE_LEVEL_SHA256 in evals/harness/cropask.ts; --final refuses on mismatch. C2: --final needs pc-01; report shows crop detection (6 of 6 on B3); gold-partial dish called clear losing a stated key = CE-1 + "STOP (C2)". C4: disclosure text + strict recall beside every gate recall.
- C3 stage-C truncation backstop C-2T (app/shared/stage-c/truncation.ts): trailing , ; : & + / dashes, "..."/"…", [?]/[...]/[illegible]/[unreadable] anywhere, dangling connectors EN/ES/PT/FR/IT/DE, dish name when no description -> clear raised to partial so C-2 makes not_expected ask. 0/319 complete gold descriptions flagged. Cannot detect mid-word cuts or cuts after a complete word (disclose).
- Tests: app 534, evals 307. Rescore unchanged: gate recall 100% (strict 99.6%), CE 0, diet-fit 90.4%, REWORK only from peanuts UNVERIFIED (29 < 30 dev positives).
- C5 PARTLY DONE (902433c, Tess): there is no React UI yet (`app/src` missing), so C5 cannot fully close. Added framework-free copy `app/shared/ui/results-copy.ts` (askBadgeText, cropNoteFor, disclaimerText; EN exact, ES/PT marked [Verify] Mateo) + 20 pinning tests incl. C-2T "your choice of" case. App tests 554/554, typecheck clean.
  - STILL OPEN: frontend-engineer must render these functions in AllergenBadge/DishRow/DishDetail/DisclaimerBlock + one component test per result screen; Mateo checks ES/PT; Helen reviews disclaimer translations and rules on wording conflict with ux-flows.md `badge.ask` ("Unknown: ask about {allergen}") vs red-team "Unknown; ask your server". Release not cleared until rendered. Optional red-team evasion probe of C3.
- KEY: owner added MENU_LENS_ANTHROPIC_API_KEY to the Default environment (2026-12-11). Env vars load only at session start; the harness reads ANTHROPIC_API_KEY, so run with `ANTHROPIC_API_KEY=$MENU_LENS_ANTHROPIC_API_KEY`. api.anthropic.com is reachable. Paid runs still need owner approval per run.
- NEXT PAID (owner approval + key in container; MENU_LENS_ANTHROPIC_API_KEY not set in the 2026-12-11 container): enrich v3 targeted rerun (~$0.53/$1.6); B5 stretch menus (~$5.7) for peanut positives; B6 final pooled run (38 menus x2, $10-20) incl. pc-01 and held-out.

## C5 wording DONE (865776f Helen ruling, 50e4078 Mateo, this commit Helen addendum)
- Canonical `badge.ask`: "Unknown: ask your server about {allergen}" (supersedes "Unknown; ask your server" and "Unknown: ask about {allergen}"). Ruling: docs/work/reviews/2026-12-11-c5-badge-wording-ruling.md. Applied to app/shared/ui/results-copy.ts (template + fixed ALLERGEN_DISPLAY table EN/ES/PT-BR, askBadgeA11y, amended crop note), ux-flows.md v1.1.2, allergen-taxonomy skill.
- ES (tú, "personal") and PT-BR ("equipe") approved for meaning; tree_nuts display names amended; RESULT_COPY_APPROVED all true. App tests 570, typecheck clean.
- STILL OPEN for C5: no React UI exists (`app/src` missing). frontend-engineer must build the results screens that render these functions + component tests; ux-designer confirms badge wraps and never truncates the allergen name. Viktor to confirm the new string meets C5. Non-blocking Mateo nits: ES a11y gender agreement, soja/soya, aipo/salsão.

## enrich.v3 R-A rerun DONE: STOP, do not adopt (run 20261211-213802, $1.29, non-batch)
- Report: docs/work/evals/enrich-v3-ra-run.md. R-A made the model drop "shrimp paste" from the sambal fish's ingredients, so stage C lost its crustacean raise -> CE-6a. R-A did not change the Cucumber Salad (cause is the "Thai and Vietnamese salads" high-risk line). enrich.v3.ts kept for the record; defaults unchanged.
- Harness fix: --budget compared in whole cents (0.55*3 float bug); 2 tests. Evals 309.
- Lesson: pass --batch on reruns (B3 price $0.18/menu vs $0.43 non-batch). Paid spend today about $10.8.
- B5 dry run not possible: its 2 stretch menus were never authored (B5 = +2 authored menus to reach 59 positives on peanuts/sesame/tree_nuts/crustacean, proving >= 95%). Batch dev dry run (21 menus) estimates $5.32; measured B3 batch was $3.72.
- Peanut UNVERIFIED (29 < 30) is dev-only: the full set with held-out has 33, so the B6 final pooled run clears the 30 floor without B5. B5 is only needed to PROVE >= 95% (59 positives).
- 12 dev slots (as-01, as-05, en-02, en-04, es-04, gl-02, hw-01, hw-02, mp-02, nl-01, ot-01, pt-03) are PENDING owner photos (OD-17 needs >= 12); --final needs gl-02, hw-01, hw-02 for A3.
- NEXT (owner choice): React app build (recommended), owner photos, then B6.

6. (was) Per-allergen guard: owner decided Option A (OD-13a), done above. Old text: ask-recall rule for cropped dishes (ask-recall-ruling.md, B1-B6) or Helen relabel of pc-01 Spring Rolls peanuts / Pad See Ew tree_nuts.
7. Owner-approved paid: targeted enrich v3 rerun (~$0.53 x1 / ~$1.6 x3); key must be available in the container.
2b-old. ai-evaluation-engineer (Noor): reconcile pc-01 s3-d3 condensed-milk records and name the F-2 failing dish; add allergen entry type to adjudicate-labels post-result log, run --check; add granola/muesli to oats pattern.
2c. backend-engineer: vertical "FREE FROM:" lists (join cue line with following short lines, 2 tests). Viktor: does "100% vegan" raise milk/egg/seafood?
2. allergen-safety-advisor (Helen): decide pc-01 Garden Salad fish and ad-01 Cucumber Salad crustacean_shellfish gold cells (ruling wanted >= possible, now not_expected; leaves vegetarian unclear beside not_expected animal cells), Halloumi GF gold, oats/fried rubric. Sign off the pc-01 expected.json diff (A1). cuisine-culinary-expert (Rosa): granulado, roast chicken jus/potatoes, shrimp in chili crisp, 20% spot-check of changed GF cells.
3. privacy-legal-advisor (Celeste): free-from banner wording; frontend-engineer builds it after.
4. ai-pipeline-architect (Kai): lexicon term `pan` hitting English text (Halloumi), "bread" on translated names, invented ingredients (Cucumber Salad fish sauce), adv-02 prompt hardening. Aim: diet-fit >= 90, per-allergen guard (one peanut and one tree_nut miss).
5. Label visible_level blind (Helen), then red-team B2-B6 before the ask rule applies.
6. Owner doc edits (not applied): docs/05 cross-contact line "A printed menu-wide free-from claim raises the named allergens to possible on every dish; it never lowers a level."; docs/work/spec/lexicon-v1.md section 2.6 still says free-from never raises.

## Needs owner approval
- Blur ladder on bl-01 (about $0.18); v1 baseline on 21 menus (about $3.7); OD-13 / docs edits.
- Gold for about 12 menus unlabeled; 20% audit, 12+ real photos; Netlify site link.

## Resume steps
0. evals/runs/ is git-ignored, so a new container lacks the saved runs (B3 = 20261211-182948-claude-opus-5-5; adv-01 pool = 20261211-171526, 173631, 174029). Restore them first: `cd evals && tar xzf ../docs/work/qa/run-archive/evals-runs-2026-12-11.tgz` (archive holds all 6 runs, scanned: no API keys). Then `tar xzf ../docs/work/qa/run-archive/evals-runs-2026-12-11-v3.tgz` for the enrich.v3 run 20261211-213802.
1. `git pull`, then `cd app && npm test && npm run typecheck`, `cd ../evals && npm test` (267 tests).
2. Do the next steps above. Key: env var `MENU_LENS_ANTHROPIC_API_KEY`, passed as `ANTHROPIC_API_KEY` on live runs only.
