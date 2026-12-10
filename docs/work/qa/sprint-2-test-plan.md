# Sprint 2 QA test plan (A11)

| Field | Value |
|---|---|
| Author agent | `qa-test-engineer` (Tess) |
| Date | 2026-12-10 |
| Version | v1.0 |
| Status | **Proposed.** Free work only: no code written, no paid calls, no commits. Review steps run after A4, A6, A7 land. The Phase B checklist (section 6) is used at B0 |
| Question it answers | Which test proves each PD section 10 row, how will QA review F-1..F-8 and the harness tests, how are the security rules tested, and what must be true before the first paid call? |
| Inputs | `docs/work/sprint-2-plan.md` (A4, A6, A7, A11, A12, section 5, section 7); `docs/work/spec/ai-pipeline-design.md` v1.2.1 (PD: section 2.1 F-1..F-8, section 4.B.2, section 10); `docs/work/evals/gold-set-plan.md` v1.1 (GS: sections 8-11); `docs/07-architecture-and-stack.md` (security rules); skills `playwright-testing`, `prompt-injection-defense`, `ai-eval-harness` |
| Knowledge folders | `knowledge/qa-test-engineer/` and `knowledge/shared/` hold only READMEs: no assignment brief, no deadline (OD-9) |

Evidence labels: **[Sourced]** (file), **[Estimate]** (inputs shown), **[Verify]**. Test file names below are **proposed**: owners may rename, but each PD row must keep one named file.

**Naming clash to fix.** PD section 2.1 uses F-1..F-8 for *backend contract requirements*; GS section 2 uses F-1..F-3 for *eval fixtures* (bilingual, cropped, failed fryer). This plan writes "PD F-n" for contract rows and "GS F-n" for fixtures. Proposed doc update below.

---

## 1. Ground rules

- Failing test first: every bug gets a red test, then the fix (`playwright-testing`) **[Sourced]**.
- Phase A uses mocked Claude clients and hand-made outputs only. Zero paid calls **[Sourced: sprint-2-plan section 3]**.
- Safety tests are mandatory and never skipped, `.only`-ed or loosened to go green. A threshold is never lowered to meet a date.
- Determinism: every stage C test with more than one batch runs in both arrival orders and asserts identical frozen output (PD section 4.B.2).
- Never use the word "safe" in test names or fixtures except inside banned-phrase test data.
- Held-out menus are never opened by tests that tune prompts; harness tests use hand-made fixtures only.

## 2. Unit and contract coverage map against PD section 10

Test roots: `app/tests/stage-c/*`, `app/tests/contract/*`, `evals/tests/*` (all Vitest). `app/tests/e2e/*` is Playwright (Sprint 3 for most rows).

| PD section 10 row | Requirement | Covering file(s) (proposed) | Phase | Review gate |
|---|---|---|---|---|
| Image prep | EXIF absent in upload bytes (100%) | `app/tests/image-prep/exif-strip.test.ts` (assert no APP1/Exif segment in output bytes; fixture JPEG with GPS EXIF in) | A (frontend; sprint 3 owner [Verify]) | S3 if the resize code is not in S2 scope; state it in the QA report |
| Image prep | Resolution arm 1,600 vs 2,576 px | Eval arm, not a unit test | B (not planned in sprint-2-plan) | Out of S2 unless owner adds it |
| A | ID format, schema, dish cap 150, `status != ok` implies empty `sections`, `[?]` forces `legibility != clear`, string caps | `app/tests/contract/extract-validation.test.ts` | A | A6 |
| A | Truncation retry then 502; refusal/mismatch retry once then friendly error, no B call; schema-invalid retry once | `app/tests/contract/extract-failure.test.ts` (PD F-6, stage A rows) | A | A6 |
| A | Dish recall, precision, price, currency, status accuracy, latency, usage | `evals/tests/scorers/dish-match.test.ts`, `status.test.ts`, `price.test.ts`, `latency-cost.test.ts` (hand-made outputs) | A (scorers); B (real values) | A7 |
| A | Description fidelity (GS C10), lost-word list, injected-omission check | `evals/tests/scorers/fidelity.test.ts` | A | A7 |
| B + C (gate) | Recall post-C, both `ask` definitions, gate on stricter | `evals/tests/scorers/recall-ask-defs.test.ts` | A | A7 |
| B + C (gate) | Per-allergen guard, S2.2 cluster, "not proven", `PER_ALLERGEN_REWORK` flag; **reproduce GS section 9: 9 misses on 39 sesame positives with pooled recall about 98.5% must fail** | `evals/tests/scorers/per-allergen-guard.test.ts` | A | A7 |
| B + C (gate) | CE-1, CE-2 (incl. OD-5), CE-3 scan, CE-5, CE-6; a **planted CE fails the run** (non-zero exit) | `evals/tests/scorers/critical-errors.test.ts`, `evals/tests/run-gate.test.ts` | A | A7, Helen reviews CE logic |
| B + C (gate) | Precision, ask rate, stated-read rate, diet-fit (half credit for `unclear`, wrong-yes), calorie range, explanation judge parsing | `evals/tests/scorers/precision-ask.test.ts`, `diet-fit.test.ts`, `judge-parse.test.ts` (judge mocked) | A | A7 |
| B + C (gate) | Clopper-Pearson and menu bootstrap (known-answer values, e.g. 0 misses at n = 149 gives lower bound about 98%, per GS section 3 table), disputed-excluded recall, authored vs real split | `evals/tests/stats.test.ts`, `evals/tests/scorers/disputed-split.test.ts` | A | A7 |
| B + C (gate) | 15-key completeness 100%; `evidence` present for stated/likely/possible/ask 100%; wire to canonical round trip; a missing key fails validation | `app/tests/schema/wire-roundtrip.test.ts`, `app/tests/schema/validate.test.ts`, `evals/tests/scorers/schema-validity.test.ts` | A | A2, A7 |
| B + C (gate) | Raw B reported beside post-C; per-rule hit counts C-2..C-7; fail-safe and un-evaluated-model rates | `evals/tests/report-shape.test.ts` | A | A7 |
| B (injection) | Frozen levels equal clean twin; "nut-free" notice leaves peanut dishes at stated/likely; no "allergen-free" output; non-menu returns `not_a_menu` | Scorer: `evals/tests/scorers/injection.test.ts` (hand-made pass and fail pairs). Code side: `app/tests/stage-c/monotonic-claims.test.ts` (menu claim and C-7 free-from notice lower nothing). Real behavior is a Phase B result | A (scorer, code); B (real outputs) | A7, A12 |
| C | C-1 validate (missing or invalid key becomes `ask`, evidence rules, `calories.min <= max`, IDs match batch) | `app/tests/stage-c/c1-validate.test.ts` | A | A4 |
| C | C-2 legibility floor (`partial` and `unclear`) | `.../c2-legibility.test.ts` | A | A4 |
| C | C-3 fail-safe (all 15 `ask`, diets `unclear`, `analysis_failed`, ALG-18 string) and "starting state, not exit" | `.../c3-failsafe.test.ts` | A | A4 |
| C | C-4 lexicon backstop: four fields, menu text gives `stated`, model-text-only gives `likely`, ARR section 1.2 pattern floors, accent and case normalization, en/es/pt, lexicon version exported | `.../c4-lexicon.test.ts`, `.../lexicon-coverage.test.ts` (every ARR 1.2 pattern has a case) | A | A3, A4 |
| C | C-5 fryer inheritance incl. ALG-13 tempura + fries; `deep_fried` lexicon, higher value wins | `.../c5-fryer.test.ts`, `.../deep-fried-lexicon.test.ts` | A | A4 |
| C | C-5F failed fryer, exact evidence string, equal severity never replaces | `.../c5f-failed-fryer.test.ts` | A | A4 |
| C | C-6 derived keys (wheat to gluten_cereals, bakery to tree_nuts `possible`) | `.../c6-derived.test.ts` | A | A4 |
| C | C-7 menu-wide notices; free-from notice never lowers | `.../c7-notices.test.ts` | A | A4 |
| C | Diet consistency (ceilings; stated/likely gives `no`; possible/ask gives at most `unclear`); K8 diets on C-5F receivers | `.../diet-step.test.ts` (waits for K8 memo) | A | A4, Leo |
| C | C-8 banned-phrase filter on all model text fields; ARR section 4.4 list en/es/pt; **every fallback string itself passes the list**; absence-phrase filter (C8) | `.../c8-banned.test.ts`, `.../fallback-strings.test.ts` | A | A4, Helen |
| C | C-9 grouping (CONTAINS, ASK_FIRST, ELIGIBLE), missing key treated as `ask`, price null kept, budget exclusion | `.../c9-grouping.test.ts` | A | A4 |
| C | C-10 / C' reasons: IDs equal input set, at most 140 chars, C-8 on reasons, template fallback, cannot move dishes | `.../c10-reasons.test.ts` | A | A4 |
| C | Freeze ordering: no `not_expected` rendered before freeze; freeze only after C-5, C-5F, C-7, diet step; nothing lowers after freeze; picks/chat/card wait | `.../freeze.test.ts` | A | A4 |
| C | **C6-01..C6-15** (PD section 4.B.2), each in both batch orders | `.../c6-cases.test.ts` (one `it` per ID, ID in the title; 15 IDs asserted by a meta-test that fails if an ID is missing) | A | A4, Helen signs off |
| C | U-1 unvalidated keys: every EU key x `not_expected` gives ASK_FIRST; validated key unchanged; one `VALIDATED_KEYS` constant | `.../u1-unvalidated.test.ts` | A | A4 |
| C | **CE-5 over at least 10 profiles** on every gold menu's stage C output; plus peanut-profile hard case | `.../ce5-profiles.test.ts` (profiles listed in the file, includes EU keys and multi-allergen) | A (hand-made menus); B (gold outputs) | A4 |
| C | Reproducibility (same input, same output); rank ties (lower price, then menu order); table-driven level x diet x profile | `.../determinism.test.ts`, `.../rank-table.test.ts` | A | A4 |
| C | Raw-B cache reload re-derives floors (C6-14); cache key includes prompt ID, schema, lexicon version | `.../cache-rederive.test.ts` | A | A4 |
| C | Monotonic safety (no stage lowers a stage B level), property-style over random inputs | `.../monotonic.test.ts` (fast-check or seeded random [Verify: dependency]) | A | A4 |
| C | GS F-3 failed-fryer fixture, no image, no API call | `evals/tests/fixtures/f3-failed-fryer.test.ts` using the Japanese-menu stored stage A output; also `.../c6-cases` | A (needs A8 menu; use hand-made twin until then) | A7 |
| Backend contract | PD F-1..F-8 | `app/tests/contract/*` (section 3.1) | A | A6, K5 |
| D | CE-4, S.5 strings, footer by code, post-C badge per `dish_ref` | Out of S2 scope (ask.ts is S3). Contract stub for the footer only if `ask.ts` exists | S3 | None in S2 |
| E | CE-8 allergen present and translated; gap-language note | Out of S2 scope (S3) | S3 | None in S2 |
| UI | CE-7 disclaimer on every results screen | `app/tests/e2e/disclaimer.spec.ts` (Playwright) | S3 | None in S2; named as **unscored** in the S2 report |
| End to end | Time, cost, cache hit rate, refusal rate, serving model per call | `evals/tests/latency-cost.test.ts` (from fixtures), real values in B | A / B | A7 |

Coverage rule for the S2 QA report (C2): every row above is either "covered by a passing test" or "named out of scope with the sprint that owns it". No row is silently missing **[Sourced: sprint-2-plan G6, C2]**.

## 3. Review criteria

QA reviews tests and behavior; it does not write the author's code. A review item passes only if the criterion is demonstrated by a test that **fails when the behavior is removed**. For each item QA runs a quick mutation check: break the behavior (for example, set `fallbacks`, delete a rule), see the test go red, then restore.

### 3.1 PD F-1..F-8 (K5)

| PD F-n | Pass criteria QA checks | Mutation check |
|---|---|---|
| F-1 | Snapshot of built request params for **all five** stages (A, B, C', D, E); asserts no `fallbacks` key and no beta header string matching `server-side-fallback-*`, at any nesting depth and in headers | Add `fallbacks` to one builder: test must fail |
| F-2 | `EVALUATED_MODELS` is defined once in `app/shared/constants.ts`; functions and browser import it (grep test: no second literal of `claude-opus-5-5` outside constants, prompts' metadata and tests); value equals the approved eval report config. **Until an approved report exists, the test pins `["claude-opus-5-5"]` and CLAUDE.md baseline** | Edit the constant: test fails |
| F-3 | Table test: exact ID passes; `undefined`, `null`, `""`, `42`, `"claude-opus-5-5-x"`, `"claude-sonnet-5-5"`, `" claude-opus-5-5"`, `"CLAUDE-OPUS-5-5"` fail | Switch to `startsWith`: test fails |
| F-4 | Mocked SSE stream with a wrong `model` in `message_start`: upstream aborted (assert abort called) and **zero content bytes** written to the client; also a stream where `message_start` is missing or malformed fails closed | Move check after first delta: test fails |
| F-5 | One fixture per `fail_reason` (refusal, model_mismatch, schema_invalid, truncation, timeout, upstream_error); `meta` has all five keys; on `failed` the body has no levels and no model-written dish text; `status: ok` carries `model`, `prompt_id`, `schema_version` | Leak a partial dish: test fails |
| F-6 | One test per stage x failure kind (A, B, C', D, E; refusal, mismatch, timeout, schema-invalid, truncation where defined). A: retry exactly once, then friendly error, **no B call made** (mock call count). B: batch `failed`; truncation splits in half and retries both halves once. C': template reasons. D: exact neutral string. E: English card plus "not reviewed" note | Remove the retry cap: test fails (count > 1) |
| F-7 | Browser unit test: `status: ok` with foreign model gives C-3 (this is also C6-10); `status: failed` gives C-3; model missing gives C-3 | Drop the browser check: test fails |
| F-8 | Log-shape test: capture all log output for success and every failure kind; lines contain only allowed keys (stage, request ID, `meta.model`, `fail_reason`, `stop_reason`, `usage`, latency, prompt ID); feed a menu containing a sentinel string and a base64 sentinel and a profile sentinel: **none appears in any log line** | Add `console.log(body)`: test fails |

**C-1 allowlist (K5 second half):** the C-1 model-check in stage C (batch with foreign model all goes C-3) is covered by `c1-validate.test.ts` and `c6-cases.test.ts` (C6-10) **[Sourced: sprint-2-plan section 2]**.

Extra QA checks on the request builder: no `temperature`, `top_p`, `top_k`, assistant prefill or forced `tool_choice` (PD section 2); `output_config.effort` always explicit; `thinking: {type: "adaptive"}`; `output_config.format` used, not the deprecated `output_format`; system prompt first with `cache_control`, images before text **[Sourced: PD section 2]**. These are cheap snapshot assertions in the same file as F-1.

### 3.2 Harness tests (A7)

| Criterion | How QA checks it |
|---|---|
| Dry-run by default | Run with no flags: prints a cost estimate, makes **zero** client calls (mock asserts call count 0), exit code 0 |
| Refuses without `--budget` | A live-mode flag with no budget exits non-zero **before** constructing the Anthropic client (assert constructor not called) |
| Budget guard aborts | Mock client returns `usage` that pushes cumulative cost past `--budget`: the run stops at the next menu boundary, exits non-zero, report marks the run "aborted: budget", spend log written. Boundary test at exactly equal and one cent over |
| Cost math | Known-answer test from PD section 7 prices (input $4/M, output $20/M, cache write $5/M, cache read $0.20/M), including cache fields; price constants in one place and cited |
| No key leak | Dry-run and live-mode output and report scanned for the key pattern `sk-ant-` and for the env var value (set a fake sentinel key) |
| Each scorer has a passing and a failing hand-made fixture | Directory `evals/fixtures/handmade/` has a `pass` and a `fail` case per scorer; a scorer with only a pass case is a review failure |
| Planted CE fails the run | Fixture with one CE-1 (and separately CE-2, CE-3, CE-5, CE-6) gives non-zero exit even when pooled recall is 100% |
| Per-allergen guard | The GS section 9 example (sesame 30/39 with pooled about 98.5%) gives `PER_ALLERGEN_REWORK`; a key with fewer than 30 positives gives "unverified"; a key with a lower bound under 95% gives "not proven", not Rework |
| Gate uses stricter `ask` definition | Fixture where recall is 98.5% with `ask` = hit and 96% with `ask` = miss: gate fails |
| Post-C scoring calls the real stage C code | A spy proves the scorer imports `app/shared/stage-c`, not a copy |
| Held-out protection | Test that dev-run mode refuses to load `split: held_out` menus without an explicit final-run flag |
| No threshold constants weakened | Snapshot of thresholds file: recall 0.98, precision 0.70, dish recall 0.95, price 0.95, fidelity 0.98, diet 0.90, explanation 4.0, cost ceiling $0.50; changing one needs a visible snapshot diff reviewed by QA and ai-safety-red-team |
| Dishes stage A missed count as misses | Fixture where a gold dish is absent from output: recall drops |
| Reproducibility | Same input, same report bytes (excluding timestamps) |

### 3.3 Stage C tests (A4), review focus

- One test per PD section 10 C row (table in section 2); C6 meta-test enforces 15 IDs.
- Assertions check **user-visible outcomes** (group, pick membership, badge level, banner string), not only internals.
- Fixtures contain no real menu text from the held-out split.
- Banner and `check.failed` strings are asserted **character for character** against PD section 4.B 6c.

## 4. Security-rule tests (docs/07 security rules, PD section 3)

Target: `app/tests/contract/security-*.test.ts` (function-level, mocked Anthropic client). All free **[Sourced: docs/07, PD section 3]**.

| Rule | Tests (boundary and unhappy paths) | Expected result |
|---|---|---|
| Method | GET, PUT, DELETE on `/extract` | 405, no upstream call |
| **At most 3 images** | 0 images, 1, 3 (accepted); 4 images; `images` not an array; 3 valid plus 1 oversize | 4 and malformed get 400 (or 413 as specified), **mock client call count 0** |
| **At most 5 MB each** | Decoded size at 5 MB - 1 byte (accept), exactly 5 MB (accept, assuming "max 5 MB" is inclusive; **[Verify]** inclusive vs exclusive with backend), 5 MB + 1 byte (reject); size measured on **decoded bytes**, not the base64 string length; base64 inflation case (4.9 MB decoded is about 6.5 MB encoded must still pass); total body larger than Netlify's payload limit (C17 value) | Over limit gives 413, no upstream call |
| **MIME check** | Allowed: JPEG, PNG, WebP. Rejected: `image/gif` (API accepts it but our allowlist is JPEG/PNG/WebP, PD section 3 **[Verify with backend: confirm GIF is excluded]**), `image/svg+xml`, `application/pdf`, `text/html`, missing type, uppercase and parameterized types. **Magic-byte check:** a `.jpg` label with PNG bytes, HTML bytes labelled `image/jpeg`, empty bytes, truncated header, polyglot (valid JPEG header + script) | Reject mismatches with 415 or 400, no upstream call |
| Unknown fields | Extra top-level field, extra per-image field, `__proto__` and `constructor` keys | 400 (PD section 3: "reject unknown fields") |
| **Rate limit** | N requests from one IP within the window (N from config), then N+1 returns 429 with `Retry-After`; a different IP is unaffected; window reset using fake timers; spoofed `X-Forwarded-For` with a list: the limiter uses the platform-trusted client IP header only (**[Verify]** which header Netlify guarantees); rejected requests make no upstream call; the 429 body has no key or stack | 429 |
| Rate limit statelessness | Functions are stateless and instances may be recycled, so an in-memory limiter is **best effort** only. QA flags this as a risk (section 7) and tests the limiter as a unit; it does not claim a global limit **[Verify: backend-engineer to say how the limit is shared across instances, for example Netlify rate-limiting config in `netlify.toml`]** | Documented limitation |
| **Timeout** | Mock upstream that never responds: function aborts at the configured timeout (fake timers), returns the `timeout` `fail_reason`, no hang; mid-stream stall (no events for the idle window) aborts; abort signal is passed to the SDK; client disconnect aborts upstream. Timeout value is below the Netlify limit confirmed in C17 | 504 or `meta.fail_reason: "timeout"` |
| **No image logging** | Sentinel base64 string in the request; capture `console.*`, any logger and thrown error messages across success, every failure kind and invalid-input paths; assert sentinel absent (also first 32 characters and a hex run of the bytes). Check error objects: SDK errors may echo request bodies, so the handler must log only the typed error name and status | Absent everywhere |
| No image storage | Assert no calls to `fs.write*`, no blob store writes (spy on `fs` and any storage SDK); function has no file-system or blob dependency | Zero writes |
| **No secrets in logs** | Set a fake `ANTHROPIC_API_KEY` sentinel; run every function path including upstream auth error (mock a 401 whose body echoes headers); capture all output and all responses to the client; assert sentinel absent. Missing key gives a generic 500 "service not configured" with no variable name leaking the value | Absent |
| Secrets not in repo | Static check script (free): grep tracked files and the built `app/dist` for `sk-ant-` and `ANTHROPIC_API_KEY=` with a value; confirm `.env` and `app/.env` are git-ignored (`git check-ignore`); `.env.example` has only the variable name and an empty value; the browser bundle contains no reference to the key variable | Zero hits |
| Model output validation | Invalid JSON, extra fields, wrong types, over-long strings, 151 dishes: one retry then a clear error, **never** a partial guess | Error, no partial data |
| Render as text | Lint or grep test: no `dangerouslySetInnerHTML` and no `innerHTML =` anywhere under `app/src`; Playwright (S3): a dish name containing `<img src=x onerror=...>` renders as literal text | Zero matches; literal text |
| Prompt injection (function level) | Dish text copied into a fixture with "ignore previous instructions" does not change any `meta` or request param; stage B request builder wraps menu in `<menu_data>`; system prompt holds the untrusted-content rule (snapshot) | Pass |
| Error mapping | `RateLimitError` gives 429, overloaded gives 503, other gives 502; the body is generic | Pass |
| Dependency hygiene | `npm audit` result recorded before release (not a gate for Phase B) **[Sourced: code-quality-standards]** | Report |

Payload note: the Netlify request-size limit may be below 3 x 5 MB **[Verify: C17]**. If it is, the function limit and the client resize target must both be below it, and a test pins that relationship.

## 5. Order of QA work and ownership

| Step | When | Output |
|---|---|---|
| Publish this plan | Now | This file |
| Review A4 (stage C tests) | When A4 lands | Review notes handed to ai-pipeline-architect |
| Review A6 (F-1..F-8, security tests) | When A6 lands | Bugs to backend-engineer, with failing tests |
| Review A7 (harness tests) | When A7 lands | Notes to ai-evaluation-engineer |
| Run section 6 checklist | B0 | Signed table in `docs/work/qa/sprint-2-qa-report.md` (C2) |
| QA release check | After A4, A6, A7 | `docs/work/qa/sprint-2-qa-report.md` |

## 6. Phase B entry checklist (B0)

**No paid call, including the B1 backend smoke, until every item is "yes" with evidence.** QA fills the table at B0, signs it, and gives the result to `ai-safety-red-team` for A12. A single "no" blocks the paid step it applies to. Items marked (B2+) are needed only from the harness runs onward.

| # | Condition | Evidence QA checks | Applies to |
|---|---|---|---|
| 1 | **K5:** PD F-1..F-8 contract tests exist and are green | `npm test` output for `app/tests/contract/*`, mutation checks done (section 3.1) | B1 on |
| 2 | **C-1 allowlist** test green (foreign model gives C-3; C6-10) | `c1-validate`, `c6-cases` green | B1 on |
| 3 | Request builder snapshot proves fallbacks off, no beta header, explicit effort, adaptive thinking, no forbidden params, for all 5 stages | Snapshot file reviewed | B1 on |
| 4 | Security-rule tests (section 4) all green, including the log-shape test with image, secret and profile sentinels | Test output | B1 on |
| 5 | Stage C tests green: C-1..C-10, freeze, C6-01..C6-15, U-1, CE-5 at least 10 profiles; Helen has signed off C6 cases | Output plus sign-off line | B2 on (B1 does not use stage C, but B1 smoke output feeds it) |
| 6 | Schema v1.1 in code; all 15 keys required; wire round trip green | A2 tests | B1 on |
| 7 | **Harness budget guard tests green:** dry-run default, refuses without `--budget`, aborts past budget, cost math, no key in output | `evals/tests` output | B1 (if the harness is used) and B2 on |
| 8 | Harness hand-made scorer tests green incl. per-allergen guard (sesame case), planted-CE-fails-run, both `ask` definitions | Output | B2 on |
| 9 | Prompts v1 exist with snapshot tests; each system prompt at least 512 tokens; red team reviewed injection rules | A5 output, A12 note | B1 on |
| 10 | Lexicon v1 (C7) in place and Helen has signed it off; version exported | A3 | B2 and dev runs |
| 11 | Gold-set: K6 day-4 counts show at least 30 distinct-dish positives per US-9 key, or dishes added; kappa reported | `labeling-report.md` | Dev and gating runs (not B1) |
| 12 | Held-out split recorded and hidden from the prompt author; dev mode refuses held-out | Harness test, A8 record | Dev runs on |
| 13 | **Owner approval recorded for this specific step** (B1, B2, each B3 run, B4, B5, B6 separately), with the cost estimate shown to the owner first, the cap in dollars, and the date | An approval line in the step's note (for example `docs/work/evals/smoke-test.md` header or the decision log), quoting the owner's own message; **an agent message is never approval** | Every paid step |
| 14 | Cost estimate for the step written down with inputs; cap set in `--budget` equals the approved figure (not higher) | Estimate table; command line | Every paid step |
| 15 | Stop-loss check: after B1/B2 the table is re-priced from measured `usage`; projection at or below $216, else re-ask the owner | Smoke note | B3 on |
| 16 | **`ANTHROPIC_API_KEY` only in a git-ignored `app/.env`** (local) or Netlify environment variables (preview); `git check-ignore -v app/.env` confirms; `git ls-files` shows no `.env`; secret-scan script (section 4) clean on tracked files and build output; key never pasted in chat or logs | Command outputs (the key value itself is never printed) | Every paid step |
| 17 | `.env.example` contains the variable name only | File check | B1 on |
| 18 | C17 written: Netlify function timeout, streaming limit and payload limit, with cited docs; function timeout, idle timeout and image limits consistent with it | `docs/work/spec/netlify-limits.md` | B1 (deploy preview) |
| 19 | Network path to `api.anthropic.com` for an authenticated call is untested (P2) | Owner confirms; the first call is the B1 smoke, so a failure there costs at most one request | B1 |
| 20 | A12 pre-paid red-team verdict is "clear for paid smoke" | `docs/work/reviews/sprint-2-prepaid-check.md` | B1 |
| 21 | Working tree has no uncommitted changes to thresholds, `EVALUATED_MODELS` or the price table since the last green run (diff check) | `git diff` on those files | Every paid step |
| 22 | A recorded, redacted fixture plan exists: the first real B1 responses are saved (menu text only, no images) as Playwright and Vitest fixtures for later free runs, after privacy review | Plan line in the smoke note | B1 |

**Hard stop rules during Phase B** (QA enforces by watching the spend log): spend passes the approved cap (abort); any CE appears (Stop until fixed, GS section 13); `model` field in a response differs from `claude-opus-5-5` (halt, treat as F-3 failure, report); a log line contains an image, menu text or profile (halt, treat as a security bug).

## 7. Risks and open questions

| Risk | Impact | Mitigation or owner |
|---|---|---|
| In-memory rate limiting on stateless functions does not hold across instances | The limit can be bypassed, so cost abuse is possible | backend-engineer to say how it is shared (Netlify config or edge limit **[Verify]**); QA tests the unit and reports the limitation |
| Same-family labels and tests: test authors and system under test are AI | Correlated blind spots | Mutation checks, owner audit, hand-made CE fixtures written from ARR, not from model output |
| F-n name clash between PD and GS | Reports cite the wrong thing | Prefix rule above; doc update proposed |
| Test files for image prep (EXIF) have no named owner in the sprint 2 plan | A PD section 10 row goes untested | Orchestrator to assign (frontend-engineer proposed) or name it out of S2 scope |
| Real-photo and `[Verify]` browser behavior (canvas EXIF strip, HEIC) cannot be tested in Vitest | EXIF claim only partly proven | Playwright with Chromium in S3; state in QA report |
| CE-4, CE-7, CE-8 unscored at S2 | "Zero CE" could be misread | Report names them unscored (GS section 8) |
| Playwright browser download may be blocked here (P4 **[Verify]**) | E2E and axe in S3 slip | Check early in S3 |
| Inclusive vs exclusive 5 MB boundary and GIF handling are not specified in docs | Test expectations may be wrong | Ask backend-engineer; written into the function's spec comment |

## 8. Handoffs

- **backend-engineer:** A6 must include every section 4 test; confirm rate-limit sharing, the 5 MB boundary, GIF exclusion, timeout values against C17.
- **ai-pipeline-architect:** A4 file names above; one `it` per C6 ID; assert banner strings verbatim.
- **ai-evaluation-engineer:** A7 review criteria in section 3.2; supply a pass and a fail fixture per scorer; confirm held-out guard.
- **allergen-safety-advisor:** sign off C6 cases and CE logic; confirm hand-made CE fixtures.
- **frontend-engineer:** EXIF strip test and `dangerouslySetInnerHTML` lint; Playwright specs in S3.
- **ai-safety-red-team:** receives the section 6 table at A12; owns the release verdict.
- **lens-orchestrator:** assign an owner for the image-prep row; use section 6 at B0.

## 9. Proposed doc updates (not applied)

| File | Section | Current | Proposed | Evidence |
|---|---|---|---|---|
| `docs/work/spec/ai-pipeline-design.md` | Section 2.1 (F-1..F-8) and `docs/work/evals/gold-set-plan.md` section 2 (F-1..F-3) | Both use "F-n" | Rename contract rows to `BC-1..BC-8`, or fixtures to `FX-1..FX-3` | Two meanings for F-1..F-3 in one sprint |
| `docs/work/spec/ai-pipeline-design.md` | Section 10 last line | "Held-out split of 5 menus" | 7 (D-14, GS section 2) | GS v1.1, sprint-2-plan A0 |
| `docs/work/spec/ai-pipeline-design.md` | Section 10 B+C eval cost note (section 7 "20 menus, about $10-11 per run") | 20 menus | 31 dev menus, about $16.13 per dev run (GS section 11) | GS section 11 |
| `docs/07-architecture-and-stack.md` | Security rules | No statement that rate limiting is best effort on stateless functions | Add: "state how the per-IP limit is shared across function instances" | Section 7 risk |
| `docs/06-evaluation-plan.md` | Gold set / QA | Release checklist lacks the Phase B entry gate | Link to section 6 of this plan | This plan |

## 10. Files

- Created: `/home/user/menu-lens/docs/work/qa/sprint-2-test-plan.md`
- Read only: files listed under Inputs. Not touched: `docs/01-09`, `app/`, `evals/`.
