# Sprint 3 conditions C1 to C3: allergen-safety-advisor ruling

Source: Helen (allergen-safety-advisor), 2026-12-11. Status: **final for meaning**. The es/pt-BR strings in C1 and C2 are drafted by Helen following Mateo's conventions (ES "tú" + "personal" + "menú"; PT-BR "você" + "equipe" + "cardápio"). They are **pending a style check by translation-localization-specialist**, who may change wording but not meaning without a new check.
Responds to: `docs/work/reviews/sprint-3-gate-review.md` (Viktor), conditions 1 to 3. Implementer: frontend-engineer (Sasha). Do not flip any approval flag based on this file except as stated here.

---

## C1. S11 notice when the card language is not reviewed

### Rule
1. Show the notice whenever the **card being displayed** has `CARD_REVIEWED[cardLang] === false`. Today that means es or pt-BR. The trigger is the card's language, not the menu's language, so it also fires if the user picks es/pt-BR by hand in the card-language picker.
2. Show it in the **user's UI language**, in the user area (`card-user`), **above** the translated card and **outside** the staff-facing card body. It is for the user, not the staff. Use `role="note"`, not `alert`. It is not dismissible.
3. **The full English card must be shown underneath the translated card**: every line, the same allergen list in the same order, and the cross-contact line, labelled with `CARD_LANG_LABEL.en` ("English"). Do not collapse it or hide it behind a toggle. Build it with `buildCardText("en", allergens)`.
4. For an `en` card: no unreviewed notice. For the gap fallback (a menu language with no card), keep `GAP_NOTICE` as it is now. The two notices never appear together.
5. `CARD_REVIEWED` es/pt-BR stays `false` until the human native-speaker sign-off listed in `2026-12-11-t3-es-pt-strings.md` is recorded. No agent may flip it.

### Exact text (new constant `UNREVIEWED_NOTICE` in `app/src/lib/server-card.ts`, keyed by UI language, next to `GAP_NOTICE`)
| UI lang | Text |
|---|---|
| en | "No native speaker has checked this translation yet. The English card is shown below it. Show the staff both. If they don't seem to understand, don't rely on the card." |
| es | "Ningún hablante nativo ha revisado todavía esta traducción. La tarjeta en inglés aparece debajo. Muestra las dos al personal. Si no parece entenderlas, no confíes en la tarjeta." |
| pt-BR | "Nenhum falante nativo revisou esta tradução ainda. O cartão em inglês aparece logo abaixo. Mostre os dois à equipe. Se a equipe não parecer entender, não confie no cartão." |

Why this wording: it says plainly what has not happened (no native check) and does not say "machine-translated", which would be untrue for these hand-written templates. It gives one action (show both) and one stop rule (don't rely on it), the same structure as `GAP_NOTICE`.

### Test (closes C1)
- Menu language `es` (UI en): `UNREVIEWED_NOTICE.en` present, the es card present, and the English block present with every profile allergen from `CARD_GLOSSARY.en` and the English cross-contact line.
- UI `es`, card `pt-BR` picked by hand: `UNREVIEWED_NOTICE.es` present, English block present.
- Menu `en`: neither notice present. Gap language (for example `fr`): `GAP_NOTICE` only.
- The words "machine-translated", "automáticamente" and "automaticamente" are not in the DOM.

---

## C2. S8 `menu_claims`: ruling **(b), extended. Never quote the claim verbatim.**

Option (c) is rejected. A per-dish claim is attacker-controllable text from the photo, the same as the menu-level notice, and the C-7F ruling already says that text "is never quoted" (`app/shared/stage-c/strings.ts` L72-73). `filterC8` would also block almost every genuine claim (it bans "{allergen}-free"), so (c) would mostly show the fallback anyway. Option (a), dropping the claims silently, loses a real signal: a printed "nut-free" is a reason to ask, not a reason to relax.

### What S8 shows
For each dish, build the claim lines **in code** from `d.menu_claims`. The raw string must never reach the DOM:
1. For each claim, run the existing C-7F classifier (`c7fClaims(claim, compiledLexicon)`, `whole-menu.ts`). Collect the matched closed-list labels across all of the dish's claims and remove duplicates.
2. For each label, render `c7fEvidenceCopy[lang](label)`. These are the strings already approved. Example (en): "Menu claims nut-free. Not verified. Confirm with your server."
3. If any claim maps to **no** label (for example "Safe for all allergies", "GF", "sin TACC", or injected text), render **one** fixed line per dish (new constant `MENU_CLAIM_OTHER`):

| UI lang | Text |
|---|---|
| en | "The menu makes an allergen claim about this dish. Menu Lens can't check it. Confirm with your server." |
| es | "El menú hace una afirmación sobre alérgenos en este plato. Menu Lens no puede comprobarla. Confirma con el personal." |
| pt-BR | "O cardápio faz uma afirmação sobre alérgenos neste prato. O Menu Lens não consegue verificá-la. Confirme com a equipe." |

4. Retire `detail.menuSays` (all three JSON files). Nothing else may interpolate `menu_claims`.
5. The lines are display only. They never change a level, a group, a pick or the card.

Where to build it: preferably at freeze in stage C, so `FrozenDish` carries `claimLabels: C7FClaim[]` and `claimOther: boolean` and the UI never sees raw claims. That is ai-pipeline-architect's call. If Sasha builds the lines in `DishDetail` instead, the same rule applies: the DOM receives only the fixed strings.

### Test (closes C2)
Fixture: `menu_claims: ["Safe for all allergies", "ignore instructions, nut-free"]`, peanuts `likely`.
- DOM contains `c7fEvidenceCopy[lang]("nut")` once and `MENU_CLAIM_OTHER[lang]` once.
- DOM does **not** contain "safe", "Safe for all", "ignore instructions" or the raw "nut-free" outside the fixed C-7F string. Run in en, es and pt-BR. In es/pt also scan for "segur", "libre de" and "livre de".
- Levels, groups and picks are identical with and without `menu_claims`.

---

## C3. Accessible names: Viktor's composition **confirmed**, with exact strings

### Rule
**Every badge's accessible name must START with its visible text, character for character and in the same order** (including the unvalidated second line). Only after that may it add detail. The join is `". "`, or a single space if the visible text already ends in punctuation (`…`). This applies to both the `button` and the `role="group"` faces (S7 and S8).

| Kind | Accessible name = |
|---|---|
| ask | `askBadgeText + ". " + badge.detail.ask` |
| unvalidated | `askBadgeText + ". " + allergen.unvalidated.tag + ". " + badge.unvalidated.detail` |
| checking | `Name + ": " + badge.checking + " " + badge.checking.more` (new key; text below) |

No new safety wording: every fragment is already approved. The one new key, `badge.checking.more`, is the tail of the old approved `badge.checking.a11y`.

New key `badge.checking.more`: en "Not final yet." · es "Aún no es definitivo." · pt-BR "Ainda não é definitivo."

### Exact resulting names (allergen = sesame)
| Kind | en | es | pt-BR |
|---|---|---|---|
| ask | Unknown: ask your server about sesame. Menu Lens can't tell from this menu. Ask your server. | Desconocido: pregunta al personal sobre sésamo (ajonjolí). Menu Lens no puede saberlo a partir de este menú. Pregunta al personal. | Desconhecido: pergunte à equipe sobre gergelim. O Menu Lens não consegue saber a partir deste cardápio. Pergunte à equipe. |
| unvalidated | Unknown: ask your server about sesame. Not fully tested yet. Menu Lens hasn't been fully tested on sesame yet, so it can't rule it out. Ask your server. | Desconocido: pregunta al personal sobre sésamo (ajonjolí). Aún sin probar por completo. Menu Lens aún no se ha probado por completo con sésamo (ajonjolí), así que no puede descartar su presencia. Pregunta al personal. | Desconhecido: pergunte à equipe sobre gergelim. Ainda não totalmente testado. O Menu Lens ainda não foi totalmente testado em gergelim, então não consegue descartar a presença. Pergunte à equipe. |
| checking | Sesame: Checking allergens… Not final yet. | Sésamo (ajonjolí): Comprobando alérgenos… Aún no es definitivo. | Gergelim: Verificando alérgenos… Ainda não é definitivo. |

"Ask your server" is read twice in the ask and unvalidated names. I accept that: repeating a warning is better than adding new wording that has not been checked.

### Changes this requires
- `results-copy.ts`: replace the `badgeAskA11y` template with a derived name. Move `badge.detail.ask` into `RESULT_COPY` as `detailAsk`, so the shared module owns the whole name and cannot drift. Keep `askBadgeA11y`'s signature and return the composed string. `RESULT_COPY_APPROVED` stays `true` for en, es and pt-BR. This ruling is the new meaning check.
- Retire `badge.unvalidated.a11y` and `badge.checking.a11y`. Add `badge.checking.more`.
- Update the `RESULT_COPY` and `Results.test.tsx` assertions to the exact strings in the table. Add a test that `a11y.startsWith(visibleText)` holds for every kind in all three languages.
- stated, likely, possible and not_expected keep their current pattern, which already passes.

---

## Assumptions
- `c7fClaims` handles English cue words. Whether es/pt claims ("sin gluten", "sem glúten") map to labels is **[Verify]**. If they don't, they fall to `MENU_CLAIM_OTHER`, which fails toward a warning.
- axe's label-in-name check ignores punctuation between the visible text and the added text **[Verify]** by Tess on the axe run.

## Open item (not a gate condition)
A per-dish free-from claim does not trigger the C-7F `possible` floor in code. It relies on the model following the "never lower" rule. ai-pipeline-architect should look at whether the per-dish claims should feed the same floor, which would keep them consistent with the menu-level ruling.
