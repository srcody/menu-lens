# Ruling: C5 `ask` badge, crop note and disclaimer wording

Reviewer: allergen-safety-advisor (Helen), 2026-12-11. Closes the wording half of red-team C5 / B6 (`docs/work/reviews/crop-ask-rule-review.md`, `docs/work/reviews/ask-recall-ruling.md` line 34). Verification (rendered UI) stays with frontend-engineer and qa-test-engineer.

## 1. Canonical EN `ask` badge (supersedes AR 2.2 `badge.ask`)

Problem: the two drafts each miss one thing.
- `results-copy.ts` "Unknown; ask your server" names the next step but **not the allergen**. With two profile allergens on one dish, the user cannot tell which one is unknown, and the server card question loses its subject.
- `ux-flows.md` "Unknown: ask about {allergen}" names the allergen but **not who to ask**, which is the C5 gap.

| Key | Canonical EN (exact) |
|---|---|
| `badge.ask` | `Unknown: ask your server about {allergen}` |
| `badge.ask.a11y` | `{Allergen}: unknown. Menu Lens can't tell. Ask your server.` (unchanged) |
| `badge.ask.detail` | `Menu Lens can't tell from this menu. Ask your server.` (unchanged) |
| `badge.unvalidated` | `Unknown: ask your server about {allergen}` + second line `Not fully tested yet` |
| `badge.unvalidated.a11y` | `{Allergen}: unknown. Menu Lens hasn't been fully tested on this allergen yet. Ask your server.` |
| `badge.unvalidated.detail` | unchanged |

Why it meets both rules: "Unknown" is the state, "ask your server" is the next step (C5), and the allergen is named (AR 2.2). The reason ("can't tell", or "not fully tested", or the crop note) is carried by the a11y label, tap detail and crop note, which is where there is room for it. The unvalidated badge stays the standard Ask badge plus one tag (OD-4 one-look rule). `{allergen}` still comes only from the fixed per-language display table, never model text. Colon, not semicolon, to match the other four badges.

**Both files change.** Viktor to confirm this string satisfies C5 (it contains his "Unknown ... ask your server" plus the allergen).

### Edits to apply
**backend-engineer or frontend-engineer, `app/shared/ui/results-copy.ts`:**
- `badgeAsk` becomes a template: EN `"Unknown: ask your server about {allergen}"`.
- `askBadgeText(level, lang)` gains an `allergenDisplayName` argument taken from the fixed display table; it must never accept model text. Add `badgeAskA11y` with the a11y string above.
- Update the header comment line 3 to the new string.
- qa-test-engineer: assert the rendered badge contains both "ask your server" and the allergen name; keep the "no `safe`" assertion.

**ux-designer, `docs/work/design/ux-flows.md`:**
- L246 badge text -> "Unknown: ask your server about peanuts".
- L254 text -> "Unknown: ask your server about {Allergen}"; a11y -> the `badge.unvalidated.a11y` string above.
- L464, L485 wireframes -> "[?] Unknown: ask your server about sesame"; L471 -> "(?) Unknown: ask your server about mustard / Not fully tested yet".
- L562 `badge.ask`, L566 `badge.unvalidated`, L567 `badge.unvalidated.a11y` -> strings above; note "AR C5 ruling 2026-12-11 exact".
- L256 and L258: "AR 2.2 string" -> "C5 ruling string".

## 2. EN crop note: **amended**; EN disclaimer: **approved**

Crop note, amended (exact):
`Part of this description is cut off or hard to read, so Menu Lens can't fully check this dish. Retake the photo or ask your server.`

Reasons: (a) the note also shows for `unclear`, where nothing is cut off; (b) the draft didn't say the allergen check is incomplete, so a user could still trust the dish's other badges. The new text gives reason + consequence + two next steps.

Disclaimer approved verbatim: `Menu Lens estimates ingredients from the menu and typical recipes. Always confirm allergens with restaurant staff.` (matches `disclaimer.results`, ux-flows L552).

## 3. ES and PT-BR disclaimers: safety meaning

| Lang | Text | Safety ruling |
|---|---|---|
| ES | "Menu Lens estima los ingredientes a partir del menú y de recetas típicas. Confirma siempre los alérgenos con el personal del restaurante." | **Approved for meaning.** "estima" keeps the uncertainty; "Confirma siempre" keeps the imperative and "always"; no reassurance word. |
| PT-BR | "O Menu Lens estima os ingredientes a partir do cardápio e de receitas típicas. Confirme sempre os alérgenos com a equipe do restaurante." | **Approved for meaning.** Same three elements present. |

For Mateo (not safety-blocking): ES "menú" vs "carta" (in Spain "menú" can mean set menu); tú vs usted register; PT badge uses "atendente" but disclaimer uses "equipe", so pick one staff term per language.

**ES/PT `badgeAsk` and `cropNote` are not approved:** they translate the superseded EN. Mateo re-translates from the EN in sections 1 and 2, keeping: the state word (unknown), "ask" + staff, the allergen name, and for the crop note "can't fully check". Then back to Helen for a meaning check. Never "seguro" (ES and PT) or "sin {alérgeno}" / "sem {alérgeno}".

## Addendum: ES/PT-BR meaning check (2026-12-11)

Checked: `results-copy.ts` es and pt-BR `badgeAsk`, `badgeAskA11y`, `cropNote`, and `ALLERGEN_DISPLAY` es and pt-BR.

**Copy strings: approved for safety meaning.** Each keeps the state word (desconocido/desconhecido), the next step (ask staff: "personal"/"equipe"), the allergen, and for the crop note the consequence "can't fully check this dish". No reassuring words ("seguro", "sin"/"sem").

**Display table: one amendment, blocking.** `tree_nuts` names are ambiguous where it matters most (the profile chip and the badge):
- ES "frutos secos": in much of Latin America this also means dried fruit (raisins, apricots), so a walnut- or almond-allergic user may not recognise it.
- PT-BR "castanhas e nozes": an almond- or hazelnut-allergic user may not see their nut in it.

Exact edits (frontend-engineer or backend-engineer, `app/shared/ui/results-copy.ts`):
- `ALLERGEN_DISPLAY.es.tree_nuts`: `"frutos secos (nueces, almendras…)"`
- `ALLERGEN_DISPLAY["pt-BR"].tree_nuts`: `"castanhas e nozes (amêndoa, avelã…)"`

Once these two edits land, set `RESULT_COPY_APPROVED` to `{ en: true, es: true, "pt-BR": true }` and update `app/tests/ui/results-copy.test.ts` to match. No further review needed if the strings are exactly as above.

Non-blocking for Mateo: gender agreement in the a11y text ("Leche: desconocida"); "soja" vs "soya"; "aipo" vs "salsão". None changes safety meaning.

## Open
- [Verify] Long names ("crustacean shellfish") may wrap to two lines; ux-designer to confirm the badge allows wrap and never truncates the allergen name.
- DONE (865776f): `.claude/skills/allergen-taxonomy` badge column updated to the canonical string.
- DONE: tree_nuts display amendments applied and `RESULT_COPY_APPROVED` set to all true.
