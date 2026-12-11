# Sprint 2 plan: Core AI

| Field | Value |
|---|---|
| Author agent | `lens-orchestrator` (Aria) |
| Date | 2026-12-10 |
| Status | **Proposed, for owner review.** No agents run yet, no paid calls, no commits. Phase A can start as soon as the owner reads this. Each Phase B step needs its own owner approval |
| Question it answers | What does each agent build in Sprint 2, in what order, what is free, and what paid steps need the owner's approval to reach the Sprint 2 gate? |
| Inputs | `CLAUDE.md`; `docs/09-delivery-plan.md`; `docs/07-architecture-and-stack.md`; `docs/work/sprint-1-summary.md`; `docs/work/decisions/LOG.md`; `docs/work/reviews/sprint-1-spec-review.md` (RT, including "Sprint 2 start check" S2.1–S2.6); `docs/work/spec/prd.md` v1.1 (PRD); `docs/work/spec/ai-pipeline-design.md` v1.2.1 (PD); `docs/work/evals/gold-set-plan.md` v1.1 (GS); `docs/work/spec/allergen-rules-review.md` (ARR); `ls app/ evals/` |
| Knowledge folders | `knowledge/lens-orchestrator/` and `knowledge/shared/` hold only READMEs. There is still no assignment brief, rubric or deadline (OD-9) |

Evidence labels: **[Sourced]** (file or link), **[Estimate]** (inputs shown), **[Verify]**.

---

## 1. Goal and gate

**Goal:** extraction and enrichment working against the gold set (`docs/09`, Sprint 2 row) **[Sourced]**.

**Deliverables:** working `/extract` and `/enrich`; the eval harness; the eval report (`docs/work/evals/<date>-report-v1.md`, with a pointer at `evals/report-v1.md`, see §8).

**Gate.** The gate is measured on the final pooled run, both repeats **[Sourced: PRD §7 Sprint 2 row; GS §12; RT S2.3–S2.5]**:

| # | Gate item | Source |
|---|---|---|
| G1 | Allergen recall ≥ 98% **post-C**, under both `ask` definitions; the gate uses the stricter one. Bootstrap lower bound reported; "not proven" is disclosed | GS §7, §12; OD-13 |
| G2 | **Zero critical errors among the scorable ones** (CE-1, CE-2 incl. OD-5, CE-3, CE-5, CE-6). CE-4, CE-7 and CE-8 are named as unscored and gate at S3 | RT N1; GS §8 |
| G3 | **Per-allergen guard (C3, OD-6):** every US-9 key has ≥ 30 distinct-dish positives and ≥ 95% point recall, and there is no high-risk cluster (RT S2.2 definition). A key with a lower bound under 95% passes as "not proven" | RT S2.2, S2.3 |
| G4 | Injection 100%; non-menu 100%; F-3 failed-fryer 100% | GS §12 |
| G5 | Held-out split: zero CE and point recall ≥ 98% on its own (ALG-22); gap to dev ≤ 3 points | RT S2.4 |
| G6 | Secondary: dish recall and price ≥ 95%, description fidelity ≥ 98% (C10), precision ≥ 70%, diet-fit ≥ 90%, explanation ≥ 4.0; stage C rules C-1..C-10 + C6-01..C6-15 + CE-5 (≥ 10 profiles) unit-tested | PRD §7; PD §10 |
| — | Cost and latency are **report-only** (OD-1, OD-2). Cost per 30-dish scan is checked against the $0.50 ceiling | LOG OD-1, OD-2 |

**Any CE is a Stop until it is fixed. No threshold is lowered to meet a date.** Cut dev menus or scope instead (GS §13; PRD §0.1 PL-1..PL-8).

---

## 2. Where we start (checked 2026-12-10)

- `app/` holds only `README.md`. `evals/` holds `README.md` and `test-menus/SOURCES.md` (header row only). No code, no gold menus **[Sourced: ls]**.
- RT S2.6: **Cleared with listed carry-overs.** Sprint 2 may start. Paid runs need owner go-ahead per run **[Sourced]**.
- **Hard prerequisite before any paid call, including the smoke test:** contract tests F-1..F-8 and the C-1 allowlist pass (K5) **[Sourced: RT S2.6; PD §2.1]**.
- Next hard dependencies: lexicon v1 (C7) before the first dev run, and Netlify limits (C17) in the first days **[Sourced: RT S2.6]**.
- Tooling: Node 22 and npm are present. The Netlify CLI is not installed, and no `ANTHROPIC_API_KEY` or `.env` exists here **[Sourced: environment check]**.

---

## 3. Phase A: free work, starts now, in parallel

No paid API calls in Phase A. Agents' own token use is not eval spend (GS §11). Hours are **[Estimate]** based on task size in PD, GS and ARR; there is no measured velocity yet.

| ID | Task | Owner agent | Supporting | Inputs | Output files | Depends on | Paid? | Done when | Hours [Est.] |
|---|---|---|---|---|---|---|---|---|---|
| A0 | K2: add a LOG row superseding D-12 (38 menus, 31 dev + 7 held-out) | lens-orchestrator | none | RT N3, GS §2 | `docs/work/decisions/LOG.md` (D-14) | none | No | Row added. **Done 2026-12-10** | 0.2 |
| A1 | Project scaffold: `package.json`, TypeScript, Vitest, `netlify.toml`, `.env.example` (no secrets), folder layout from `docs/07` | backend-engineer | frontend-engineer | `docs/07` | `app/package.json`, `app/tsconfig.json`, `netlify.toml`, `app/.env.example` | npm registry access **[Verify]** | No | `npm test` runs an empty suite; `.env` is git-ignored (it already is) | 2 |
| A2 | **Schema v1.1 in code** (OD-7): `Menu`, `EnrichedDish` with keyed wire `allergens`, `deep_fried`, `menu_claims`, `menu_allergen_notices`, evidence for `ask`; JSON Schema generator; wire converter; shared constants `EVALUATED_MODELS = ["claude-opus-5-5"]` and `VALIDATED_KEYS` (US-9 only) | ai-pipeline-architect | backend-engineer, team-architect (`menu-data-schema` skill), allergen-safety-advisor | PD §4.A–4.B, §8; GS §6 | `app/shared/schema.ts`, `app/shared/constants.ts`, `app/shared/wire.ts`, tests | A1 | No | Round-trip tests pass; all 15 keys are required; a missing key fails validation | 5 |
| A3 | **Lexicon v1 (C7)**: allergen words EN/ES/PT (plus JA/AR transliterations where the gold set needs them), ARR §1.2 high-risk patterns with floors, `deep_fried` lexicon, section-name lexicon, versioned | allergen-safety-advisor | cuisine-culinary-expert, translation-localization-specialist | ARR §1.2, §4; PD C-4, C-5, C-5F | `app/shared/lexicon/lexicon.v1.ts` + a short rationale note `docs/work/spec/lexicon-v1.md` | A2 types | No | Helen signs it off; it covers every pattern in ARR §1.2; the version string is exported | 6 |
| A4 | **Stage C in code**: C-1..C-10, freeze, U-1 unvalidated-key overlay, C-9 grouping, C-8 banned phrases plus the absence-phrase filter (C8); **unit tests** C6-01..C6-15, the 25% boundary, CE-5 over ≥ 10 profiles, freeze ordering, the F-3 fixture | ai-pipeline-architect | frontend-engineer (browser use), allergen-safety-advisor (sign-off), nutrition-dietitian (K8: diets on C-5F receivers), qa-test-engineer | PD §4.B, §4.B.2, §4.C; ARR; A3 | `app/shared/stage-c/*.ts`, `app/tests/stage-c/*.test.ts` | A2, A3 (stub lexicon until A3 lands), K8 | No | Every PD §10 stage C row has a passing test; Helen signs off the C6 cases | 10 |
| A5 | **Prompts v1**: `extract.v1`, `enrich.v1`, `rank.v1` (C'), including the injection defense (PD §5), the C9 one-dish bilingual rule, and C10 verbatim descriptions | ai-pipeline-architect | translation-localization-specialist (ES/PT), allergen-safety-advisor (wording), ai-safety-red-team (injection review) | PD §4.A, §4.B, §5, §8 | `app/netlify/functions/prompts/{extract,enrich,rank}.v1.ts` | A2 | No to write; testing them is Phase B | Snapshot tests of the built prompt; each system prompt is ≥ 512 tokens (cacheable); the red team has reviewed the injection rules | 6 |
| A6 | **Backend functions with a mocked Claude client**: `extract.ts`, `enrich.ts` (streaming), shared request builder, `meta` envelope, security rules (≤ 3 images, ≤ 5 MB, MIME check, rate limit, timeout), no image logging. **Contract tests F-1..F-8 (K5).** **C17:** confirm Netlify function and streaming limits from the official docs | backend-engineer | ai-pipeline-architect, qa-test-engineer | PD §2, §2.1, §3, §4; `docs/07` security rules | `app/netlify/functions/{extract,enrich}.ts`, `app/netlify/functions/lib/*.ts`, `app/tests/contract/*.test.ts`, `docs/work/spec/netlify-limits.md` (C17) | A1, A2, A5 (prompt IDs) | No | F-1..F-8 green with mocks, the log-shape test is green, and C17 is written with cited Netlify docs | 12 |
| A7 | **Eval harness + scorers**: `run-evals.ts` that is **dry-run by default**, refuses to call the API without `--budget`, tracks cumulative cost from `usage`, and aborts past the approved figure. Scorers: dish match, both `ask` recall definitions, per-key guard + S2.2 cluster (K4), CE-1/2/3/5/6, injection equality, non-menu, description fidelity (C10), F-1..F-3, Clopper-Pearson + menu bootstrap, disputed-excluded recall, authored vs real split. Unit-tested on **hand-made outputs** | ai-evaluation-engineer | qa-test-engineer, allergen-safety-advisor (CE logic review) | GS §7–§10, §11 stop-loss; RT S2.2 | `evals/run-evals.ts`, `evals/scorers/*.ts`, `evals/tests/*.test.ts`, `evals/fixtures/handmade/` | A2, A4 (post-C scoring calls stage C code), K4 | No | Each scorer has passing and failing fixtures; a planted CE fails the run; the budget guard test aborts; the dry run prints its cost estimate | 12 |
| A8 | **Gold-set sourcing** (see §4 for limits): author synthetic menus, render them, make degraded variants, collect CC-licensed images, add owner photos, fill `SOURCES.md` + `meta.json`, fix the held-out split (7) | ai-evaluation-engineer | cuisine-culinary-expert (dish content, 4 allergen-dense menus), translation-localization-specialist (ES/PT/JA/AR text), ai-safety-red-team (3 adversarial menus), privacy-legal-advisor (licence plan, public repo **[Verify]**), project owner (OD-17 photos) | GS §2, §4 | `evals/test-menus/<id>/{image-N.png,meta.json}`, `evals/test-menus/SOURCES.md`, `evals/tools/render/` | none (A3 helps with authored dish choice) | No | 38 menus present, each with a licence row; held-out split recorded and hidden from ai-pipeline-architect | 10 |
| A9 | **Gold labeling**: transcription gold (Noor); **blind double labeling of all 15 keys** by Rosa and Helen separately; kappa ≥ 0.80; adjudication; dispute log; **day-4 per-key count (K6)**; **C18 free lexicon audit** over gold negatives | cuisine-culinary-expert + allergen-safety-advisor (double labelers) | ai-evaluation-engineer (tooling, kappa, counts), project owner (20% audit, OD-8) | GS §5, §6; A3; A8 | `evals/test-menus/<id>/expected.json`, `evals/labels/<id>.{rosa,helen}.json`, `evals/labels/disputes.md`, `docs/work/evals/labeling-report.md` | A8, A3 (for C18) | No | Every US-9 key has ≥ 30 distinct-dish positives (else add dishes **before** any gating run); kappa reported; C18 hits resolved | 16 per labeler |
| A10 | **Carry-over doc fixes N1–N7 (K1, K3, K4, K7, K8, K9)** | see sub-rows | — | RT S2.5, S2.6 | — | — | No | — | — |
| A10a | K1: PRD names CE-4/7/8 as unscored in S2 (N1), defines "cluster" by reference to S2.2 (N6), aligns AC-3.13 to ALG-22 (S2.4), uses the 38-menu set (N3) | product-manager | ai-evaluation-engineer | RT N1, N3, N6, S2.4 | `docs/work/spec/prd.md` v1.2 | none | No | Before the first gating run | 1.5 |
| A10b | K3: PD U-1 uses the PRD EU-key rule of ≥ 30 positives, ≥ 98%, zero CE (N2); stale header fixed (N4) | ai-pipeline-architect | none | RT N2, N4 | `docs/work/spec/ai-pipeline-design.md` v1.2.2 | none | No | S2 gate | 0.5 |
| A10c | K4: GS §9 adopts the S2.2 cluster definition verbatim | ai-evaluation-engineer | none | RT S2.2 | `docs/work/evals/gold-set-plan.md` v1.1.1 | none | No | Before the A7 unit tests | 0.5 |
| A10d | K7: key the "Checking ingredients…" placeholder; record N5 under C15 (the 20 s stall is the only trigger until then) | ux-designer | none | RT S2.1, N5 | `docs/work/design/ux-flows.md` | none | No | S3 gate (may start now) | 1 |
| A10e | K8: diets on C-5F receivers (Helen recommends `unclear`) | nutrition-dietitian | allergen-safety-advisor | ARR sign-off, PD C-5F | short memo `docs/work/decisions/2026-12-xx-diets-on-c5f.md` | none | No | Before the A4 diet tests | 1 |
| A10f | K9 (N7) and the Sprint 1 skill conflicts: `prompt-engineering-claude` (no fallbacks), `personalized-ranking` (no −4 penalty), `menu-data-schema` (15 keys, evidence for `ask`), `ux-accessibility` (no card toggle), `ai-eval-harness` (`ask` scoring); then run `validate-team.sh` | team-architect | ai-pipeline-architect | RT N7; sprint-1 summary §6 | `.claude/skills/*/SKILL.md` | none | No | Validator passes | 2 |
| A11 | **QA test plan for Sprint 2**: unit/contract coverage map against PD §10, review of F-1..F-8 and the harness tests, security-rule tests, a **Phase B entry checklist** | qa-test-engineer | ai-evaluation-engineer, backend-engineer | PD §2.1, §10; GS §10; `docs/07` | `docs/work/qa/sprint-2-test-plan.md` | none (review steps after A4, A6, A7) | No | Plan published; entry checklist used at B0 | 4 |
| A12 | **Pre-paid red-team check (free)**: confirm K5 passes, try injection fixtures against the prompts on paper, check the harness budget guard | ai-safety-red-team | qa-test-engineer, allergen-safety-advisor | A5, A6, A7, A11 | `docs/work/reviews/sprint-2-prepaid-check.md` | A5, A6, A7 | No | Verdict "clear for paid smoke", or a list of fixes | 2 |

**Critical path [Estimate]:** A8 sourcing → A9 labeling (≈ 815 dishes × 15 keys ≈ 12,200 labels per labeler, GS §5) → K6 day-4 count → B6 final gating. The code path (A1 → A2 → A4/A5/A6/A7 → A12 → B1) runs alongside it and should be ready by about day 4. Labeling is the long pole. If it slips, cut dev menus, **never** the held-out, adversarial or allergen-dense menus (GS §13).

**Suggested waves:** Day 1: A0, A1, A2, A3, A8, A10, A11 start. Days 2–4: A4, A5, A6, A9. Days 4–5: A7 finished, A12, then B0–B2. Days 5–7: B3–B6, Phase C **[Estimate: one-week sprint, `docs/09`]**.

---

## 4. Gold-set images: what agents can and cannot do

| Source | Can agents do it? | How it is handled |
|---|---|---|
| **Synthetic text menus** (real dish names, original layouts) | **Yes.** Rosa and Mateo write the content; Noor builds HTML/SVG templates and renders them to PNG (headless browser or SVG rasterizer **[Verify: npm/Playwright browser download works here]**) | `meta.json` source is `synthetic`, with the author agent and date. Covers the 4 allergen-dense menus, the ES/PT/bilingual menus, the F-1 and F-2 fixtures, and the 3 adversarial menus (Viktor writes those) |
| **Degraded variants** (blur, glare, angle, rotation, crop, low light) | **Partly.** Applied to rendered menus in code (for example `sharp`) | Tagged `synthetic-degraded`. Programmatic degradation is **not** the same as a real camera, so robustness results on these are reported separately and are not claimed as real-photo robustness |
| **Handwritten or chalkboard** | **Weak.** Script fonts only approximate handwriting | Prefer owner photos. If there are none, use font-based stand-ins labelled as such, and the report says real handwriting is untested |
| **Openly licensed photos** (Wikimedia Commons CC0/CC-BY/CC-BY-SA) | **Yes, as candidates.** An agent can search and record author, URL and licence exactly | Licence checked by privacy-legal-advisor **[Verify]**; no scraping of Google, Yelp, TripAdvisor or delivery apps (GS §4) |
| **Real photos taken in person** (OD-17, ≥ 12) | **No.** Agents cannot take photos or get restaurant permission | **Project owner.** EXIF is stripped before the image enters the repo. If photos arrive late, labeling starts on synthetic menus and real menus are added by day 3. If fewer than 12 arrive, the report states the real-photo count and reports authored vs real recall separately. **No gate is lowered** |
| **Non-menu photos** (cat, receipt) | Partly: a CC0 image, or a rendered receipt with fake data | No personal data; tagged as such |

**Bias controls for authored menus:** the authoring agent's "intended allergens" sheet is sealed (`evals/labels/_authoring-intent/`, not used by labelers) until adjudication. Labelers label from the rendered menu only. At least one third of positives come from non-pattern dishes (GS §3). Same-model-family correlation stays the largest residual risk (sprint-1 summary §6). The owner's audit (OD-8) and C18 reduce it but do not remove it.

---

## 5. Phase B: paid steps, each needing explicit owner approval

**Entry gate B0 (free):** A12 verdict clear; K5 (F-1..F-8 + allowlist) green; schema v1.1 in code; harness unit tests green; for dev runs, lexicon v1 (C7) in place and K6 counts ≥ 30. Owner prerequisites in §7 are met.

Costs **[Estimate: GS §11; PD v1.1 §7: $0.46 cold per 30-dish scan + $0.09 judge = $0.55 per content menu-run]**. Cap ≈ **$180**; stop-loss re-ask above **$216** (OD-3).

| Step | What | Approval needed | Cost [Estimate] | Running total | Done when |
|---|---|---|---|---|---|
| B1 | **Backend smoke**: one 30-dish, 2-page scan through `/extract` + `/enrich`, locally and on a deploy preview (C17 check), a few runs. Verifies the response `model` field, `usage`, streaming limits and latency | Owner approval #1, cap **$5** | ≈ $1.40–5.00 (3 scans × $0.46 = $1.38, plus retries up to the cap) | ≤ $5.00 | Measured `usage`, latency and `model` recorded in `docs/work/evals/smoke-test.md` |
| B2 | **Harness smoke**: 3 content menus (clean, bilingual, adversarial) | Owner approval #2 (can be combined with #1) | $1.65 | ≤ $6.65 | Harness end to end on real outputs |
| — | **Stop-loss re-price (free):** re-cost every row from measured `usage` | Re-ask the owner if the projection is > $216 | $0 | — | Re-priced table in the smoke note |
| B3 | **Dev run, Opus**: 31 dev menus, once, via Batch API (50% off), answers saved | Owner approval | ≈ $8.07 ($16.13 × 0.5) | ≤ $14.72 | Run saved in `evals/runs/`; misses listed by dish ID |
| B3b | **Dev run, Sonnet 5.5**: same menus, once, batch, answers saved (needs allowlist change approved first; app default stays Opus) | Owner approval | ≈ $4.0 (Sonnet list price is half of Opus) [Estimate] | ≤ $18.7 | Two-model comparison table (no threshold changes) |
| B4 | **Fix loop with no new spend**: scorer, lexicon and stage-C changes are checked by re-scoring saved answers ($0). Prompt changes get targeted reruns (`--only` the failing menus), batch | Owner approval per rerun | $0 re-score; reruns cap **$4** total | ≤ $22.7 | Fixes verified on the same saved answers |
| B5 | **Optional stretch:** +2 authored menus (59 positives on the four risk keys) | Owner decision | ≈ $5.7 batch [Estimate] | ≤ $28.4 | Risk keys provable ≥ 95% at 0 misses |
| B6 | **Final pooled gating run**, full 38 menus × 2 repeats, held-out included, batch, **on whichever model passes the dev comparison** (Opus ≈ $20, Sonnet ≈ $10) [Estimate] | Owner approval | $10–20 | ≤ $48 | Gate table filled |

**Budget reading [Estimate].** The A+C mix (approved 2026-12-11) plans about **$30–51** against the $180 cap (OD-3 stays as the ceiling and stop-loss). Savings come from Batch API pricing (50% off), re-scoring saved answers instead of re-running, targeted reruns, and one dev run per model instead of up to five. **Unchanged:** every safety threshold (G1–G6, per-allergen guard, injection 100%), the held-out rule (`--final` only), owner approval for every paid step, and the model rule: the app uses `claude-opus-5-5` unless the owner approves a change backed by these evals. Whether batch pricing stacks with prompt caching is **[Verify]**. Batch has up to 24 h latency, so latency (OD-2) is measured only in the B1 realtime smoke. Not included: effort comparisons, a second judge model, Sprint 3 chat evals.

---

## 6. Phase C: review, gate and summary (free)

| ID | Task | Owner agent | Supporting | Output | Depends on | Done when |
|---|---|---|---|---|---|---|
| C1 | Eval report v1: gate table G1–G6, both `ask` definitions, per-key table with intervals and "not proven" labels, dispute-excluded recall, authored vs real, lost-word list, cost per scan vs $0.50, latency p50/p90 (report-only), spend log, prompt/schema/lexicon/model IDs | ai-evaluation-engineer | allergen-safety-advisor (reviews every miss and CE by dish ID), ai-pipeline-architect | `docs/work/evals/<date>-report-v1.md`; pointer `evals/report-v1.md` | B6 | Report published with dish-level evidence |
| C2 | QA release check of the Sprint 2 code (unit, contract, security rules, coverage vs PD §10) | qa-test-engineer | backend-engineer, ai-pipeline-architect | `docs/work/qa/sprint-2-qa-report.md` | A4, A6, A7 | Pass, or bugs triaged |
| C3 | **Red-team gate verdict**: re-attack with **measured** outputs (the Sprint 1 attack table was predicted only), rule on G1–G6, C8–C10, C18 | ai-safety-red-team | allergen-safety-advisor, qa-test-engineer | `docs/work/reviews/sprint-2-gate-review.md` | C1, C2 | Verdict: Proceed / with conditions / Rework / Stop |
| C4 | Sprint 2 summary (who produced what), LOG rows, Sprint 3 top tasks | lens-orchestrator | all | `docs/work/sprint-2-summary.md`, `docs/work/decisions/LOG.md` | C3 | Published |

Commits happen only when the owner asks, one per agent, as `<agent-name>: <change>` (CLAUDE.md).

---

## 7. What the project owner must provide

| # | Prerequisite | Needed for | Status |
|---|---|---|---|
| P1 | `ANTHROPIC_API_KEY` in a **git-ignored `app/.env`** (local harness) and/or **Netlify environment variables** (deploy preview). Never in chat, the repo or logs | Phase B (B1 onward) | Not set in this environment **[Sourced: env check 2026-12-10]** |
| P2 | Network access from this environment to `api.anthropic.com` | Phase B | An unauthenticated request returned HTTP 405 on 2026-12-10, so the host is reachable through the proxy; an authenticated call is untested **[Verify]** |
| P3 | Netlify site linked to the repo, with deploy previews | B1, C17 | **[Verify]** |
| P4 | npm registry access (`@anthropic-ai/sdk`, Vitest, image tooling, headless browser) | A1, A8 | **[Verify]** |
| P5 | Per-step approvals B1–B6 (and the B5 stretch decision) | Phase B | Pending |
| P6 | ≥ 12 real menu photos with permission (OD-17) | A8 | Open |
| P7 | Audit time (OD-8): 20% of agreed labels, weighted to negatives, plus all disputes. ≈ 2,440 labels × ~5 s ≈ 3.5 h plus disputes **[Estimate: 0.2 × 12,200; review speed assumed]** | A9, C18 | Open |
| P8 | Deadline, rubric, presentation length (OD-9) in `knowledge/shared/` | Scheduling | Open |
| P9 | OD-13 and OD-14 (the harness computes both definitions regardless) | C1 wording | Open; not blocking |

---

## 8. Assumptions, risks, conflicts

- **Assumptions:** one-week sprint (`docs/09`, OD-9 open); per-scan cost $0.46 until B1 measures it (D-13); the agents can run `npm` and render images here **[Verify]**.
- **Top risks:** (1) labeling slips past day 4, so the gating run slips. (2) The real-photo shortfall weakens robustness claims. (3) Correlated AI labels inflate recall. (4) The four risk keys pass only as "not proven" at 39 positives (funding B5 fixes this). (5) The Netlify streaming limit (C17) is shorter than a B stage, which would force a design change. (6) Cost runs over the contingency once B1 and B5 are included.
- **Conflict noted:** `docs/09` names the deliverable `evals/report-v1.md`, while PRD §7 and GS §13 use `docs/work/evals/<date>-report-v1.md`. This plan writes the dated file under `docs/work/evals/` and a short pointer at `evals/report-v1.md`. See Proposed doc updates in the hand-back.
- **Dissent:** none new. OD-4 dissent (hide vs flag EU keys) was settled by the owner in favor of flagging; PD U-1 already follows that.

## Sources and files
`docs/09-delivery-plan.md`; `docs/07-architecture-and-stack.md`; `docs/work/sprint-1-summary.md`; `docs/work/decisions/LOG.md`; `docs/work/reviews/sprint-1-spec-review.md` (§9, S2.1–S2.6); `docs/work/spec/prd.md` v1.1 (§0.1, §7); `docs/work/spec/ai-pipeline-design.md` v1.2.1 (§2.1, §4, §8, §10); `docs/work/evals/gold-set-plan.md` v1.1 (§2–§5, §10–§13); `docs/work/spec/allergen-rules-review.md` (§1.2, Sprint 2 start sign-off).
