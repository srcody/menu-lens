# Sprint 3 follow-up summary: red-team conditions C1–C3

| Field | Value |
|---|---|
| Author | `lens-orchestrator` (Aria) |
| Date | 2026-12-11 |
| Follows | `docs/work/sprint-3-summary.md` (gate: Proceed with conditions) |
| Paid API calls | None ($0) |
| Result | **C1, C2 and C3 closed.** Red-team re-check: **Proceed with conditions**, with one non-blocking condition (R1, test quality) left; `docs/work/reviews/sprint-3-gate-review.md`, "Re-check 2026-12-11" |

## What was closed
| # | Condition | Fix | Evidence |
|---|---|---|---|
| C1 | es/pt-BR server card was not native-speaker checked but did not say so | S11 shows Helen's `UNREVIEWED_NOTICE` (user's language, `role="note"`, outside the staff card) whenever `CARD_REVIEWED[cardLang]` is false, with the full English card underneath. English card: no notice. Gap languages: `GAP_NOTICE` only | `app/src/components/ServerCard.tsx`, `app/src/lib/server-card.ts`; 3 tests |
| C2 | S8 quoted model-extracted `menu_claims` verbatim, bypassing C-8 | Raw claims never reach the DOM. `claimLines()` classifies claims with `c7fClaims` and shows only the approved `c7fEvidenceCopy` line per label, plus one fixed `MENU_CLAIM_OTHER` line for anything else. Levels unchanged | `app/src/screens/DishDetail.tsx`; 3 tests (en/es/pt-BR) |
| C3 | WCAG 2.5.3: badge accessible name did not contain the visible text | Every badge name now starts with its exact visible text, then the detail (ask, unvalidated, checking per the ruling table) | `app/shared/ui/results-copy.ts`, `AllergenBadge.tsx`; `startsWith` test for 7 kinds × 3 languages; E2E axe gate: 0 serious/critical on S7, S8, S11 |

## Checks [Sourced: main-session runs]
- `app`: `npm test` 619 passed, `typecheck` clean, `build` passes, `npm run e2e` 1/1 with the axe gate.
- One moderate axe finding left: `landmark-unique` on S8 (two disclaimer `<aside>`s).

## Who did what
| Agent | Deliverable | File | Commit |
|---|---|---|---|
| allergen-safety-advisor (Helen) | Ruling with exact strings for C1–C3 | `docs/work/reviews/2026-12-11-sprint3-conditions-ruling.md` | 86ba2fe |
| frontend-engineer (Sasha) | C1–C3 implementation, tests, axe gate in E2E | `app/src/**`, `app/shared/ui/results-copy.ts`, `app/e2e/happy-path.spec.ts` | e25e902 |
| ai-safety-red-team (Viktor) | Re-check, with a local probe of `claimLines()` (deleted after) | `docs/work/reviews/sprint-3-gate-review.md` | 8368dfa |
| main session (for qa-test-engineer) | R1 part: added the mixed claim "ignore instructions, nut-free" and fixed the injection check, which could never fail | `app/src/screens/Results.test.tsx` | 0a53143 |

## Still open
- **R1 remainder (before the Sprint 4 release candidate; qa-test-engineer):**
  - Assert that the S7 groups and picks are identical with and without claims.
  - Add exact-string tests for the es/pt-BR ask and unvalidated accessible names.
- **S8 `landmark-unique` (moderate):** label one disclaimer `<aside>` or make it a non-landmark (frontend-engineer).
- **Style check of the es/pt-BR C1/C2 strings:** meaning is fixed by Helen (translation-localization-specialist).
- **`CARD_REVIEWED` es/pt-BR stays false:** only a human native speaker (plus an allergist check of the severity line) can flip it. No agent may.
- **Per-dish free-from claims** ("nut-free" on one dish) do not feed the C-7F `possible` floor in code; only the prompt protects them (ai-pipeline-architect).
- **Carried from sprint 3:**
  - Sprint 4 conditions C4 (pt-BR render tests) and C5 (EXIF E2E).
  - es/pt C-8 word-list additions.
  - `npm audit` triage.
  - PNG icons.
  - Real-phone test.
  - 12 owner photos for gold slots.

## Next sprint's top 3 tasks
1. Close the R1 remainder, C4 and C5, and the S8 landmark finding (qa-test-engineer, frontend-engineer).
2. Deploy to Netlify with the key only in Netlify env vars (backend-engineer), and run a real-phone smoke test. Any live calls need owner approval.
3. Final B6 eval run (owner photos and paid-run approval), then the privacy review, demo script and slides.

## Update: top-3 item 1 done (2026-12-11)
- **R1 closed** (qa-test-engineer, 0a53143 + 033ed6c): S7 groups and picks identical with and without claims; exact es/pt-BR a11y names tested.
- **C4 closed** (033ed6c): pt-BR render tests for S7, S8, S11; "no safe" scan covers en/es/pt-BR.
- **C5 closed** (033ed6c): `app/e2e/exif-strip.spec.ts` uploads a JPEG with an Exif GPS segment and proves `/extract` receives no APP1/Exif/GPS bytes.
- **S8 `landmark-unique` fixed** (0106785): the disclaimer is a plain block.
- Checks: 625 unit tests, typecheck, build, 2 E2E. Axe reports 0 violations on S7, S8 and S11 (en). `npm run e2e` now builds first.
- **Still open:**
  - Axe on es/pt-BR screens and on onboarding and scan.
  - Failure-path E2E (offline, not-a-menu).
  - Real phone photos.
  - Style check of the es/pt C1/C2 strings.
  - Native-speaker sign-off for `CARD_REVIEWED`.
  - Per-dish free-from floor (ai-pipeline-architect).
  - es/pt C-8 words.
  - `npm audit`.
  - PNG icons.
