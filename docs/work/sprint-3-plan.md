# Sprint 3 plan: App (React + TypeScript PWA)

| Field | Value |
|---|---|
| Author | `lens-orchestrator` (Aria), written in the main session (lean mode: no planning agent) |
| Date | 2026-12-11 |
| Goal | A usable PWA end to end: camera → streaming results → dish detail → server card, on-device profile, disclaimer on every result screen; closes red-team C5 in the UI (`docs/09` Sprint 3 row) |
| Paid calls | **None.** No prompt, model or schema change, so no eval run. All tests use recorded or hand-written NDJSON fixtures; no live `/extract` or `/enrich` calls |

## Tasks (dependency order)

| # | Owner agent | Inputs | Output | Depends on |
|---|---|---|---|---|
| T1 | `frontend-engineer` (Sasha) | `docs/work/design/ux-flows.md` §2, §3.1–3.2, §7; `app/shared/*`; `app/netlify/functions/lib/http.ts` (NDJSON) | Vite + React + TS PWA scaffold in `app/src`; i18n loader (`app/src/i18n/{en,es,pt-BR}.json`); on-device profile (S1–S3, S13; localStorage, never sent except the allergen list per request); camera / gallery capture with image prep (resize, JPEG re-encode so EXIF is stripped, ≤ 3 pages; photos never stored); NDJSON API client for `/extract` and `/enrich` | — |
| T2 | `frontend-engineer` (Sasha) | T1; `app/shared/stage-c` (StageCSession, rank, badgeFor); `app/shared/ui/results-copy.ts`; ux-flows §3.3–3.4, §3.7, §4, §5 S6–S8; ARR §4.3 | Results screen S6/S7 (streaming pre-freeze, groups, Best matches), `AllergenBadge` rendering `askBadgeText` / `askBadgeA11y`, crop note via `cropNoteFor`, `DisclaimerBlock` via `disclaimerText`; dish detail S8; server card S11 (fixed template, en/es/pt); one component test per result screen | T1 |
| T3 | `translation-localization-specialist` (Mateo) | T1/T2 `en.json` | Fill `es.json` and `pt-BR.json` for non-safety UI strings; safety strings stay sourced from `results-copy.ts` | T2 |
| Gate | `qa-test-engineer` (Tess), then `ai-safety-red-team` (Viktor) | All of the above | Tess: test review plus one Playwright happy-path E2E with mocked NDJSON. Viktor: combined verdict, incl. C5 closed in UI | T1–T3 |

`allergen-safety-advisor` joins the gate only if allergen logic changes. The plan is that it does not: the UI only renders stage C output.

## Scope cut (stated, not hidden)
- S9 Picks full view, S10 Ask the menu (stage D) and S12 History are **out** of this sprint. The Best-matches card on S7 stays because it is rank() output.
- Usability tests (3) need real people and are owner-run; they are not part of this gate.
- Deploy is Sprint 4.

## Gate
1. `npm test` and `npm run typecheck` pass in `app/`; `npm test` passes in `evals/`.
2. Every result screen (S6/S7, S8, S11) has a component test that asserts the disclaimer and, where badges show, the exact C5 strings from `results-copy.ts`; no screen contains "safe".
3. Playwright happy path passes against mocked functions.
4. Red-team verdict Proceed or Proceed with conditions.
