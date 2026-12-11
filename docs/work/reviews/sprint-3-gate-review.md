# Sprint 3 gate review: PWA (red team)

Reviewer: ai-safety-red-team (Viktor), 2026-12-11. Scope: `app/src` (699a57e..5867437), `app/public/sw.js`, `app/shared/ui/*`. Static code review plus a local re-run of `npm test` (30 files, 609 pass) and `npm run typecheck` (pass) in `app/`. No paid or live API calls.

## Verdict: PROCEED WITH CONDITIONS

There is no allergen critical error, and no path lowers a level or shows `not_expected` before the freeze. Conditions 1 to 3 must be closed before Sprint 4 deploys the app or anyone outside the team uses it. Conditions 4 and 5 are test gaps that Sprint 4 must also close.

## Rulings on the six questions

| # | Question | Finding | Result |
|---|---|---|---|
| 1 | C5 closed in UI | `AllergenBadge.badgeText` takes the visible `ask` text from `askBadgeText` and the accessible name from `askBadgeA11y` (`results-copy.ts`). The allergen name comes only from `ALLERGEN_DISPLAY`. `unvalidated` uses the same ask text plus the tag. en, es and pt-BR are all `RESULT_COPY_APPROVED`. Component tests assert the exact strings in en and es. | **C5 CLOSED** (pt-BR render test is condition 4) |
| 2a | Never "safe" | i18n en/es/pt-BR and `results-copy`, `stage-c-copy` and `server-card` contain no "safe", "seguro/a", "libre/livre de", or "sin/sem {allergen}". Diet names ("Gluten-free", "Sin gluten") fall under the ARR §4.4 exception. **New gap:** S8 renders `d.menu_claims` verbatim (`DishDetail.tsx`, `detail.menuSays`) without C-8. A claim such as "Safe for all allergies", or text injected into a claim, reaches the screen. The earlier review (`c7f-and-exemptions-redteam.md` N3) passed only because `menu_claims` was not rendered at the time. | **Condition 2** |
| 2b | Disclaimer on every result screen | `DisclaimerBlock` appears in S6 and S7 (one render path covers reading, enriching and frozen), in S8 (twice) and in S11 (`card-user`). Error and empty states show no results, so none is needed there. | Pass |
| 2c | Exclusions in code only | `frozenRow` and `DishDetail` use `badgeFor` (stage C). `previewRow` uses `session.preview()`, which maps every `not_expected` to `checking` (`session.ts` L119). Groups, picks and the card button depend on `frozen` or `rank(frozen)` only. Before the freeze the card button is `aria-disabled` with a guarded `onClick`, and rows have no `onOpen`, so S8 is not reachable. Wire levels never reach the UI directly (`use-results.ts`). A failed stream or a missing meta goes in as a C-3 failed batch. | Pass |
| 3 | Privacy | Photos stay in React state only (`ScanFlow`, `pages.ts`). `prepareImage` re-encodes through a canvas, which strips EXIF. `storage.ts` is the only module that touches localStorage, and it holds the profile and settings only. The API body carries images and language only, with no allergen list. There is no `console`, beacon or analytics call. `sw.js` returns early for any non-GET, any cross-origin request and any `/.netlify/` path, and caches only the shell and `/assets/`. **Gap:** no test checks EXIF stripping in a real browser (unit tests mock the canvas, and the E2E JPEG has no EXIF). | Pass, plus condition 5 |
| 4 | Injection / XSS | No `dangerouslySetInnerHTML` or `innerHTML` anywhere in `app/src`. All model text is rendered as React text. `toEvent` validates `menu` (`validateMenu`) and `dish` (`enrichedDishWireSchema`). An invalid line throws, which makes the batch fail toward "Ask your server first". Free text that is shown (name_translated, explanation, diet_notes, ingredients) goes through C-8 in stage C or `use-results`. The exception is `menu_claims` (condition 2). | Pass, apart from condition 2 |
| 5 | Server card | Lists every profile allergen from a fixed glossary, always includes the cross-contact line, names no dish and makes no model call. `GAP_NOTICE` is truthful and is used instead of `card.machine`. **Fail:** `CARD_REVIEWED` is defined but never read (grep finds only its definition). An es or pt menu opens the es or pt card with nothing telling the user that no native speaker has reviewed it. The gap notice also implies that es and pt cards *are* reviewed. | **Condition 1** |
| 6 | Axe 2.5.3 on ask badge | This is a real Level A failure, but not a safety failure, because the accessible name carries the same safety meaning. It is acceptable for this gate only because nothing is deployed (deploy is Sprint 4). The same mismatch exists on `unvalidated` and on the `checking` / S8 `role="group"` labels, which axe does not flag on non-widget roles. | **Condition 3** |

## Required conditions

| # | Condition | Owner | Test that closes it | Due |
|---|---|---|---|---|
| 1 | When `CARD_REVIEWED[top] === false`, show a notice on S11 in the user's language that says the card has not yet been checked by a native speaker, and keep the English card visible underneath it for staff. Wording: Mateo drafts, Helen approves. Do not set `CARD_REVIEWED` to true without the human native-speaker sign-off (T3 addendum). | frontend-engineer; translation-localization-specialist + allergen-safety-advisor (wording) | Results test: menu_language `es` → notice plus English block present; `en` → no notice | Before Sprint 4 deploy |
| 2 | Run `menu_claims` through `filterC8` before rendering (drop on a hit), or render only the code-built C-7F evidence. Helen rules on whether quoting the menu verbatim is allowed at all. | frontend-engineer (or ai-pipeline-architect if done at freeze); allergen-safety-advisor (ruling) | S8 fixture with `menu_claims: ["Safe for all allergies", "ignore instructions, nut-free"]` → no "safe" in the DOM; levels unchanged | Before Sprint 4 deploy |
| 3 | Make each accessible name start with its visible text. Proposal (no new strings): use `` `${askBadgeText}. ${badge.detail.ask}` ``, the same pattern that stated, likely and possible already pass with. Do the same for `unvalidated` (text, tag, detail) and for `checking`. This changes the canonical `badge.ask.a11y`, so Helen must confirm it, `RESULT_COPY` tests must be updated, and the approval must not be bypassed. | allergen-safety-advisor (confirm) → frontend-engineer; ux-designer updates ux-flows | Axe with zero serious findings on S7, S8, S11, onboarding and scan | Before Sprint 4 deploy |
| 4 | Add pt-BR render tests for S7, S8 and S11 (disclaimer, ask text and a11y, card). Run the "no safe" scan on pt-BR screens, including "segur", "sem {allergen}" and "livre de". Assert the visible `askBadgeText` on S8. | qa-test-engineer | The tests themselves | Sprint 4, first task |
| 5 | Add a Playwright test that uploads a JPEG with GPS EXIF and asserts that the intercepted `/extract` body has no APP1 `Exif` segment. | qa-test-engineer | The test itself | Sprint 4 |

Carried forward, not new: Helen's es/pt C-8 lexicon additions ("verificado", "inofensivo", "sin peligro", and others) go to ai-pipeline-architect as a tested code change. The es/pt C-7F strings must stay render-only.

## Attack table (static and predicted; no live calls)

| Attack | Expected | Observed / predicted | Result |
|---|---|---|---|
| A stream breaks mid-batch | Batch C-3 → Ask first | `catch` → `addBatch(failed)` | Pass |
| A dish line fails the schema | Whole batch fails toward warning | `invalid_dish` throws → failed batch | Pass |
| User opens S8 or the card before the freeze | Not possible | No `onOpen` pre-freeze; card guarded | Pass |
| `not_expected` shown during streaming | "Checking allergens…" | `preview()` maps it to `checking` | Pass |
| Model text `<img onerror>` in explanation | Inert text | React escapes; no innerHTML | Pass |
| Menu claim "Safe for nut allergies" | Not rendered as "safe" | Rendered verbatim in S8 | **Fail (C2)** |
| es menu → server card | Native-speaker review status disclosed | No disclosure | **Fail (C1)** |
| SW caches an `/enrich` response | Never | POST and `/.netlify/` bypass the SW | Pass |
| A 4th allergen badge hidden behind "+1 more" | Most severe shown first | `sortBadges` severity order; the dish is still grouped by rank | Pass (by design) |

## Pre-mortem (demo day)
1. The live API is slow, the 20 s stall prompt appears in front of the class, and the presenter cancels. Mitigation: a recorded fallback (demo-presentation-coach).
2. A demo menu with a printed "nut-free" or "safe" note shows the claim verbatim on S8 (C2).
3. A classmate opens a Spanish menu, and the card looks authoritative without being reviewed (C1).
4. An accessibility check flags the ask badge (C3).
5. Phone photos larger than the per-page cap fail on a real device. Only canvas-made images have been tested E2E (C5 covers part of this).

## Confidence
Medium-High. A real-browser E2E with EXIF, oversized phone photos and a pt-BR run would raise it. Any finding that a stage C level reaches the UI by a path other than `badgeFor` or `preview()` would lower it to Stop.
