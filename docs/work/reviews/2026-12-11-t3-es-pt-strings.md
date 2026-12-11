# T3: es / pt-BR strings, Stage-C copy, server card (meaning choices for Helen)

Source: Mateo (translation-localization-specialist), 2026-12-11, status: draft awaiting allergen-safety-advisor meaning check.
Files: `app/src/i18n/es.json`, `app/src/i18n/pt-BR.json`, `app/shared/ui/stage-c-copy.ts`, `app/src/lib/server-card.ts`.
Conventions: ES "tú" + "personal" + "menú"; PT-BR "você" + "equipe" + "cardápio"; server card ES "usted". No word meaning "safe" anywhere. "may / likely / unknown" kept as "puede / probablemente / desconocido" and "pode / provavelmente / desconhecido".

## Please check
1. `badge.collapsed`: English "No expected: {list}" reads oddly. I translated the intended meaning ("No se espera: / Não se espera:"). Suggest English "Not expected: {list}".
2. `diet.*` names: "Sin gluten", "Sin lácteos", "Sem glúten", "Sem laticínios" are diet-setting names only (ARR §4.4 exception). Not "livre de" / "sin alérgenos". `diet.fits` "parece encajar / parece se encaixar" mirrors "appears to fit".
3. `diet.conflict`: "no apto / não indicado" for "not suited". "Não indicado" is milder than "no apto"; confirm it still means "do not choose this".
4. `badge.unvalidated.detail`: "no puede descartar su presencia / não consegue descartar a presença" for "can't rule it out".
5. Evidence strings in `stage-c-copy.ts` (`C5F`, `C6`, `C7F`): C-7F reads "El menú afirma que no contiene X. No verificado." (avoids "sin X" and "libre de"). Claim labels: "shellfish" = "mariscos", "seafood" = "pescado y mariscos" (ES) / "frutos do mar" (PT); "nut" = "frutos secos" / "castanhas e nozes". Check these against the C-8 es/pt banned lists.
6. Fryer banner ONE/MANY: "él/ellos" and "ele/eles" refer to the dish(es) that could not be checked, as in English "it/them".
7. `picks.few`: English "{n} best match(es)" rewritten as "Mejores coincidencias en este menú: solo {n}." / "Melhores combinações neste cardápio: apenas {n}." to avoid optional plurals. Same meaning.
8. "Best matches" = "mejores coincidencias" / "melhores combinações". Not "recomendados" (would sound like a promise).
9. `onboard.doesnt`: "adecuado / adequado" for "right for your allergy", not "apto" or "seguro".

## Server card changes (ES and PT-BR; English master = ARR §4.3)
| Item | Before | After | Why |
|---|---|---|---|
| ES ask | "contienen esto ... guarniciones" | "contienen estos alimentos ... aderezos (aliños) y adornos" | "esto" was vague; "guarniciones" = side dishes, not garnishes; aderezo is LatAm, aliño is Spain |
| ES crossContact | "freidoras, sartenes o superficies compartidas" | "freidoras o sartenes compartidas, o sobre superficies compartidas" | "compartidas" now clearly covers all three |
| PT ask | "contêm isso ... temperos e guarnições" | "contêm esses alimentos ... molhos de salada e enfeites" | "guarnição" = side dish in Brazil; dressings = molhos de salada |
| PT crossContact | "fritadeiras, panelas ..." | adds "frigideiras", "compartilhadas" covers all | pans = panelas or frigideiras |
| PT thanks | "Muito obrigado" | "Agradeço muito pela sua ajuda." | "obrigado" is masculine; the user may be female |
| Glossary ES | nata; gambas; anacardos; crema de cacahuete; soja; apionabo; altramuz | "nata o crema de leche"; "gambas o camarones"; avellanas (replaces anacardos, "cashew" has no single word across regions); mantequilla de cacahuete; "soja o soya"; "apio nabo"; "altramuz o lupino" | both regional words where they differ |
| Glossary PT | aipo; amêijoas | "aipo ou salsão"; "vôngoles" | amêijoa is European Portuguese |

Open on the card: ES "puede ponerme muy mal" and PT "me deixar muito mal" are colloquial for "very ill". An allergist or native server should confirm they read as serious (ARR §7). ES tree-nut example changed from English (cashews to hazelnuts). `CARD_REVIEWED` es / pt-BR left false.

## GAP_NOTICE (proposed, final wording is Helen's), in `server-card.ts`
- en: "No reviewed card in this language yet. This card is in English."
- es: "Aún no hay una tarjeta revisada en este idioma. Esta tarjeta está en inglés."
- pt-BR: "Ainda não há um cartão revisado neste idioma. Este cartão está em inglês."
Note: `card.gapOption` ("{code} (English text shown)") and `card.machine` (machine-translated card) describe two different cases. Under the current build the gap shows English, so `card.machine` is unused; keep it only if a machine-filled card returns.

## Addendum: allergen-safety-advisor ruling (Helen, 2026-12-11, Sprint 3 gate)

**Stage-C copy (es, pt-BR): APPROVED** after two fixes. `STAGE_C_COPY_APPROVED` es/pt-BR set to true. **Server card (es, pt-BR): allergen meaning APPROVED, `CARD_REVIEWED` left false.** The flag's own definition needs a human native speaker as well as me. No agent can sign for that (ARR §7 [Verify]).

### Fixes made
| File | Key | Before | After | Why |
|---|---|---|---|---|
| server-card.ts | es `small` | "puede ponerme muy mal" | "puede causarme una reacción alérgica grave" | "Ponerme mal" can sound like an upset stomach. Kitchen staff must hear the word allergic reaction. |
| server-card.ts | pt-BR `small` | "pode me deixar muito mal" | "pode me causar uma reação alérgica grave" | Same reason |
| server-card.ts | es `peanuts` | "cacahuete o maní" | "cacahuete, cacahuate o maní" | "Cacahuate" is the Mexican word. All three regional names are now on the card. |
| server-card.ts | es `sulphites` | "fruta seca" | "frutas deshidratadas" | In Argentina and Chile "fruta seca" means **nuts**, so a nut-allergic reader could misread it. |
| server-card.ts | pt-BR `sulphites` | "frutas secas" | "frutas desidratadas" | Same ambiguity (Christmas "frutas secas" mixes include nuts) |
| server-card.ts | `GAP_NOTICE` | proposed | final (below) | Tells the user not to rely on a card the staff can't read |
| ServerCard.tsx | gap notice | `t("card.machine")` | `GAP_NOTICE[lang]` | The old text said "machine-translated", which is untrue here |
| Results.test.tsx | gap test | asserted `card.machine` text | asserts `GAP_NOTICE.en` and no "machine-translated" | Follows the fix |
| stage-c-copy.ts | `BANNER_FRYER_ONE/MANY` es/pt | "pregunta también por esos" / "pergunte sobre eles também" | "...por los platos fritos" / "...sobre os pratos fritos" | In pt "eles" could mean the unchecked dishes instead of the fried ones. Naming the fried dishes removes that reading. |
| es.json / pt-BR.json | `freeze.done` | "platos comprobados" / "pratos verificados" | "platos analizados" / "pratos analisados" | "Verificado" or "comprobado" on a dish reads as "verified" (an ARR §4.4 banned word in English). |
| pt-BR.json | `diet.conflict` | "não indicado" | "não adequado" | "Não indicado" reads as "not recommended". "Não adequado" matches the force of "no apto". |
| en.json | `badge.collapsed` | "No expected:" | "Not expected:" | It was a grammar error. The meaning is unchanged. |

**Final GAP_NOTICE**
- en: "No reviewed card in this menu's language yet, so this card is in English. Check that the staff can read it. If they can't, don't rely on this card."
- es: "Aún no hay una tarjeta revisada en el idioma de este menú, así que esta tarjeta está en inglés. Comprueba que el personal pueda leerla. Si no puede, no confíes en esta tarjeta."
- pt-BR: "Ainda não há um cartão revisado no idioma deste cardápio, então este cartão está em inglês. Confira se a equipe consegue lê-lo. Se não conseguir, não confie neste cartão."

### Rulings on Mateo's checks
1. `badge.collapsed`: agreed. English now reads "Not expected:".
2. `diet.*` names: OK under the ARR §4.4 diet-name exception.
3. `diet.conflict`: changed to "não adequado" (see above).
4. `badge.unvalidated.detail`: OK. "No puede descartar su presencia" keeps the meaning "can't rule it out".
5. C-7F, C5F, C6: OK. The meaning matches and nothing is softened. Caveat: es/pt C-7F strings contain "no contiene" and "não contém", which are on the C-8 list, and `isC7FEvidence` exempts only the English strings. Localize them only at render, after C-8. If they ever pass through C-8, the filter replaces them with the neutral fallback. That fails toward warning, but the "menu claims" context is lost. Labels "mariscos", "pescado y mariscos", "frutos do mar" and "frutos secos" are OK. They only name the menu's claim and never lower a level.
6. Fryer banners: fixed (see above).
7. and 8. `picks.few`, "mejores coincidencias" and "melhores combinações": OK.
9. `onboard.doesnt` "adecuado/adequado": OK.

The glossary is otherwise OK. Every allergen head word works across regions, and every example is a real source of that allergen. Swapping cashews for hazelnuts in ES is acceptable.

### `card.machine`
Keep the key, but only for a future model-filled card (ARR §4.3 last bullet). Never show it for the English fallback. Before it is used again, the model-filled path needs its own review, with C-8 run on the fill-ins.

### What still blocks `CARD_REVIEWED` es/pt-BR [Verify]
1. A human native speaker of Spanish (one from Spain and one from Latin America if possible) and of Brazilian Portuguese reads the card aloud as restaurant staff would. Record their name and role here.
2. An allergist or registered dietitian confirms the severity line in all three languages ("reacción alérgica grave" is stronger than the English "very ill"). Over-warning is acceptable.
3. Regional check: whether pt-BR "aipo" is read as mandioquinha in some regions. "Aipo ou salsão" should cover this, but confirm.

### C-8 list gaps (owned by me, for ai-pipeline-architect to add in a tested change)
The es/pt list has no equivalents of "verified", "approved", "harmless" or "no risk". Add: "verificado/a/os/as", "aprobado/a", "aprovado/a", "inofensivo/a", "sin peligro", "sem perigo", "apto para tu alergia", "adequado para sua alergia". C-7F es/pt must stay render-only, as described in item 5.
