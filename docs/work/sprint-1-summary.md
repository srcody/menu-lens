# Sprint 1 summary: Spec

| Field | Value |
|---|---|
| Author agent | `lens-orchestrator` (Aria) |
| Date | 2026-12-10 |
| Status | **Final.** Sprint 1 is closed. Sprint 2 may start only after the S2-start conditions below are met. |
| Question it answers | What did the team produce in Sprint 1, did the Sprint 1 gate pass, what must the project owner decide, and what are the first Sprint 2 tasks? |
| Inputs | `CLAUDE.md`; `docs/09-delivery-plan.md`; `.claude/skills/build-sprint/SKILL.md`; the six Sprint 1 files in the table in section 3; `git log`. `knowledge/lens-orchestrator/` and `knowledge/shared/` hold only READMEs, so there is no assignment brief, rubric or deadline yet. |

Evidence labels: **[Sourced]** (file or link), **[Estimate]** (inputs shown), **[Verify]**.

---

## 1. Goal
Decide exactly what to build (`docs/09`, Sprint 1 row) **[Sourced]**. Deliverables: PRD, AI pipeline design, UX flows and gold-set plan, plus an allergen rules review that the other specs build on. No code was written and no paid API calls were made.

## 2. Gate result
- **Verdict: Proceed with conditions.** Given by `ai-safety-red-team` (Viktor) with **Medium** confidence (`docs/work/reviews/sprint-1-spec-review.md` §1) **[Sourced]**.
- **The gate passed under `docs/09`.** The gate there is "Red-team review of the spec: Proceed or Proceed with conditions" **[Sourced]**.
- **One PRD exit criterion is only partly met.** PRD §7 also requires owner decisions D-1 to D-7 to be recorded in `docs/work/decisions/LOG.md`. They are now recorded there, but as **Proposed, awaiting owner**. None has been decided yet.
- **The pass has a time limit.** The red team says the verdict falls to **Rework** if any S2-start condition is still open when gold labeling or a paid run begins (review §1).
- **No safety threshold was lowered.** The gate stays at allergen recall ≥ 98% post-C, zero critical errors and injection 100% (review §9) **[Sourced]**.

## 3. Who produced what

| Wave | Agent | Deliverable | File | Commit |
|---|---|---|---|---|
| 1 | `allergen-safety-advisor` (Helen) | Allergen taxonomy (15 keys), 5 confidence levels, exact wording, banned phrases, ALG-1..22, CE-1..CE-8 | `docs/work/spec/allergen-rules-review.md` | `9bdab72` |
| 1 | `ux-designer` (Mika) | Screens, flows, text wireframes, error states, copy keys, WCAG 2.2 AA checklist, usability plan | `docs/work/design/ux-flows.md` | `e2b831d` |
| 1 | `ai-pipeline-architect` (Kai) | Pipeline design v1.0 (A→E, API settings, latency and cost budgets) | `docs/work/spec/ai-pipeline-design.md` | `535fb89` |
| 1 | `ai-evaluation-engineer` (Noor) | Gold-set plan: 34 menus, about 750 dishes, sample size, labeling, scorers, eval budget | `docs/work/evals/gold-set-plan.md` | `9e501c6` |
| 2 | `allergen-safety-advisor` (Helen) | Allergen safety section folded into the pipeline design, with conflict table S.9 (**16 conflicts**) | `docs/work/spec/ai-pipeline-design.md` | `f228a9f` |
| 2 | `product-manager` (Jordan) | PRD: MoSCoW scope, US-1..US-10, NFRs, release criteria per sprint, owner decisions D-1..D-7 | `docs/work/spec/prd.md` | `d48ab00` |
| 3 | `ai-pipeline-architect` (Kai) | Pipeline design **v1.1**, resolving all 16 S.9 conflicts (3 resolutions still need owner approval: #4 via Q2, #8 and #12 via schema v1.1) | `docs/work/spec/ai-pipeline-design.md` | `57ce262` |
| 4 | `ai-safety-red-team` (Viktor) | Gate review: verdict, 12 hidden assumptions, 23 attack scenarios, conditions C1–C19, owner decisions O1–O10 | `docs/work/reviews/sprint-1-spec-review.md` | `b59f00d` |
| close | `lens-orchestrator` (Aria) | This summary and the decision log | `docs/work/sprint-1-summary.md`, `docs/work/decisions/LOG.md` | not committed |

## 4. Red-team conditions
The review lists **19 conditions**. **C1–C6** are the ones due at Sprint 2 start (in full or in part). **S2-start** means before gold labeling or any paid run.

| # | Condition (short) | Owner agent | Due |
|---|---|---|---|
| C1 | Publish gold-set plan **v1.1**: CE-1..CE-8; `ask` = hit with the stricter-of-both rule; higher tie rule plus a recall figure without disputed labels; all 15 keys labelled; re-priced budget; new latency and cost rows; per-allergen reporting; description-fidelity scorer; bilingual, cropped-description and failed-fryer fixtures | ai-evaluation-engineer | **S2-start** |
| C2 | UX adopts the freeze rule (PD S.9 #7): one keyed "Checking allergens…" string until the freeze; picks, chat and card disabled until then; S6/S7 wireframe and §3.3 updated | ux-designer | **S2-start** (spec); tested at S3 gate |
| C3 | Per-allergen guard: report recall with an interval for every US-9 key, with ≥ 30 positives per key. A key at < 95% recall, or a cluster of misses on peanut, sesame, tree nuts or crustaceans, means **Rework** even if pooled recall passes | ai-evaluation-engineer, allergen-safety-advisor | Plan at **S2-start**; applied at S2 gate |
| C4 | PRD v1.1: D-1 and NFR-C1/T1/T2 moved to PD v1.1 figures and the owner's decisions; NFR-T1 renamed "first enriched dish rendered"; list of prohibited cost and latency levers added; D-1..D-7 recorded in the LOG | product-manager | **S2-start** |
| C5 | Fail closed on fallback: no `fallbacks` on stages A, B, D or E until it is verified that the response `model` field reports the serving model; the `EVALUATED_MODELS` allowlist always stays | ai-pipeline-architect, backend-engineer | **S2-start** |
| C6 | Fail-safe and cross-contact: C-4 and the `deep_fried` lexicon still run on C-3 dishes; a failed fried dish raises every other fried dish to ≥ `ask` on all keys; a banner shows when any dish failed | ai-pipeline-architect, allergen-safety-advisor | Spec at **S2-start**; unit test at S2 gate |

Later conditions, in brief:
- **S2:** C7 lexicon v1 is due before the first dev run. C17 confirming Netlify limits is due in the first days.
- **S2 gate:** C8 absence-phrase filter, C9 bilingual one-dish rule, C10 description fidelity, C18 gold-negative audit.
- **S3 gate:** C11 chat adversarial set, C12 reviewed server-card glossaries, C13 wording and wireframe fixes, C14 badge-comprehension probe with ≥ 10 people, C15 slow-request thresholds from measured p75/p90, C16 abuse limits and spend cap.
- **S4 gate:** C19 professional review, or disclose that the rules are unreviewed.

Full table: review §9.

## 5. Owner decisions needed
This table merges PRD D-1..D-7, red-team O1–O10, allergen Q1–Q6 and pipeline open questions, with duplicates removed. The IDs match `decisions/LOG.md`. "Team recommendation" is the combined position. Any disagreement between agents is listed in the Dissent column.

**Update 2026-12-10:** the project owner accepted the team recommendations for OD-1..OD-7; recorded as Decided in `decisions/LOG.md`.

| ID | Decision | Merged from | Team recommendation | Dissent / note |
|---|---|---|---|---|
| OD-1 | Cost ceiling per 30-dish scan | D-1, O1, PD Q1 | **≤ $0.50 hard ceiling**, $0.40 target, $0.20 stretch. Prohibited levers: never drop keys, floors C-1..C-8, the freeze or the fail-safe. Change effort or model only after an eval run. Over the ceiling, cut scope (2 pages, chat off) | PRD proposed a $0.40 ceiling, based on PD v1.0 ($0.37). Red team: $0.40 sits below the v1.1 estimate and invites unsafe cuts. I side with the red team |
| OD-2 | Latency targets | D-1, O2, PD Q2 | **Report-only in Sprint 2.** Plan for a full menu in ≤ 90 s (PD v1.1). Keep "first enriched dish ≤ 15 s p50" as a target with a feasibility warning. Set gating values from measured data | PRD proposed ≤ 60 s for the full menu, below PD's own estimate |
| OD-3 | Sprint 2 eval budget | D-1, O3 | **About $180 cap**, with a stop-loss: re-price from measured `usage` after the smoke run and ask again if the projection is > 20% over | GS $73 is invalid. PRD's $144 is the floor, not the cap |
| OD-4 | Allergen keys | D-7, O4, ARR Q2, PD Q6 | **Always enrich all 15 keys** (agreed by all). Selection: unvalidated EU keys are **selectable but flagged**, and their `not_expected` is treated as `ask` (never a Best match) until the key passes the same gate | **Open dissent.** PRD D-7: hide unvalidated keys. Red team: hiding leaves a mollusc-allergic user with no flag. Both are stricter than today, and the owner picks one |
| OD-5 | Make a gold `likely` on high-risk patterns a critical error (CE-2) | O5, ARR Q1, PRD Q3 | **Yes** (stricter) | none |
| OD-6 | Adopt the per-allergen rule C3 as a formal gate | O6 | **Yes** (stricter) | none |
| OD-7 | Schema v1.1 (`deep_fried`, `menu_claims`, `menu_allergen_notices`, evidence for `ask`, keyed wire `allergens`) | O7, PD Q4 | **Approve before the first dev eval run**, so the baseline is not run twice | none |
| OD-8 | Human review time: owner gold audit of ≥ 20%, weighted to negatives (C18), and allergist or dietitian review of ARR §1.2 and §4 (C19) | O8, ARR Q6, PRD Q4 | Commit the time. If there is no allergist, the demo says the rules are **unreviewed by a licensed professional** **[Verify]** | none |
| OD-9 | Deadline, rubric, presentation length | O9, PRD Q5 | **Needed now.** Add to `knowledge/shared/` | Planning assumes four one-week sprints **[Estimate: docs/09]** |
| OD-10 | Value proposition rewording | D-2 | **"Snap any menu. Know what's in it, what to ask, and what to order, in seconds."** | none |
| OD-11 | Usability sessions | D-3 | 3 by the Sprint 3 gate, 5 in total by Sprint 4, **plus** the badge-comprehension probe (C14) | Red team: 5 sessions cannot measure rare "safe" misreadings |
| OD-12 | Possible/Ask dishes in picks | D-4, ARR Q3 | **Never picks**, shown under "Ask your server first". No "strict mode" in MVP (PRD W3) | none (the skill conflict is in section 6) |
| OD-13 | Does `ask` count toward recall? | D-5 | **Yes**, scored post-C, with all gold dishes in the denominator, precision ≥ 70% with `ask` counted as a flag, and ask rate reported. Until ARR §6 is fixed, the harness computes both definitions and **gates on the stricter one** | GS originally said no. ARR has an internal contradiction (review §6.5) |
| OD-14 | Gold tie rule | D-6 | **Higher level**, with a dispute log, plus a recall figure that excludes disputed labels | GS originally used the lower level |
| OD-15 | Opt-in severity line on the server card | ARR Q4, PRD C6 | **Defer** (Could). Only after allergist wording review | none |
| OD-16 | Allergens outside the 15 keys (coconut, corn, kiwi, alpha-gal) | ARR Q5, PRD W4 | Out of MVP scope, with the "unchecked allergens" note shown | none |
| OD-17 | Owner photographs ≥ 12 real menus with permission | PRD Q10 | Needed for the gold set. Image licensing goes past privacy-legal-advisor **[Verify]** | none |
| OD-18 | Approve the proposed `docs/01–09` updates | all specs | Approve the batch in section 6, row 4 | none |

Smaller questions stay with the agents and do not need the owner:
- PRD Q6: offline capture is blocked in the MVP.
- PRD Q7: allow a re-enrich when the UI language changes, with a note.
- PRD Q8: non-profile allergens appear on dish detail only.
- PRD Q9: for a price range, use the lower bound plus the printed text.

## 6. Open issues

| Issue | Detail | Owner |
|---|---|---|
| **Cost over target** | About **$0.43 warm / $0.46 cold** per 30-dish scan **[Estimate: PD v1.1 §7; A ≈ $0.091 + B ≈ $0.326 + C' ≈ $0.013; cold cache + $0.029]**. That compares with the ≤ $0.20 target in `docs/06` and $0.16 in `docs/04`, both stale. One 150-dish scan costs about $1.35–1.40 **[Estimate: review 4.11]**. Output tokens are about 90% of the cost | ai-pipeline-architect; owner via OD-1 |
| **Latency** | Full menu about **65–125 s** **[Estimate: PD §6, throughput T = 100–50 tok/s, which is Verify]**. First enriched dish about **41–73 s** by the red team's arithmetic **[Estimate: review §6.2]**, against a 15 s target. Netlify streaming limits may be 30–60 s, shorter than one stage **[Verify: C17]** | backend-engineer (C17), ai-pipeline-architect; owner via OD-2 |
| **Eval budget** | Re-estimated at **$160–180** with 30% contingency **[Estimate: 267 menu-runs × $0.46–0.52, review §6.3]**. One full 34-menu run costs about $16–18. Approval is needed before **any** paid run | ai-evaluation-engineer; owner via OD-3 |
| **Proposed `docs/01–09` updates awaiting owner approval** | These come from PRD §13, ARR §9, UX §14, GS §15 and review §13:<br>• `docs/01`: value proposition, five confidence levels, latency/cost/usability metrics; M8 rationale "Turns uncertainty into a safe action" also uses "safe" (orchestrator finding; propose "into a clear next step").<br>• `docs/04`: cost table, Stage C row, fallbacks rule, evidence on detail.<br>• `docs/05`: molluscs/gluten note, badge strings, banned list.<br>• `docs/06`: gate labelled as a decision rather than an Estimate, CE-1..CE-8, post-C scoring, per-allergen reporting, 34-menu gold set.<br>• `docs/07`: per-dish fail-safe.<br>• `docs/08`: free-from claims and the absence-phrase rule.<br>• `docs/09`: Sprint 1 gate note, "3 of 5" usability sessions.<br>• `docs/work/README.md`: file-naming rule. | project owner (OD-18) |
| **Skill conflicts** (team-architect) | • `personalized-ranking` steps 2 and 4–5 still keep Possible/Ask dishes rankable with a −4 penalty. Every spec forbids this (OD-12).<br>• `menu-data-schema` still says "EU additions (EU mode only)" and "every key in the active set". It should say all 15 keys, plus evidence for `ask`.<br>• `ux-accessibility` §6 still has a server-card "show translation" toggle. It should be bilingual always.<br>• `ai-eval-harness` leaves `ask` scoring undefined. | team-architect (Wren) |
| **Spec drift to fix** | • ARR §6 contradicts itself on `ask` and recall; ARR §4.2 and ALG-11 should say post-C, not stage B; ARR §1.1 has a stale $0.007 cost for 15 keys.<br>• UX §3.3 streaming conflicts with the freeze rule; the UX §3.7 card wireframe has a toggle and asks which dishes "don't contain" the allergens.<br>• UX E4 labels 30 s as [Sourced] when it is an [Estimate].<br>• GS still uses $0.164 and "CE pending". | allergen-safety-advisor, ux-designer, ai-evaluation-engineer (C1, C2, C13) |
| **Unmeasured basis** | Every pass in the red-team attack table is *predicted from the spec*. Nothing runs yet | ai-safety-red-team re-attacks in Sprint 2 |
| **Correlated gold labels** | Agents from the same model family label the gold set and are also the system under test. This is the largest risk that can't be fully removed. C18 and C19 reduce it | ai-evaluation-engineer, project owner |
| **No deadline** | Four one-week sprints assumed **[Estimate: docs/09]** | project owner (OD-9) |

## 7. Sprint 2 (Core AI): top 3 tasks
**Blocker before day 1:** owner decisions OD-1 to OD-7, plus C4 (product-manager brings them to the owner). Sprint 2 gate, unchanged: allergen recall ≥ 98% post-C, zero critical errors, injection 100%.

| # | Task | Owner agent | Supporting | Output | Due |
|---|---|---|---|---|---|
| 1 | Publish GS v1.1 (C1, C3 plan, C10 scorer). Build and double-label the 34-menu gold set, run the free gold-negative lexicon audit (C18), and unit-test the harness on hand-made outputs with **no API calls** | ai-evaluation-engineer | allergen-safety-advisor, cuisine-culinary-expert, project owner (audit) | `docs/work/evals/gold-set-plan.md` v1.1, `evals/` | v1.1 at S2-start; labels by about day 4 **[Estimate: GS §11]** |
| 2 | Confirm Netlify limits (C17). Build `/extract` and `/enrich` to fail closed on fallback (C5). Run one 30-dish, 2-page deploy-preview smoke test. **Needs owner approval** for about **$0.50 per smoke scan, under $5 total** **[Estimate: $0.43–0.46 per scan × a few runs]** | backend-engineer | ai-pipeline-architect, qa-test-engineer | `app/netlify/functions/`, smoke-test note | C17 in the first days |
| 3 | Write the stage A/B prompts v1 and schema v1.1. Specify and unit-test floors C-1..C-8, including the C6 failed-fryer rule, the C9 bilingual rule and the C10 cropped-description rule. This needs **lexicon v1 (C7)** from allergen-safety-advisor before the first dev run | ai-pipeline-architect | allergen-safety-advisor (lexicon, C6 sign-off), translation-localization-specialist (es/pt) | `app/netlify/functions/prompts/`, `app/shared/schema.ts`, stage C tests | C6 spec at S2-start; tests at S2 gate |

## 8. How the team worked
Sprint 1 ran in four waves.
- **Wave 1:** four specialists worked in parallel. Helen wrote the allergen rules, Mika the UX flows, Kai pipeline v1.0 and Noor the gold-set plan.
- **Wave 2:** Helen checked Kai's pipeline against her rules and logged **16 conflicts** (S.9). The most serious was that flagged dishes could still become top picks. In the same wave, Jordan wrote the PRD and folded in the allergen and UX inputs.
- **Wave 3:** Kai resolved all 16 conflicts in v1.1. Each resolution went the stricter way, and cost and latency rose because of it.
- **Wave 4:** Viktor attacked the full spec set. He passed it with 19 conditions and kept the disagreements visible: the $0.40 vs $0.50 cost ceiling, and hidden vs flagged EU keys.

Each agent's work has its own commit. No agent lowered a safety threshold to settle a conflict.

## Sources and files
- `docs/09-delivery-plan.md`; `docs/01-product-vision.md`; `docs/06-evaluation-plan.md`; `.claude/skills/build-sprint/SKILL.md`; `.claude/skills/personalized-ranking/SKILL.md`; `.claude/skills/menu-data-schema/SKILL.md`; `.claude/skills/ux-accessibility/SKILL.md`.
- `docs/work/spec/allergen-rules-review.md`, `docs/work/design/ux-flows.md`, `docs/work/spec/ai-pipeline-design.md` (v1.1), `docs/work/evals/gold-set-plan.md`, `docs/work/spec/prd.md`, `docs/work/reviews/sprint-1-spec-review.md`.
- Decision log: `docs/work/decisions/LOG.md`.
