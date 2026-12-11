# Decision log

| Field | Value |
|---|---|
| Owner | `lens-orchestrator` (Aria) |
| Created | 2026-12-10 (Sprint 1 close) |
| Status | Living document. Append new rows; never delete. When a decision is reversed, add a new row and mark the old one "Superseded by D-xx". |

Status values:
- **Decided:** agreed by the named agents, within their authority. It does not change `docs/01-09` or any cost, model or threshold setting.
- **Proposed, awaiting owner:** needs the project owner's approval. Owner IDs (OD-n) match `docs/work/sprint-1-summary.md` §5.

Abbreviations: ARR = `docs/work/spec/allergen-rules-review.md`, PD = `docs/work/spec/ai-pipeline-design.md` v1.1, PRD = `docs/work/spec/prd.md`, UX = `docs/work/design/ux-flows.md`, GS = `docs/work/evals/gold-set-plan.md`, RT = `docs/work/reviews/sprint-1-spec-review.md`.

## Sprint 1 decisions (agent-level)

| ID | Date | Decision | Decided by / agents involved | Status | Source |
|---|---|---|---|---|---|
| D-01 | 2026-12-10 | **Sprint 1 gate: Proceed with conditions (C1–C19).** The gate passes under `docs/09`. The verdict falls to Rework if any S2-start condition is open when labeling or a paid run starts | ai-safety-red-team; lens-orchestrator recorded it | Decided | RT §1, §9 |
| D-02 | 2026-12-10 | **Possible/Ask dishes are never picks.** They go under "Ask your server first". Picks come only from dishes where every profile allergen is `not_expected` and every selected diet is `yes`. The −4 penalty is removed | allergen-safety-advisor (rule), ai-pipeline-architect (PD S.9 #1), ux-designer, product-manager (D-4), ai-safety-red-team | Decided (stricter rule). Owner confirmation tracked as OD-12; skill update pending with team-architect | ARR R3, ALG-4/5; PD S.9 #1; PRD D-4 |
| D-03 | 2026-12-10 | **Floor for unknown or partly legible dishes:** legibility `partial` or `unclear` turns every `not_expected` into `ask` (C-2). A failed, refused, timed-out or un-evaluated-model dish gets every key at `ask` (C-3) | allergen-safety-advisor, ai-pipeline-architect | Decided | ARR ALG-15/18; PD S.9 #2, #13 |
| D-04 | 2026-12-10 | **Per-dish fail-safe replaces the whole-menu error in `docs/07`**, subject to conditions C6 (fryer rule) and C16 (whole-menu error above 25% failed **[Estimate]**) | ai-pipeline-architect, allergen-safety-advisor, product-manager (NFR-S2), ai-safety-red-team (approval) | Decided by the agents. The `docs/07` text change awaits the owner (OD-18) | PD §4.B C-3; RT §7 |
| D-05 | 2026-12-10 | **Freeze before picks:** levels freeze only after C-5, C-7 and the diet step run on the whole menu. Until then, `not_expected` shows "Checking allergens…". Picks, chat and the server card wait for the freeze | allergen-safety-advisor, ai-pipeline-architect, ai-safety-red-team | Decided. ux-designer must align (C2) | PD S.9 #7; RT 6.7e |
| D-06 | 2026-12-10 | **Code floors are mandatory:** the C-4 keyword backstop over 4 fields, C-6 derived keys, C-7 menu-wide notices, C-8 banned phrases over all model text. Menu free-from claims never lower a level | allergen-safety-advisor, ai-pipeline-architect | Decided. Lexicon v1 not yet written (C7) | PD S.9 #5, #6, #11, #12 |
| D-07 | 2026-12-10 | **Model allowlist:** a response from a model not in `EVALUATED_MODELS` never supplies allergen levels or free text. **Fail closed:** no `fallbacks` until model reporting is verified **[Verify]** | ai-pipeline-architect, ai-safety-red-team | Decided (C5) | PD S.9 #9; RT C5 |
| D-08 | 2026-12-10 | **The gate stays post-C:** allergen recall ≥ 98% and zero CE-1..CE-8, with raw stage B and ask rate reported alongside. No threshold lowered | allergen-safety-advisor, ai-pipeline-architect, ai-evaluation-engineer, product-manager, ai-safety-red-team | Decided (the CE-2 scope is OD-5) | PD S.9 #16; PRD §6; RT §9 |
| D-09 | 2026-12-10 | **Chat shows post-C badges** (not stage B), with a neutral fallback and a code-appended footer. The ARR wording that says "stage B" is to be fixed | ai-pipeline-architect, ai-safety-red-team (ruling) | Decided | PD S.9 #10; RT 6.7a |
| D-10 | 2026-12-10 | **Server card is always bilingual (no toggle)**, built from a fixed template with no severity line. Cards in other languages are marked "not reviewed" and include the English text | allergen-safety-advisor, ai-pipeline-architect, product-manager, ai-safety-red-team | Decided. The UX wireframe and the `ux-accessibility` skill must align (C13) | ARR §4.3; PD S.9 #14; PRD §8 |
| D-11 | 2026-12-10 | **Device cache holds raw stage B output only.** C-1..C-9 always re-run with the current lexicon | ai-pipeline-architect, allergen-safety-advisor | Decided | PD S.9 #15 |
| D-12 | 2026-12-10 | **Gold set is 34 menus** (28 dev + 6 held-out), more than the ≥ 20 in `docs/06` | ai-evaluation-engineer, product-manager, ai-safety-red-team | Superseded by D-14. The `docs/06` text awaits the owner (OD-18) | GS §2; RT 6.7j |
| D-13 | 2026-12-10 | **Cost estimate of record is $0.43–0.46 per 30-dish scan** **[Estimate: PD v1.1 §7]** until measured `usage` replaces it. The figures $0.16 and $0.164 are superseded | ai-pipeline-architect, ai-safety-red-team (ruling) | Decided as the planning figure. The ceiling is OD-1 | PD §7; RT 6.1 |
| D-14 | 2026-12-10 | **Gold set is 38 menus (31 dev + 7 held-out, about 815 dishes)**, adding 4 authored allergen-dense menus so every US-9 key reaches ≥ 30 positives (C3). Supersedes D-12 | ai-evaluation-engineer (GS v1.1), ai-safety-red-team (ruling N3, carry-over K2); lens-orchestrator recorded it | Decided. D-12 marked superseded; PRD update is K1 (product-manager) | GS v1.1 §2–§3; RT S2.5 N3, S2.6 K2 |

## Pending owner decisions

| ID | Date raised | Decision proposed | Agents involved | Status | Source |
|---|---|---|---|---|---|
| OD-1 | 2026-12-10 | **Cost ceiling:** ≤ $0.50 hard ceiling, $0.40 target, $0.20 stretch, plus a list of prohibited levers. *Dissent:* PRD proposed a $0.40 ceiling | product-manager, ai-pipeline-architect, ai-safety-red-team | Decided 2026-12-10 (see Owner decisions, decided) | PRD D-1; RT O1, 6.1; PD Q1 |
| OD-2 | 2026-12-10 | **Latency split:** "first enriched dish rendered" (≤ 15 s target, feasibility warning) and full menu (plan for ≤ 90 s). Both report-only in Sprint 2. *Dissent:* PRD proposed ≤ 60 s for the full menu | product-manager, ai-pipeline-architect, ai-safety-red-team | Decided 2026-12-10 (see Owner decisions, decided) | PRD D-1; PD §6, Q2; RT O2, 6.2 |
| OD-3 | 2026-12-10 | **Eval budget cap of about $180**, with a stop-loss after the smoke run **[Estimate: RT 6.3]**. GS $73 is invalid; PRD $144 is the floor | ai-evaluation-engineer, product-manager, ai-safety-red-team | Decided 2026-12-10 (see Owner decisions, decided) | PRD D-1; RT O3 |
| OD-4 | 2026-12-10 | **Always check all 15 keys** (agreed by all). Unvalidated EU keys are selectable but treated as `ask` (red team), or hidden (PRD D-7). *Open dissent* | allergen-safety-advisor, ai-pipeline-architect, product-manager, ai-safety-red-team | Decided 2026-12-10 (see Owner decisions, decided) | ARR Q2; PD S.9 #4, Q6; PRD D-7; RT O4, 6.6 |
| OD-5 | 2026-12-10 | **CE-2:** a gold `likely` on a high-risk pattern shown as `not_expected` counts as a critical error | allergen-safety-advisor, ai-safety-red-team | Decided 2026-12-10 (see Owner decisions, decided) | ARR Q1; PRD Q3; RT O5 |
| OD-6 | 2026-12-10 | **Per-allergen Rework rule (C3)** as a formal gate | ai-safety-red-team, ai-evaluation-engineer | Decided 2026-12-10 (see Owner decisions, decided) | RT O6, C3 |
| OD-7 | 2026-12-10 | **Schema v1.1** (`deep_fried`, `menu_claims`, `menu_allergen_notices`, evidence for `ask`, keyed `allergens`), approved before the first dev eval run | ai-pipeline-architect, allergen-safety-advisor | Decided 2026-12-10 (see Owner decisions, decided) | PD Q4; RT O7 |
| OD-8 | 2026-12-10 | **Human review:** owner gold audit of ≥ 20%, weighted to negatives (C18), and an allergist or dietitian review (C19), or disclosure that the rules are unreviewed | allergen-safety-advisor, ai-evaluation-engineer, ai-safety-red-team | Proposed, awaiting owner | ARR Q6; PRD Q4; RT O8 |
| OD-9 | 2026-12-10 | **Add the deadline, rubric and presentation length** to `knowledge/shared/` | all | Proposed, awaiting owner | PRD Q5; RT O9 |
| OD-10 | 2026-12-10 | **Reword the value proposition:** "Snap any menu. Know what's in it, what to ask, and what to order, in seconds." | product-manager, ux-designer, allergen-safety-advisor | Proposed, awaiting owner (`docs/01` is protected) | PRD D-2; UX §14 |
| OD-11 | 2026-12-10 | **Usability:** 3 sessions by the Sprint 3 gate and 5 in total, plus a badge-comprehension probe with ≥ 10 people | product-manager, ux-designer, ai-safety-red-team | Proposed, awaiting owner | PRD D-3; RT 6.4, C14 |
| OD-12 | 2026-12-10 | **Confirm D-02** (Possible/Ask never picks). No "strict mode" in MVP | product-manager, allergen-safety-advisor | Proposed, awaiting owner | PRD D-4, W3; ARR Q3 |
| OD-13 | 2026-12-10 | **`ask` counts as a recall hit** (post-C, all gold dishes in the denominator, precision ≥ 70%). Gate on the stricter of the two definitions until ARR §6 is fixed | product-manager, allergen-safety-advisor, ai-evaluation-engineer, ai-safety-red-team | Proposed, awaiting owner | PRD D-5; RT 6.5 |
| OD-14 | 2026-12-10 | **Gold tie rule takes the higher level**, with a dispute log and a recall figure that excludes disputed labels | product-manager, allergen-safety-advisor, ai-evaluation-engineer | Proposed, awaiting owner | PRD D-6; RT 6.7b |
| OD-15 | 2026-12-10 | **Defer the severity line on the server card** until an allergist reviews the wording | allergen-safety-advisor, product-manager | Proposed, awaiting owner | ARR Q4; PRD C6 |
| OD-16 | 2026-12-10 | **Allergens outside the 15 keys are out of MVP scope**, with an "unchecked allergens" note | allergen-safety-advisor, product-manager | Proposed, awaiting owner | ARR Q5; PRD W4 |
| OD-17 | 2026-12-10 | **Owner photographs ≥ 12 real menus with permission** for the gold set (licensing **[Verify]**, privacy-legal-advisor) | ai-evaluation-engineer, product-manager | Proposed, awaiting owner | PRD Q10; GS §4 |
| OD-18 | 2026-12-10 | **Approve the proposed `docs/01-09` and `docs/work/README.md` updates** listed in Sprint 1 | all spec authors, ai-safety-red-team | Proposed, awaiting owner | PRD §13; ARR §9; UX §14; GS §15; RT §13 |

## Owner decisions (decided)

Decided 2026-12-10 by the project owner, accepting the team recommendation in `docs/work/sprint-1-summary.md` §5. Recorded by lens-orchestrator.

| ID | Date | Decision | Decided by / agents involved | Status | Source |
|---|---|---|---|---|---|
| OD-1 | 2026-12-10 | **Cost ceiling:** ≤ $0.50 hard ceiling per 30-dish scan, $0.40 target, $0.20 stretch. Prohibited levers: never drop keys, floors C-1..C-8, the freeze or the fail-safe; effort or model changes only after an eval run. Over the ceiling, cut scope. PRD $0.40 ceiling rejected | Project owner on team recommendation; product-manager, ai-pipeline-architect, ai-safety-red-team | Decided | Sprint-1 summary §5; PRD D-1; RT O1, 6.1; PD Q1 |
| OD-2 | 2026-12-10 | **Latency report-only in Sprint 2.** Plan full menu ≤ 90 s; keep "first enriched dish ≤ 15 s p50" as a target with a feasibility warning; gating values set from measured data. PRD ≤ 60 s rejected | Project owner on team recommendation; product-manager, ai-pipeline-architect, ai-safety-red-team | Decided | Sprint-1 summary §5; PRD D-1; PD §6, Q2; RT O2, 6.2 |
| OD-3 | 2026-12-10 | **Sprint 2 eval budget cap about $180** **[Estimate: RT 6.3]**, with stop-loss: re-price from measured `usage` after the smoke run; re-ask the owner if the projection is > 20% over. Each paid run still needs owner go-ahead (CLAUDE.md) | Project owner on team recommendation; ai-evaluation-engineer, product-manager, ai-safety-red-team | Decided | Sprint-1 summary §5; PRD D-1; RT O3 |
| OD-4 | 2026-12-10 | **Always enrich all 15 keys.** Unvalidated EU keys are selectable but flagged; their `not_expected` is treated as `ask` (never a Best match) until the key passes the gate. Red-team option chosen; PRD D-7 "hide" option rejected (dissent recorded) | Project owner on team recommendation; allergen-safety-advisor, ai-pipeline-architect, product-manager, ai-safety-red-team | Decided | Sprint-1 summary §5; ARR Q2; PD S.9 #4, Q6; PRD D-7; RT O4, 6.6 |
| OD-5 | 2026-12-10 | **CE-2 extension:** a gold `likely` on a high-risk pattern shown as `not_expected` is a critical error | Project owner on team recommendation; allergen-safety-advisor, ai-safety-red-team | Decided | Sprint-1 summary §5; ARR Q1; PRD Q3; RT O5 |
| OD-6 | 2026-12-10 | **Per-allergen Rework rule C3 adopted as a formal gate** | Project owner on team recommendation; ai-safety-red-team, ai-evaluation-engineer | Decided | Sprint-1 summary §5; RT O6, C3 |
| OD-7 | 2026-12-10 | **Schema v1.1 approved** (`deep_fried`, `menu_claims`, `menu_allergen_notices`, evidence for `ask`, keyed `allergens`), before the first dev eval run | Project owner on team recommendation; ai-pipeline-architect, allergen-safety-advisor | Decided | Sprint-1 summary §5; PD Q4; RT O7 |

**Sprint 2 start-blocker cleared (2026-12-10), pending conditions C1–C6.** OD-1..OD-7 are decided. Sprint 2 start still requires the S2-start conditions C1–C6 (RT §9; sprint-1 summary §4) to be met before gold labeling or any paid run; otherwise D-01 falls to Rework. OD-8..OD-18 remain open.

| OD-15 | 2026-12-11 | **Eval cost plan: Option A + C mix.** Batch API runs (50% off), re-scoring saved answers, targeted reruns, one dev run per model (claude-opus-5-5, claude-sonnet-5-5), final gate on whichever passes. Est. $30–51 (OD-3 cap unchanged). Safety thresholds unchanged. App model stays claude-opus-5-5 unless owner approves a change backed by evals; each paid step still needs separate approval and the API key | Project owner (relayed); lens-orchestrator | Decided | `docs/work/sprint-2-plan.md` §5 |
| OD-19 | 2026-12-11 | **claude-sonnet-5-5 added to EVALUATED_MODELS for the eval-only comparison**; app stays on claude-opus-5-5 | Project owner; lens-orchestrator | Decided | OD-15 |
| OD-16 | 2026-12-11 | **Lean mode** adopted (commit 5d06a13): one agent per task, reviews only at gates, no duplicate labeling passes | Project owner (relayed); team-architect | Decided | CLAUDE.md "Lean mode" |
