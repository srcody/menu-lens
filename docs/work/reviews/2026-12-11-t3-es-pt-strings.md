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
