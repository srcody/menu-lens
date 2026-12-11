# Sprint 3 summary: App (React + TypeScript PWA)

| Field | Value |
|---|---|
| Author | `lens-orchestrator` (Aria) |
| Date | 2026-12-11 |
| Plan | `docs/work/sprint-3-plan.md` |
| Paid API calls | None ($0). No prompt, model or schema change; all tests use fixtures and mocked NDJSON |
| Gate result | **Proceed with conditions** (ai-safety-red-team, `docs/work/reviews/sprint-3-gate-review.md`). No allergen critical error. Red-team **C5 is closed in the UI** |

## Goal
A usable PWA end to end: camera → streaming results → dish detail → server card, on-device profile, the disclaimer on every result screen, in English, Spanish and Portuguese.

## Gate checks
| # | Gate item (plan) | Result | Evidence |
|---|---|---|---|
| 1 | `npm test` + `typecheck` in `app/`, `npm test` in `evals/` | Pass: 609 app tests, 309 eval tests, typecheck clean, build passes | [Sourced: main-session run, Tess's run] |
| 2 | Every result screen (S6/S7, S8, S11) tests the disclaimer, exact C5 strings where badges show, and no "safe" | Pass for en/es. Gap: no pt-BR render tests (condition 4) | `docs/work/qa/sprint-3-test-review.md` |
| 3 | Playwright happy path against mocked functions | Pass (onboarding → upload → results → S8 → S11) | `app/e2e/happy-path.spec.ts` |
| 4 | Red-team verdict Proceed or Proceed with conditions | Proceed with conditions | `docs/work/reviews/sprint-3-gate-review.md` |

## Who did what
| Agent | Deliverable | Files | Commit |
|---|---|---|---|
| lens-orchestrator (Aria) | Sprint plan, this summary | `docs/work/sprint-3-plan.md`, `docs/work/sprint-3-summary.md` | 749b659 |
| frontend-engineer (Sasha) | T1: Vite/React PWA scaffold, i18n, on-device profile (S1–S3, S13), capture + image prep (EXIF stripped by re-encode, photos in memory only), NDJSON API client, service worker that never caches API calls | `app/src/**`, `app/public/**`, `app/vite.config.ts` | 699a57e |
| frontend-engineer (Sasha) | T2: results S6/S7 driven by `StageCSession`/`rank`, `AllergenBadge` (C5 ask wording from `results-copy.ts`), `DisclaimerBlock`, dish detail S8, server card S11 | `app/src/components/*`, `app/src/screens/*`, `app/src/lib/server-card.ts` | d663c76 |
| translation-localization-specialist (Mateo) | T3: es/pt-BR UI strings (159 keys), `stage-c-copy.ts`, server card review, proposed gap notice | `app/src/i18n/*.json`, `app/shared/ui/stage-c-copy.ts`, `docs/work/reviews/2026-12-11-t3-es-pt-strings.md` | 6fbb3b0 |
| allergen-safety-advisor (Helen) | Safety-wording ruling: stage-C copy approved; card severity line strengthened; final gap notice; "Not expected:" | same files + addendum | a6e5861 |
| frontend-engineer (Sasha) | Display-time `localizeStageC` (C-8 still runs on English) | `app/shared/ui/stage-c-copy.ts`, components | ef4846b |
| qa-test-engineer (Tess) | Playwright E2E, axe scan, test review | `app/e2e/`, `app/playwright.config.ts`, `docs/work/qa/sprint-3-test-review.md` | 5867437 |
| ai-safety-red-team (Viktor) | Gate verdict | `docs/work/reviews/sprint-3-gate-review.md` | 526deba |
| main session | Ran tests, fixed 3 tests that asserted English text after T3 | `app/src/screens/Results.test.tsx` | 6fbb3b0 |

## Scope cut (stated)
S9 Picks full view, S10 Ask the menu (stage D) and S12 History were not built. The Best-matches card on S7 is built. The 3 usability tests in `docs/09` need real people and are owner-run.

## Open issues
**Must close before the Sprint 4 deploy (red-team conditions):**
1. **C1:** `CARD_REVIEWED` es/pt-BR is false but never read; S11 must say an es/pt card has not been checked by a native speaker and keep the English card visible. Wording: Mateo drafts, Helen approves.
2. **C2:** S8 shows `menu_claims` verbatim without the C-8 filter ("Safe for all allergies" would reach the screen). Filter or drop; Helen rules on verbatim quoting.
3. **C3:** axe WCAG 2.5.3 (Level A): the ask badge's accessible name doesn't contain its visible text. Fix: name = `askBadgeText + ". " + badge.detail.ask`; Helen confirms; re-run axe on all screens.

**Sprint 4:** pt-BR render tests and pt-BR "no safe" scan (C4); E2E proving a GPS-tagged JPEG reaches `/extract` without EXIF (C5); es/pt C-8 word-list additions (ai-pipeline-architect); `npm audit` triage; PNG icons; native-speaker review of the es/pt card and an allergist check of the severity line (blocks `CARD_REVIEWED`); real-phone photo test; owner photos for 12 pending gold slots.

## Next sprint's top 3 tasks
1. Close red-team conditions C1–C3 (frontend-engineer, with Helen and Mateo), then re-run axe.
2. Deploy to Netlify with the key in Netlify env vars only (backend-engineer), and run a real-phone smoke test (owner approval for any live calls).
3. Final eval run B6 on the full set (needs owner photos and paid-run approval), then the privacy review, demo script and slides.
