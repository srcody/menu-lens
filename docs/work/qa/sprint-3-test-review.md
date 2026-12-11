# Sprint 3 test review (Tess, 2026-12-11)

No live API calls. Gate source: `docs/work/sprint-3-plan.md`.

## Results
| Command | Result |
|---|---|
| `app: npm test` | 30 files, 609 tests pass |
| `app: npm run typecheck` / `build` | pass |
| `app: npm run e2e` | 1 test passes (about 2 s) |
| `evals: npm test` | 25 files, 309 tests pass |

## E2E
`app/e2e/happy-path.spec.ts`, config `app/playwright.config.ts` (`vite preview` on the built app, system Chromium `/opt/pw-browsers/chromium`, `--trace off`). `/extract` and `/enrich` are mocked with NDJSON; the enrich batch ends with the `claude-opus-5-5` / `ok` meta line. Flow: onboarding (en, peanuts) -> upload canvas-made JPEG -> Read menu -> results (disclaimer text, exact `askBadgeText("ask","peanuts","en")`, "Ask your server first" group) -> Pad Thai detail (disclaimer) -> server card (peanuts, cross-contact line, disclaimer) -> close -> no "safe" in body. Added dev deps `@playwright/test@1.63.0` (matches installed playwright) and `@axe-core/playwright`.

## Axe (results screen only; logged, not blocking)
1 serious: `label-content-name-mismatch` (WCAG 2.5.3) on the ask badge button (`.badge-face`, 2 nodes). Its aria-label is the approved C5 a11y string ("Peanuts: unknown. Menu Lens can't tell. Ask your server.") and does not contain the visible text ("Unknown: ask your server about peanuts"). Voice-control users who say the visible text will not hit it. Both strings are fixed by the allergen-safety-advisor ruling, so this needs a decision, not a quiet fix. Other screens not yet scanned.

## Gate item 2: component tests vs plan
| Screen | Disclaimer | C5 exact strings | No "safe" | Verdict |
|---|---|---|---|---|
| S6 pre-freeze | yes (exact) | n/a (shows "Checking allergens…") | yes (en, es) | OK |
| S7 post-freeze | yes (en, es) | text + a11y name, en and es | yes | OK |
| S8 detail | yes (2 instances) | a11y name (en) | yes | OK |
| S11 server card | yes (exact) | n/a | yes | OK |

Gaps (none fixed; all small, none blocks the gate):
1. pt-BR: no results-screen render test (S7/S8/S11), only i18n completeness and card language mapping. pt-BR disclaimer and ask string are unexercised in the UI. Medium.
2. "No safe" scan covers en and es only, and the regex lacks Portuguese ("seguro" is covered, "segura" too, but not run on pt-BR screens).
3. S8 asserts the C5 a11y label but not the visible `askBadgeText` string on the detail screen.
4. S11 disclaimer asserted in en only.
5. A11y beyond one screen: axe not run on onboarding, scan, detail or card.
6. Failure paths (offline, not-a-menu, retake) have no E2E; unit coverage only.

## Handoffs
- `ux-designer` + `allergen-safety-advisor`: resolve the 2.5.3 mismatch (e.g. a11y label starts with the visible text).
- `frontend-engineer`: fix once the wording is ruled; add pt-BR S7/S8/S11 tests (gap 1).
- `ai-safety-red-team`: gate items 1-3 are green; the axe finding is open.

## Follow-up (2026-12-11): R1, C4, C5 closed in tests
| Item | Test | Result |
|---|---|---|
| R1 | `Results.test.tsx` "R1 S7 groups and picks do not depend on menu_claims": picks section and every `section.group` text identical with and without the ruling's mixed claims (en). "R1 exact es and pt-BR accessible names": literal ask and unvalidated names from the ruling table | pass |
| C4 | "C4 pt-BR render tests": S7 (disclaimer, exact `askBadgeText`, a11y name, group titles from pt-BR.json), S8 (disclaimer twice, visible ask text), S11 (both allergens in pt-BR and English blocks, cross-contact lines, `UNREVIEWED_NOTICE["pt-BR"]` as `role=note`, English card underneath, disclaimer). "No safe" scan now runs en, es, pt-BR with `segur[oa]`. S8 en visible ask text added | pass |
| C5 | `app/e2e/exif-strip.spec.ts`: builds a canvas JPEG, inserts an APP1 Exif segment with a GPSInfo IFD (asserts the input has it), intercepts `/extract`, walks JPEG segments of every decoded image: no APP1, no "Exif\0\0" bytes, no "GPS" text | pass |

Run: `npm test` 625 pass (30 files), `npm run typecheck` clean, `npm run e2e` 2 pass; axe on S7, S8, S11 reports zero violations (the 2.5.3 finding above is gone). No live API calls.

Remaining gaps: axe not run on onboarding, scan or pt-BR/es screens; failure-path E2E (offline, not-a-menu); real phone photos above the per-page cap (canvas-made only). `CARD_REVIEWED` es/pt-BR stays false pending the human sign-off.
