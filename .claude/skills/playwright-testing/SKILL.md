---
name: playwright-testing
description: "Test Menu Lens end to end with Playwright and unit-test logic with Vitest: test plans, fixtures with mocked Claude responses, accessibility checks and release regression suites. Use for any testing task."
metadata:
  used_by: [frontend-engineer, backend-engineer, qa-test-engineer]
---

# Playwright and Vitest testing

## Layers
| Layer | Tool | What |
|---|---|---|
| Unit | Vitest | `rank.ts`, schema validation, i18n completeness, storage, image resize |
| Function | Vitest | Each function with a mocked Anthropic client: limits, validation, error mapping |
| End to end | Playwright | Onboarding → capture (fixture image) → results → dish detail → server card, against mocked functions |
| Accessibility | Playwright + axe-core | Every screen; zero serious violations |
| Live smoke | Playwright, manual trigger | One real scan on the deployed site, before the demo |

## Rules
- End-to-end tests use **recorded fixtures** of real Claude outputs, so they're free, fast and deterministic. Live calls only in the smoke test, with approval.
- Run Playwright with `--trace off` unless debugging.
- Every bug gets a failing test first, then the fix.
- Safety tests are mandatory: a peanut profile never sees a likely-peanut dish in Top picks; a disclaimer is on every results screen; the server card lists every profile allergen.

## Release checklist
All tests are green, the axe scan is clean, the eval report passes thresholds, the red-team verdict is Proceed, and the live smoke test passes.
