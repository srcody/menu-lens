# Menu Lens UX flows, wireframes and accessibility checklist

- **Author agent:** ux-designer (Mika, UX & Accessibility Designer)
- **Date:** 2026-12-10
- **Version:** v1.1.2 (2026-12-11)
- **Status:** v1.1.1, applies the allergen-safety-advisor "Sprint 2 start sign-off" wording (failed-dish banner, "Not fully tested yet"). Earlier: v1.1, revised after red-team review of Sprint 1 (conditions C2 and C13; owner decision OD-4). See the changelog at the end of this file.
- **Question it answers:** What screens, flows, components, states and accessibility rules does the Menu Lens MVP need so that a person with a severe allergy, in a dim restaurant, with one free hand, can get from photo to a confident next step (a pick, a question for the server, or the server card) without ever being told a dish is "safe"?
- **Inputs read:** `CLAUDE.md`, `docs/01`, `02`, `04`, `05`, `07`, `08`, `09`, `knowledge/ux-designer/README.md`, `knowledge/shared/README.md` (both hold only READMEs: no project documents yet).
- **Allergen wording status:** aligned with `docs/work/spec/allergen-rules-review.md` (Helen, status final for Sprint 1, read 2026-12-10). Badge strings, group headings, banner, chat and no-picks strings below are **her exact strings** (cited as "AR section"). Anything I invented is marked "UX draft, pending allergen review". Remaining open items there (Q1 to Q6) are the project owner's. Strings are keyed so they can change without redesign.
- **Deviation from `personalized-ranking` skill:** the skill lets *Possible/Ask* dishes stay rankable as demoted picks; the allergen review (rules R3, ALG-4, ALG-5) says they are **never** a pick and go to an "Ask your server first" group. I follow the allergen review (stricter) and flag it in section 14.
- **Evidence labels:** [Sourced] = from a named doc or standard; [Estimate] = my judgment, inputs shown; [Verify] = needs a check by the named owner.

---

## 1. Design principles (derived from the personas in `docs/02`)

1. **Warn first, reassure never.** Absence of a flag must never look like approval. Every profile allergen gets an explicit badge on every dish, including "No X expected; confirm" (`docs/05`, `docs/08` [Sourced]).
2. **The human step is always one tap away.** "Show server card" is reachable from every result screen with the thumb.
3. **One hand, dim room.** Primary actions in the bottom 40% of the screen, dark mode default-follows system, no hover, no drag-only gestures.
4. **Progressive disclosure.** List shows name, one-line explanation, price, profile-allergen badges. Detail shows evidence, all allergens, diets, calories.
5. **Fail toward warning in the UI too.** Until whole-menu rules run and levels freeze, no `not_expected` badge is ever shown: it renders as the single string "Checking allergens…" (`badge.checking`, freeze rule, `docs/work/spec/ai-pipeline-design.md` v1.1 S.9 #7). If the stream breaks, unfinished dishes become level *Ask* with "Menu Lens couldn't check allergens for these dishes. Ask your server." A dish is never shown unflagged, and never shown as "No X expected" before the freeze.
6. **Plain words, short sentences.** Reading level target around grade 6 [Estimate]; no jargon like "cross-contact" without a gloss.

---

## 2. MVP screen list and navigation map

| ID | Screen | MVP tier (`docs/01`) | Reached from |
|---|---|---|---|
| S0 | Splash / language detect | M6 | App launch (first run only) |
| S1 | Onboarding 1: language, what it does and doesn't do, disclaimer, privacy | M9, M6 | S0 |
| S2 | Onboarding 2: allergens (US 9, EU 14 toggle) | M4, M6 | S1 |
| S3 | Onboarding 3: diets, budget, likes (optional) | M5, M6 | S2 |
| S4 | Home / Scan | M1 | Tab 1, after S3 |
| S5 | Capture (camera or gallery, up to 3 pages) | M1 | S4 |
| S6 | Processing + streaming results (same screen as S7, see 3.3; **pre-freeze state**: no picks, chat or server card until levels freeze) | M2, M3 | S5 |
| S7 | Results list: disclaimer, allergy banner, Best matches card, "Ask your server first" and "Contains your allergens" groups, full menu by section | M4, M5, M7, M9 | S6, S12 |
| S8 | Dish detail | M3, M4, M5, S1 | S7, S9, S10 |
| S9 | Picks for me (full view of the 3 picks) | M7 | S7 |
| S10 | Ask the menu (chat) | S2 | S7 bottom bar |
| S11 | Server card (full screen) | M8 | S7 bottom bar, S8, S13 |
| S12 | History list | S3 | Tab 2 |
| S13 | Profile and settings (edit allergens/diets/language, generic server card, delete all data, about/disclaimer) | M6 | Tab 3 |
| E1-E8 | Error and empty states (section 6) | M9 | Various |

**Navigation: bottom tab bar** (thumb reach) with three tabs: **Scan**, **History**, **Profile**. Results and below are a stack under Scan or History. Server card is a full-screen modal that returns to where it was opened.

```
 First run:   S0 -> S1 -> S2 -> S3 -> S4
                      (S3 skippable; S2 never skippable: must answer)
 Main loop:   S4 Scan -> S5 Capture -> S6/S7 Results --+--> S8 Dish detail --> S11 Server card
                          ^   retake                   +--> S9 Picks for me
                          +----- E1 needs retake        +--> S10 Ask the menu
                                                        +--> S11 Server card
 Tabs:        [Scan S4] [History S12 -> S7 (saved scan)] [Profile S13 -> S11 generic card]
```

Server card is reachable **without scanning** from Profile (S13): the user picks the restaurant's language, because Maya may want the card before the food arrives or before photographing the menu.

---

## 3. Flows

### 3.1 First run and on-device profile setup (S0 to S4)

Goal: 3 steps or fewer [Sourced: `ux-accessibility` skill]. Target time under 90 seconds [Estimate: 3 screens, about 6 to 10 taps].

| Step | Screen | What the user does | Design decisions |
|---|---|---|---|
| 0 | S0 | Nothing. App reads `navigator.language` and pre-selects EN / ES / PT-BR, else EN. | The disclaimer must be read in a language the user understands, so language is the **first** control. |
| 1 | S1 | Confirms language (3 large radio buttons); reads three short blocks: *What it does*, *What it doesn't do*, *Privacy*; taps "I understand, continue". Acknowledgement is required before the first scan (ALG-21). | Disclaimer text from `docs/08` is shown verbatim (pending translation review), plus the unchecked-allergens note (AR 4.1): "Menu Lens checks only the allergens in your profile list. It does not check other allergies or intolerances." Button label is "I understand", not "Accept" (it is an acknowledgement, not a contract). Privacy block: "Your allergies and scans stay on this phone. Photos are sent to be read and are not stored." [Sourced `docs/08`]. Age line "Not for children under 13 without a parent" [Verify COPPA, privacy-legal-advisor]. |
| 2 | S2 | Taps allergen tiles (US 9 as a 2-column grid of large toggles). An expander "More allergens (6)" adds gluten (cereals), celery, mustard, lupin, molluscs, sulphites. **OD-4 (owner decision): all 15 keys are always checked, and unvalidated keys are selectable but flagged** (see "Unvalidated keys" below and 4.1). The "Show EU 14" switch is dropped. Must choose either one or more allergens or the explicit tile **"I have no food allergies"**. | "Continue" stays disabled until one of the two is chosen, so "unanswered" never gets confused with "none". Each tile: icon + name + a pressed state that is not color-only (check mark badge and thicker border). Tile helper text lists hidden sources on tap (e.g. sesame: tahini, hummus) [Sourced `docs/05`]. |
| 3 | S3 | Optional: diets (multi-select chips), budget max per dish (number field, currency from locale), likes/dislikes (free text chips). | "Skip for now" is allowed. Budget field uses `inputmode="decimal"`. Likes/dislikes feed only ranking. |
| Done | S4 | Lands on Scan with a one-line confirmation "Profile saved on this phone" in a polite live region. | Profile summary chip row shown on S4 and S7: "Peanuts, Sesame . Vegan . EN". Tapping it opens S13. |

**Unvalidated keys (OD-4)**
- A key is "unvalidated" until it passes the same eval gate as the US 9 (recall >= 98%, zero critical errors) [Sourced: `docs/work/sprint-1-summary.md` OD-4]. The list comes from a single config (`VALIDATED_ALLERGEN_KEYS`), not from the UI; initially all 6 EU-only keys are unvalidated [Estimate: the eval has not run, so none has passed; ai-evaluation-engineer to confirm].
- **In the picker:** the tile is selectable like any other, but carries a persistent text tag "Not fully tested yet" (icon + text, not color only) and the tile's helper text says: "Menu Lens checks for this allergen, but it hasn't been fully tested yet. When it finds no sign of {Allergen}, it will still tell you to ask your server." (`allergen.unvalidated.help`, AR Sprint 2 sign-off item 3, exact.) Selecting it never opens a blocking dialog; it is one extra line, announced when the tile is focused ("Mustard, not fully tested yet, not selected").
- **In the profile summary chip, S7 and S13:** the chip reads "Mustard (not fully tested yet)" (`{Allergen} (not fully tested yet)`, AR sign-off item 3). The tag is never dropped to save space.
- **Effect on results:** for an unvalidated profile key, a stage-C `not_expected` is displayed as the standard *Ask* badge "Unknown: ask your server about {Allergen}" with the tag "Not fully tested yet" (4.1, `badge.unvalidated`), never as "No X expected". The dish goes to the "Ask your server first" group and is never a pick. Stated, Likely, Possible and Ask display normally, because the floors only raise levels.
- **Server card:** unvalidated allergens are listed exactly like validated ones (the card asks the question; it never claims anything).
- **When a key becomes validated** (config change): the tag disappears and `not_expected` shows the normal badge on the next render; no profile migration.

**Safety rules for this flow**
- If the user chose "I have no food allergies" **and** no diets, S7 shows a persistent info line "No profile set, so nothing was filtered. Add your allergies in Profile." [UX draft, pending allergen review]. When the profile has any allergen, S7 shows the **allergy banner** (AR 4.1): "Menu Lens can be wrong. Show your allergy card and confirm every dish with your server." with a one-tap "Show allergy card" (ALG-8). A user who skips profile setup entirely cannot reach S7 without this line.
- Profile edits are autosaved, and S7 re-ranks in code instantly (ranking is deterministic, in the browser: `docs/04` stage C).
- "Delete all my data" lives in S13 with a confirm dialog (WCAG 3.3.4).

### 3.2 Camera capture, retake and quality guidance (S4 to S5)

```
S4 Scan --tap "Take photo"--> S5 capture (native camera via <input capture=environment>)
   --> thumbnail strip (1..3 pages) --> "Read menu" --> S6
   --> failure paths: E1 (needs_retake), E2 (not a menu), E3 (offline), E4 (timeout), E5 (photo too big/ wrong type)
```

- **Baseline** is `<input type=file accept="image/*" capture="environment">` [Sourced: `react-pwa-camera` skill]. A live in-app viewfinder with a framing guide is a **Could**, only if frontend-engineer has time. The framing guide is therefore replaced in the baseline by a **pre-capture tips sheet** (shown on S4, dismissible, remembered).
- **Tips sheet (4 lines, icon + text):** "Lay the menu flat", "Fill the frame, keep the text sharp", "Use light: turn on the torch or move near a lamp", "One page per photo, up to 3 pages".
- **After each photo:** thumbnail strip with page number, "Retake" and "Remove" buttons per thumbnail, "Add another page" (disabled at 3 with the reason in text: "3 pages is the maximum"), and "Read menu" primary button at the bottom. Reordering uses **Move up / Move down buttons**, not drag-only (WCAG 2.5.7). Each thumbnail has alt text "Menu page 2 of 3".
- **Client-side checks before upload** (cheap, optional, frontend-engineer [Verify] feasibility): file type and size under the 5 MB limit [Sourced `docs/07`], after resize to about 1,600 px long edge [Sourced `docs/04`, Verify]. Blur or darkness detection on the device is a **Could**; the authoritative check is stage A's `needs_retake` (`docs/04`).
- **Quality guidance on `needs_retake`** (E1): say *what* is wrong, if the API tells us (blurry, too dark, cropped, glare, angled), and show the one matching tip plus the original thumbnail so the user sees which page. Never show a partial guess.
- **Privacy microcopy** under "Read menu": "Photos are sent to be read and are not stored." EXIF is stripped by the canvas re-encode [Sourced `react-pwa-camera`, `docs/07`].
- **One-handed:** "Take photo" is a full-width button in the bottom thumb zone; thumbnails sit above it.

### 3.3 Streaming results list (S6 to S7)

Stage A returns the menu, stage B streams enriched dishes [Sourced `docs/04`, `docs/07`]. Latency target: first results at about 15 s p50, 30 s p90 [Sourced `docs/01`, Estimate]. **N5 (carried to C15, S3 gate):** these figures are not slow-request thresholds. Until C15 sets E4 values from measured p75/p90, the only slow trigger is "no stream data for 20 s" (see E4).

| Phase | What the screen shows |
|---|---|
| 0 to extraction done | Full-screen progress with a **named stage**: "Reading the menu..." (step 1 of 3). Cancel button. Thumbnails of pages above. |
| Menu extracted | Section headers and dish **names** appear immediately, each row with a "Checking ingredients…" placeholder (`dish.checkingIngredients`) and no allergen-based ordering. Stage text: "Checking ingredients… 12 of 30 dishes" (`stage.checkingIngredients`). |
| Dishes enriched, **before the freeze** | Each row fills in: explanation, price. Per profile allergen, by level: *Stated, Likely, Possible, Ask* may show their normal badge early, because the whole-menu rules can only raise a level [Sourced: `ai-pipeline-design.md` v1.1 S.9 #7]. A *Not expected* result is **never shown**: that slot shows the single keyed string **"Checking allergens…"** (`badge.checking`). No other wording, no per-allergen variants, no "No X expected" flicker. Rows do **not** reorder or jump. |
| **Freeze** (C-5, C-7 and the diet step have run on the whole menu) | Levels lock. Every "Checking allergens…" slot is replaced at once by its final badge (including the OD-4 "Ask your server first" badge for unvalidated keys). Then, and only then, code runs grouping and ranking (C-9). The Best matches card and the "Ask your server first" and "Contains your allergens" groups appear, with one live announcement. Reason lines arrive later (stage C reasons call): until then the picks show without reasons and are still usable. |
| Stream breaks or the user cancels | Rows not finished become level *Ask* for every allergen (AR ALG-18, C-3) with the exact per-dish row text "Menu Lens couldn't check allergens for these dishes. Ask your server." (`check.failed`) and a "Try again" button. After the freeze, S7 also shows the **failed-dish banner** (E9, section 6): `banner.failed.one` for 1 dish, `banner.failed.many` for 2 or more, plus the fryer sentence only when C-5F fired. Whole-menu rules still run on what arrived, then the freeze happens. Those dishes land in "Ask your server first" and are never picks. Best matches are built only from frozen, fully checked dishes. |

**Controls disabled until the freeze (S.9 #7, AC-4.8)**

| Control | Pre-freeze state | How it is disabled |
|---|---|---|
| Best matches card and group headings | Not rendered. Instead a single in-flow line: "Best matches appear when allergen checks finish." (`freeze.wait.picks`, UX draft) | Not in the DOM, so a screen reader cannot reach a half-checked pick |
| "Ask the menu" (chat, S10) | Visible, `aria-disabled="true"`, 44x44 px, label "Ask the menu" with the reason text beside it: "Available when allergen checks finish." (`freeze.wait.chat`) | Real disabled state, announced; not removed, so the layout does not jump |
| "Show server card" (S11) and "Show allergy card" in the banner | Same pattern: visible, `aria-disabled`, reason "Available when allergen checks finish." (`freeze.wait.card`) | Cannot be opened from S7/S8. The generic card from Profile (S13) is unaffected: it uses only the profile, not scan results [Estimate: it holds no dish levels; ai-pipeline-architect to confirm] |
| "See all" (S9) and dish-detail "Ask about this dish" | Disabled the same way | |

On freeze, the three controls switch to enabled in the same render as the badges, so the user never sees an enabled control beside an unchecked badge. Focus stays where it was; the polite live region says "Allergen checks finished. {n} dishes checked." and the controls need no further announcement.

**Design rules**
- Top picks, chat and the server card are **not computed, shown or enabled until the freeze** (or the stream has failed and the freeze has run on the failure result). Showing them from a half-checked menu could surface a dish whose later flag would exclude it. The wait is a few seconds to about a minute [Estimate: full-menu time about 65 to 125 s per `docs/work/reviews/sprint-1-spec-review.md` 4.7], mitigated by the visible dish list and by the always-available generic card in Profile.
- "Checking allergens…" is a keyed string with no variants and it is the **only** pre-freeze replacement for `not_expected`. Frontend test: render a stream with `not_expected` for every key before the freeze and assert that the string "No ... expected" appears zero times in the DOM.
- The user can act on a dish's other content (name, explanation, price) before the freeze, but dish detail (S8) shows the same "Checking allergens…" for `not_expected` keys, and the same disabled controls.
- The disclaimer (3.9) is visible from the first moment dishes appear.
- **Screen readers:** one polite live region, announcing at most: stage changes ("Reading the menu", "Checking ingredients, 12 of 30 dishes", "Checking allergens", then "Allergen checks finished. 30 dishes checked. 3 best matches.") and throttled to one message per 3 seconds or per section [Estimate]. Individual dishes are **not** announced as they arrive. Focus never moves automatically.
- **Reduced motion:** no shimmer or slide-in; static "Checking allergens…" text and an instant fade-less swap at the freeze.
- Abort on leaving the screen (`AbortController`, [Sourced `react-pwa-camera`]).

### 3.4 Dish detail (S8)

Opened by tapping a dish row. Shows, top to bottom: dish name as printed (original language), translation/explanation in the user's language (1 to 2 sentences, `dish-translation-localization` skill rule), price, **profile allergen badges** (large), then "All allergens" list (every allergen with level and **evidence on the page, not behind a tap**), diet fit per diet in profile, ingredients (two groups: *Stated on menu* and *Typical for this dish*), calorie range (S1 feature; "about 450 to 700 kcal, a typical portion [Estimate]" never a single number unless the menu states it [Sourced `docs/05`]), "Ask about this dish" (opens S10 pre-filled) and "Show server card" (S11, with this dish named as optional line: Could). Disclaimer repeated at the bottom, in flow.

Evidence was "on tap" in `docs/04`. I propose **always visible on the detail screen** (no hidden tap) because tap-to-reveal is a poor pattern for screen-reader and low-vision users. Listed under proposed doc updates.

### 3.5 Picks for me (S9)

- The picks card sits at the top of S7 (3 compact rows) with the heading **"Best matches for your profile"** and the subline "None of your allergens are expected in these dishes' standard recipes. Confirm with your server." (AR 4.1). Never "Safe picks" or "Top picks for you" in user-facing text ("Top picks" is only the internal name). "See all" opens S9 where each pick is a full card: name, explanation, price, one-line reason, profile badges (all "No X expected. Confirm."), and a link to the other two groups.
- **Only dishes where every profile allergen is *Not expected* on a validated key, after the freeze (and diet fit is yes), can be a pick** (AR ALG-5, S.9 #7, OD-4). *Possible* and *Ask* dishes go to the group **"Ask your server first"** with the subline "These dishes may contain your allergens, or Menu Lens can't tell." They are visible and never hidden.
- **Fewer than 3 survive:** the card says plainly how many ("Only 1 best match on this menu.", UX draft) with the Server card button directly beneath. **Zero survive:** the exact AR string "Menu Lens couldn't find a dish where none of your allergens are expected. Show your allergy card and ask what the kitchen can make for you." Never fill the gap with demoted or excluded dishes.
- Reason lines must not contradict flags: they are shown only after the code check, otherwise the reason is omitted (frontend and ai-pipeline-architect to agree on the check).

### 3.6 Ask about a dish or the menu (S10)

- Opens from S7 bottom bar or S8. Header: dish context chip (if from S8) and the disclaimer in full.
- Empty state shows 4 suggested questions as buttons, localised: "What is the least spicy dish?", "What has no shellfish in the standard recipe?" (wording avoids "free"), "What's best under $15?", "Explain [dish]".
- Answers stream into a live region politely; each answer cites dishes as **tappable dish chips** that open S8.
- The chat **cannot raise confidence**. Exact AR 4.2 strings are used: footer on every answer "Based on the menu and typical recipes. Please confirm with your server."; for a "can I eat it" question "I can't confirm that any dish is safe for your allergy. Here's what I see: {dish}: {badge}. Please confirm with your server and show them your allergy card."; for possible/ask "I can't tell whether {dish} contains {Allergen}. Please ask your server." Every dish an answer names is rendered with its stage-C badge by code (AR 5.4), as a tappable chip, plus a Server card button. (These are the only places the word "safe" may appear, quoting the user's question; AR 4.4 ban otherwise applies.)
- Input is anchored above the keyboard (visual viewport aware, WCAG 2.4.11 focus not obscured). Send button 44x44 px minimum.
- Chat history is session-only in MVP, not saved (Estimate: reduces health-data persisted). [Verify with privacy-legal-advisor]

### 3.7 Allergy server card (S11)

Purpose: turn uncertainty into an action [Sourced `docs/01` M8].

```
+----------------------------------+
| [X Close]      Card language: ES [change]  <- language SELECTOR (which language staff read), not a show/hide toggle
|                                  |
|  ALERGIA ALIMENTARIA GRAVE       |   (menu's language, very large)
|                                  |
|  Tengo una alergia alimentaria   |
|  grave. No puedo comer:          |
|   * cacahuate (mani)             |
|   * ajonjoli (sesamo)            |
|                                  |
|  Por favor, ayudeme a evitarlos  |
|  en todo lo que prepare:         |
|  salsas, aceites, caldos, aderezos|
|  y guarniciones, y en freidoras, |
|  sartenes y superficies          |
|  compartidas. Gracias.           |
|                                  |
|  - - - - - - - - - - - - - - -   |
|  In your language:               |   <- ALWAYS shown under the menu-language text (AR 4.3); no hide control
|  I have a serious food allergy.  |
|  I cannot eat: peanuts (...),    |
|  sesame (...). Even a small      |
|  amount can make me very ill...  |
|                                  |
|  Not reviewed notice (only when  |
|  not a reviewed template)        |
|                                  |
| [ Bigger text A+ ] [ Contrast ]  |
+----------------------------------+
```
**v1.1 correction (C13, D-10):** the v1.0 wireframe had an `[ES | EN]` show/hide-translation toggle and Spanish text that asked which dishes "don't contain" the allergens. Both are removed. The card has **no translation toggle** (the user's-language text is always visible under the menu-language text), and it **never asks which dishes do not contain, are free of, or are safe from the allergens**: it states the allergy and asks the staff to avoid the allergens in preparation, per the AR 4.3 template. The Spanish text above is a **layout placeholder only**, not reviewed wording: the exact card strings come from AR 4.3 and the reviewed es and pt templates (translation-localization-specialist and allergen-safety-advisor own them) [Verify]. The "card language" control only changes which language is printed on top; it never removes the user's-language block, and the card is also disabled before the freeze when opened from S7/S8 (3.3).

**Final card text is the English master template in AR 4.3** (serious allergy; each allergen with 2 to 3 plain examples; "even a small amount can make me very ill"; sauces, oils, stocks, dressings and garnishes; shared fryers, pans and surfaces; thank you). Layout rule: **bilingual, menu language on top, user's language underneath** (AR 4.3), so the user can check what the staff reads. This replaces the "show translation" toggle in the `ux-accessibility` skill: with no toggle, the user cannot show staff an unchecked card by mistake. A "Hide my-language text" control is not offered in the MVP.

- **Language selection:** default is the menu's language detected by stage A; selector for the user to change it (the user knows where they are). From Profile, the user picks the language manually.
- **Reviewed templates** for the top languages (en, es, pt at minimum, AR 5.5) are fixed strings with a reviewed allergen glossary. Other languages are model-filled, and the card shows (in the user's language) "This card was machine-translated and not reviewed. Point to the English text too if you can." and **always includes the English text** (AR 4.3) [Sourced `docs/04`]. Because templates are fixed strings, the card for those languages can be built **offline, on the device** [Verify: frontend + translation-localization-specialist].
- Text is real text (not an image) with `lang` attribute for the card language (WCAG 3.1.2) so screen readers pronounce it correctly.
- Large type: base 28 px, user can step up to 48 px [Estimate]; text wraps, never truncates; allergen list is a real `<ul>`.
- High-contrast card palette independent of theme (black on white or white on black, user toggle) because staff may view it in a bright kitchen or a dark bar.
- Screen wake-lock while the card is open [Verify: Screen Wake Lock API support on target browsers].
- The card **never** includes the word "safe" and never claims a dish is fine; it asks the question. Wording is the AR 4.3 template.
- Allergens on the card come from the profile (`docs/04` stage E). Optional line "I am considering: [dish]" is a **Could**.
- Severity is not in the profile today and the AR 4.3 template uses "serious food allergy" for all. AR Q4 proposes an **opt-in line** such as "I carry an epinephrine auto-injector" (needs allergist wording review). UX: if approved, a single optional checkbox in S2, off by default, and a visible preview of the line on the card. Not designed further until Q4 is decided.

### 3.8 History (S12)

- List of saved scans, newest first: date and time, cuisine guess, dish count, and first 3 dish names. **No photo thumbnail**, because photos are never stored [Sourced `docs/01`, `docs/08`]. Restaurant name is not reliably extracted, so a user-editable label ("Add a name") is a Could.
- Opening a saved scan goes to S7 re-ranked against the **current** profile (enrichment is profile-independent: `docs/04` [Sourced]). If the profile changed since the scan, a line says "Your profile changed since this scan. Results were updated."
- Each row has a Delete button (confirm), and the page top has "Delete all history" (confirm, 3.3.4). Footer text: "Saved only on this phone."
- Offline: History works fully offline (S4 feature in `docs/01`); see 6.
- Empty state: "No scans yet. Scan a menu to see it here." with a "Scan a menu" button.
- Storage limit: show a calm message when the browser refuses a write ("Couldn't save this scan on your phone. You can still use the results now.").

### 3.9 Disclaimer placement (applies to S6/S7, S8, S9, S10, saved scans from S12)

Required text, verbatim in English (`docs/05`, `docs/08` [Sourced]): **"Menu Lens estimates ingredients from the menu and typical recipes. Always confirm allergens with restaurant staff."** Translations are fixed, reviewed strings (pending translation-localization-specialist and allergen review).

| Screen | Placement | Notes |
|---|---|---|
| S7 Results and S6 streaming | **In-flow block directly above the allergy banner and Best matches card**, inside the first viewport at 100% and 200% zoom | Not dismissible, not collapsible, not behind a tooltip. A screenshot of any results view contains it. |
| S8 Dish detail | In-flow, directly under the badge group, plus repeated at the bottom | Close to the allergen data it qualifies |
| S9 Picks | In-flow at top | |
| S10 Chat | Pinned banner under the header (2 lines max, scrolls away only with the header collapsed at 200% zoom: acceptable [Estimate]) | Also re-shown if the answer mentions an allergen |
| S12 saved scan | Same as S7 | |
| S11 Server card | Not the Menu Lens disclaimer; staff-facing card only. A small line below the card for the user: "Always confirm allergens with staff." | Keeps the card clean for staff |
| Bottom action bar (S7, S8) | "Show server card" button, always visible, label includes the allergen count, e.g. "Show server card (2 allergens)" | Not the disclaimer, a companion |

---

## 4. Allergen badge and diet chip design

### 4.1 Five confidence levels (from `docs/04` and the `allergen-taxonomy` skill [Sourced])

`docs/01` lists four levels (Stated, Likely, Possible, Ask). `docs/04` and the skill list five (adds Not expected). **I design for five** and propose aligning `docs/01` (section 7).

Every badge = **shape/icon + text label + border/fill pattern + position of emphasis**. Color is a fourth, redundant channel. Remove color (grayscale test) and all five are still distinct.

| Level | Icon (shape) | Fill / border style | Badge text (EN, AR 2.2 exact) | Screen-reader label | In profile: ranking effect [Sourced `personalized-ranking`] |
|---|---|---|---|---|---|
| **Stated** | Solid octagon (stop shape) with "!" | Solid fill, thick border, bold text | "Contains peanuts (on menu)" | "Peanuts: stated on the menu. {evidence}" | Excluded: "Contains your allergens" group |
| **Likely** | Solid triangle with "!" | Solid fill, medium border, bold text (same alert family as Stated) | "Likely contains peanuts" | "Peanuts: likely. {evidence}" | Excluded |
| **Possible** | Outlined diamond with "~" | Light fill, dashed border, regular text (caution style) | "May contain peanuts" | "Peanuts: possible. {evidence}. Ask your server." | Demoted: "Ask your server first"; never a pick |
| **Ask** (can't tell) | Outlined circle with "?" | No fill, dotted border, regular text (caution style) | "Unknown: ask your server about peanuts" | "Peanuts: unknown. Menu Lens can't tell. Ask your server." | Demoted; never a pick |
| **Not expected** | Outlined circle with a dash. **No check mark, no shield, no green** | No fill, thin solid border, neutral grey, **smallest visual weight but never hidden** | "No peanuts expected. Confirm." | "Peanuts: none expected in the standard recipe. Confirm with your server." | Eligible for Best matches, **only after the freeze and only if the key is validated** (OD-4: otherwise shown as "Ask your server first") |

**Two display states that are not confidence levels (v1.1).** Neither has a green or check-mark style, and both pass the grayscale test by shape and text.

| State | When | Icon and style | Text (EN) | Screen-reader label | Effect |
|---|---|---|---|---|---|
| **Checking** (`badge.checking`) | Pre-freeze, in place of any `not_expected` (3.3) | Neutral outlined circle with three dots (no hourglass, no spinner), dotted border, regular text, same weight as *Not expected* | "Checking allergens…" | "{Allergen}: checking allergens. Not final yet." | Never in a group or a pick; control set disabled (3.3). Reduced motion: static, no animation |
| **Unvalidated key, shown as standard Ask** (`badge.unvalidated`, OD-4) | Post-freeze, profile key is unvalidated and stage-C level is `not_expected` | Same outlined circle with "?" and dotted border as *Ask*, plus the text tag "Not fully tested yet" on the second line | "Unknown: ask your server about {Allergen}" and below it "Not fully tested yet" | "{Allergen}: unknown. Menu Lens hasn't been fully tested on this allergen yet. Ask your server." | Treated as `ask` for grouping: "Ask your server first", never a pick. Tap detail: "Menu Lens hasn't been fully tested on {Allergen} yet, so it can't rule it out. Ask your server." Stated, Likely, Possible and Ask display normally |

The unvalidated badge is the standard *Ask* badge (C5 ruling string) with one extra tag line, so users learn one "ask" look. It is never drawn in the quiet *Not expected* style, so an unvalidated key can never read as reassurance. Strings are AR Sprint 2 sign-off item 3, exact.

Badge strings are Helen's exact strings (AR 2.2; `badge.ask` per the C5 ruling); the `{Allergen}` name comes from a fixed per-language display table, never from model text (AR 2.2). Tap detail strings (AR 2.2): stated "The menu lists {evidence}."; likely "Usually made with {evidence}."; possible "Some versions or shared equipment may include it: {evidence}. Ask your server."; ask "Menu Lens can't tell from this menu. Ask your server."; not expected "No {Allergen} expected in the standard recipe. Confirm with your server."

Notes
- **Banned in all user text** (AR 4.4): safe, allergen-free, allergy-friendly, "{allergen}-free" as a claim about a dish, free from, contains no, does not contain, guaranteed, verified, approved, cleared, and the rest of that list. Diet names may appear only as a setting with a fit value ("Gluten-free diet: unclear"). Never a check mark icon: it says "approved" without words.
- "Not expected" always carries "Confirm." It is the lowest-emphasis badge, not the absence of a badge.
- **Menu free-from claims** ("GF", "nut-free") are shown only as quoted evidence, "Menu says: 'gluten-free'. Confirm with your server." (AR ALG-16), never as a badge or a diet claim.
- **Partly legible dish** (AR 4.1): "Part of this dish was hard to read, so allergens are marked unknown." shown under the dish name, all keys at *Ask*.
- Text is never truncated to an abbreviation; badges wrap to two lines (see 8).
- Evidence line sits under the badge on S8 ("menu says 'satay'", "traditional garnish" [Sourced `docs/04`]). On the S7 list a badge can be tapped to open a bottom sheet with the evidence, but the **same text is in the accessible name** so screen-reader users never need the tap.
- Order inside the badge group: Stated, Likely, Possible, Ask, Not expected (most severe first), then alphabetical.
- Contrast: badge text at least 4.5:1 against its fill; icon and border at least 3:1 against adjacent colors (WCAG 1.4.3, 1.4.11). Verified with a contrast checker in dark and light mode: **[Verify]** by frontend-engineer (no hex values are fixed in this doc).
- Badge hit area: 44x44 px minimum when tappable.

### 4.2 Which badges are shown on a dish row (S7)

- **Profile allergens first, always one badge per profile allergen**, most severe first. Show up to 3 individually, then "+N more" which expands inline.
- **Pre-freeze (3.3):** every `not_expected` slot shows "Checking allergens…" and the collapse line below is **not** used; after the freeze the rules below apply. Unvalidated-key badges (OD-4) are *Ask*-family and are never collapsed into the "No expected" line.
- Profile allergens at *Not expected* collapse into one line when there are more than 2 of them: "No expected: milk, egg, soy, +4 (confirm with server)" so the row isn't buried but blank never reads as OK.
- Non-profile allergens (e.g. a profile of peanuts only; dish has milk Stated) appear only on S8 under "All allergens" in a neutral style. [Estimate: reduces noise; allergen-safety-advisor to confirm they don't want them on the list.]
- A dish in the excluded group shows its reason badge **first** in the row ("Likely contains peanuts"); I removed the extra "Not suggested" label because the group heading already says it.

### 4.3 Diet chips

Three states, same rule (icon + text + pattern), never "is vegan":
| State | Text (EN, pending allergen/nutrition review) |
|---|---|
| Conflicts | "Vegan: not suited (contains egg)" |
| Unclear | "Vegan: unclear, ask" (halal and kosher-style always unclear unless stated: `docs/05` [Sourced]) |
| Appears to fit | "Vegan: appears to fit" |

### 4.4 Three result groups (AR 4.1, C-9)

The menu is shown by its own sections, and above/below it the profile grouping appears as three groups with Helen's exact headings:
| Group | Heading (AR 4.1) | Subline | Default state |
|---|---|---|---|
| Best matches | "Best matches for your profile" | "None of your allergens are expected in these dishes' standard recipes. Confirm with your server." | Open, top 3 as the card |
| Demoted | "Ask your server first" | "These dishes may contain your allergens, or Menu Lens can't tell." | Open if 8 dishes or fewer, otherwise collapsed with count |
| Excluded | "Contains your allergens" | "Menu Lens found your allergens on the menu or in the usual recipe." | Collapsed with count; row shows the reason badge |

Collapsed groups are real disclosure buttons (`aria-expanded`) whose label includes the count. Every dish stays reachable and readable in the full menu list too (`personalized-ranking` [Sourced]); the groups are the answer to "what should I order", the sections are the menu.

---

## 5. Text wireframes (360 x 780 px reference, portrait)

### S1 Onboarding 1 (language, disclaimer, privacy)
```
+------------------------------------+
| Menu Lens                  1 of 3  |
|                                    |
| Language / Idioma / Idioma         |
| ( ) English  (o) Español  ( ) PT-BR|
|                                    |
| What it does                       |
|  Reads a menu photo, explains the  |
|  dishes, flags allergens and diets.|
| What it doesn't do                 |
|  It can't promise a dish is right  |
|  for your allergy. It checks only  |
|  the allergens in your profile.    |
|  Menu Lens estimates ingredients   |
|  from the menu and typical recipes.|
|  Always confirm allergens with     |
|  restaurant staff.                 |
| Privacy                            |
|  Your allergies and scans stay on  |
|  this phone. Photos are not stored.|
|                                    |
| [      I understand, continue     ]|
+------------------------------------+
```

### S2 Allergens
```
+------------------------------------+
| <Back                      2 of 3  |
| What are you allergic to?          |
| +-----------+ +-----------+        |
| | [ ] Milk  | | [ ] Egg   |  ...   |
| +-----------+ +-----------+        |
| (9 tiles, 44+ px tall, label+icon) |
| [v] More allergens (6)             |
|  +-----------+ +-----------+       |
|  | [ ] Mustard| | [ ] Lupin |  ... |
|  | Not fully | | Not fully |       |
|  | tested yet| | tested yet|       |
|  +-----------+ +-----------+       |
|  (tap a tile for its help text:    |
|  "Menu Lens checks for this        |
|  allergen, but it hasn't been fully|
|  tested yet. When it finds no sign |
|  of Mustard, it will still tell    |
|  you to ask your server.")         |
| [ ] I have no food allergies       |
| Selected: Peanuts, Sesame          |
| [            Continue             ]|  <- disabled until a choice
+------------------------------------+
```

### S4 Scan (home)
```
+------------------------------------+
| Menu Lens                          |
| Profile: Peanuts, Sesame . EN  [>] |
|                                    |
|   [ icon ]                         |
|   Photograph a menu                |
|   Tips: flat, sharp, well lit      |
|   (up to 3 pages)                  |
|                                    |
| [Choose from photos]               |
| [       Take photo (big)         ] |
|------------------------------------|
| [Scan]     [History]    [Profile]  |
+------------------------------------+
```

### S5 Capture review
```
+------------------------------------+
| <Back   Menu pages (2 of 3)        |
| [thumb 1] [thumb 2] [ + Add page ] |
|  Retake    Retake                  |
|  Remove    Remove    Move up/down  |
| Photos are sent to be read and are |
| not stored.                        |
| [          Read menu              ]|
+------------------------------------+
```

### S6 Results, pre-freeze (streaming; v1.1)
```
+------------------------------------+
| <Back   Thai menu (cuisine guess)  |
| Peanuts, Sesame . Vegan       [Edit]|
| (i) Menu Lens estimates ingredients|
|  from the menu and typical recipes.|
|  Always confirm allergens with     |
|  restaurant staff.                 |
| ---------------------------------- |
| (!) Menu Lens can be wrong. Show   |
|  your allergy card and confirm...  |
|  [ Show allergy card ] (disabled:  |
|   Available when allergen checks   |
|   finish.)                         |
| ---------------------------------- |
| Checking allergens... 12 of 30     |
| Best matches appear when allergen  |
| checks finish.                     |    <- no picks card, no group headings
| ---------------------------------- |
| FULL MENU . STARTERS               |
| Pad Thai                    $12    |
| Rice noodles stir-fried with ...   |
| [!] Likely contains peanuts        |    <- raising levels may show early
| (...) Peanuts: Checking allergens… |    <- never "No peanuts expected"
| (...) Sesame: Checking allergens…  |
| Green curry w/ tofu         $13    |
| (...) Peanuts: Checking allergens… |
| ...                                |
|------------------------------------|
| [Ask the menu] (disabled)          |
| [Show server card (2)] (disabled)  |
|  Available when allergen checks    |
|  finish.                           |
+------------------------------------+
```
Pad Thai shows its *Likely* peanut badge early because the whole-menu rules can only raise a level. Every `not_expected` slot, in any row, reads "Checking allergens…" until the freeze. The disabled controls keep their place so nothing jumps.

### S7 Results, post-freeze (complete)
```
+------------------------------------+
| <Back   Thai menu (cuisine guess)  |
| Peanuts, Sesame . Vegan       [Edit]|
| (i) Menu Lens estimates ingredients|
|  from the menu and typical recipes.|
|  Always confirm allergens with     |
|  restaurant staff.                 |
| ---------------------------------- |
| (!) Menu Lens can be wrong. Show   |   <- allergy banner (profile has allergens)
|  your allergy card and confirm...  |
|  [ Show allergy card ]             |
| ---------------------------------- |
| (?) Menu Lens couldn't check       |   <- failed-dish banner (E9): only if
|  allergens for 2 dishes. Ask your  |      n >= 1 dishes failed; not
|  server about them. Fried dishes   |      dismissible; n = 1 uses the
|  may share a fryer with them, so   |      singular strings; fryer line
|  ask about those too.              |      only if C-5F fired
| ---------------------------------- |
| Allergen checks finished. 30 dishes|   <- brief status line; post-freeze only
| BEST MATCHES FOR YOUR PROFILE      |   <- appears only after the freeze
| None of your allergens are expected|
| in these dishes' standard recipes. |
| Confirm with your server.          |
|  1 Green curry w/ tofu     $13     |
|    Why: coconut curry, vegan fit   |
|    (-) No peanuts expected. Confirm|
|    (-) No sesame expected. Confirm |
|  2 ...   3 ...          [See all >]|
| ---------------------------------- |
| ASK YOUR SERVER FIRST (4)  [v]     |
| CONTAINS YOUR ALLERGENS (7) [v]    |
| ---------------------------------- |
| FULL MENU . STARTERS               |
| Pad Thai                    $12    |
| Rice noodles stir-fried with ...   |
| [!] Likely contains peanuts        |
| [?] Unknown: ask your server about |
|     sesame                         |
| ...                                |
|------------------------------------|
| [Ask the menu]  [Show server card (2)]|
| [Scan]     [History]    [Profile]  |
+------------------------------------+
```
With an unvalidated key in the profile (OD-4), a row for that key reads, for example, "(?) Unknown: ask your server about mustard / Not fully tested yet", and the dish sits in "Ask your server first". The tab bar is replaced by the two-action bar on S7/S8 (tabs return via Back), to protect thumb space: [Estimate] two persistent actions beat three tabs plus two actions on a 780 px screen.

### S8 Dish detail
```
+------------------------------------+
| <Back                              |
| Pad Thai                    $12    |
| Rice noodles stir-fried with egg,  |
| tamarind and bean sprouts; usually |
| topped with crushed peanuts. (Thai)|
| (i) Menu Lens estimates ...        |
| YOUR ALLERGENS                     |
| [!] Likely contains peanuts        |
|     Evidence: traditional garnish  |
| [?] Unknown: ask your server about |
|     sesame                         |
|     Evidence: menu doesn't say     |
| ALL ALLERGENS (from the standard   |
| recipe) egg - Likely; fish - Likely|
| (fish sauce); wheat - ...          |
| DIETS  Vegan: not suited (egg)     |
| INGREDIENTS  Stated: noodles       |
|   Typical: egg, fish sauce, ...    |
| CALORIES  about 600 to 900 kcal    |
|   (estimate, typical portion)      |
| (i) disclaimer repeated            |
| [Ask about this dish] [Server card]|
+------------------------------------+
```

### S12 History
```
+------------------------------------+
| History              [Delete all]  |
| Today 19:42 . Thai . 30 dishes     |
|  Pad Thai, Green curry, Tom Yum... |
|                         [Delete]   |
| ...                                |
| Saved only on this phone.          |
|------------------------------------|
| [Scan]     [History]    [Profile]  |
+------------------------------------+
```

(S9, S10, S11 are specified in 3.5 to 3.7. S13 is the S2/S3 controls in edit mode plus "Server card", "Delete all my data", "About and disclaimer".)

---

## 6. Error, empty, offline, low-confidence and not-a-menu states

Each state has: headline, one-sentence reason, **one primary next action**, announced via `role="alert"` (blocking) or `role="status"` (non-blocking). Copy is keyed, never generated live (`dish-translation-localization` skill).

| ID | State | Trigger | Headline (EN, key) | Next action | Notes |
|---|---|---|---|---|---|
| E1 | Needs retake | Stage A `needs_retake` [Sourced `docs/04`] | "We couldn't read this page clearly" (`err.retake.title`) | "Retake photo" (primary), "Use it anyway" is **not offered** | Names the problem if known (blur, dark, cropped, glare); shows the matching tip and the page thumbnail |
| E2 | Not a menu | Stage A classifies as non-menu | "This doesn't look like a menu" (`err.notmenu.title`) | "Try another photo" | Do not guess dishes. Also shown for injection-heavy images with no dishes. Never echoes image text as instructions. |
| E3 | Offline | `navigator.onLine` false or fetch fails | "You're offline" (`err.offline.title`) | "Open History" or "Try again" | Capture is allowed (photo kept in memory until back online, up to 3 pages) or disabled? **Open question** (see 9). Saved scans, Profile, and template-language server cards still work. |
| E4 | Timeout / slow | **N5 / C15: until C15 sets thresholds from measured p75/p90, the only trigger is no stream data for 20 s; the "total over 30 s" trigger is disabled.** Original text: No stream data for 20 s, or total over 30 s **[Estimate: both thresholds are my judgment, not sourced; the red team (review 4.7, C15) notes full-menu time is about 65 to 125 s, so a fixed 30 s total would fire on almost every scan. Frontend and ai-pipeline-architect to set the real value from measured latency; until then use "no stream data for 20 s" as the only trigger]** (`docs/01` states a first-results latency target of about 15 s p50, 30 s p90 [Sourced `docs/01`, itself an Estimate]; it is not an E4 threshold) | "This is taking longer than usual" (`err.slow.title`) | "Keep waiting" and "Cancel" (never auto-abort silently) | After hard timeout: "Try again". Partial results follow 3.3 "Stream breaks". |
| E5 | Bad file | Not an image, over 5 MB, or more than 3 pages [Sourced `docs/07`] | "That file can't be used" (`err.file.title`) | "Choose another photo" | Gives the reason in text ("Photos must be under 5 MB"). |
| E6 | Rate limit / server error | 429 / 5xx / invalid model output after retry [Sourced `docs/07`] | "Something went wrong on our side" (`err.server.title`) | "Try again" | Never shows a partial guess. Request ID is shown small for support. |
| E7 | Low confidence | Per-dish legibility low, handwritten/chalkboard menu [Sourced `docs/02` scenario 6] | Row label (AR 4.1 exact): "Part of this dish was hard to read, so allergens are marked unknown." (`dish.partlyLegible`) | Tap dish to open S8 | All keys forced to **Ask** (AR C-2, ALG-15); dish goes to "Ask your server first". Page banner for handwritten menus: "Handwritten menu: results may be less accurate" (UX draft) |
| E8 | Model refusal / injection suspected | `stop_reason` refusal, or output fails schema [Sourced `docs/04`, `docs/08`] | Same as E6 | "Try again" | No special message that reveals defences. |
| E9 | Some dishes failed (partial check) | Post-freeze, n >= 1 dishes ended in C-3 (stream break, stalled stream, or unreadable dish) and failed dishes are 25% of dishes or fewer (exactly 25% shows the banner; more than 25% is E6) | Banner, `role="status"`, 1 dish: "Menu Lens couldn't check allergens for 1 dish. Ask your server about it." (`banner.failed.one`). 2 or more: "Menu Lens couldn't check allergens for {n} dishes. Ask your server about them." (`banner.failed.many`). AR sign-off item 2 exact | "Try again" (rescan); failed dishes stay in "Ask your server first" | When C-5F fired, append `banner.failed.fryer.one` ("Fried dishes may share a fryer with it, so ask about those too.") or `banner.failed.fryer.many` ("Fried dishes may share a fryer with them, so ask about those too."). Not dismissible for this menu. S7 order: disclaimer, allergy banner, failed-dish banner, Best matches. Per-dish rows keep `check.failed`. Choose the string by n in code (no plural library on the "1 dish" case); es/pt from translation-localization-specialist. Icon "?" outlined, never green |
| Empty-1 | No scans yet | History empty | See 3.8 | "Scan a menu" | |
| Empty-2 | No picks | 0 or <3 dishes survive | See 3.5 | "Show server card" | |
| Empty-3 | No profile | Allergies unanswered or "none" and no diets | Info line on S7 (3.1) | "Add your allergies" | |
| Empty-4 | Dish list empty | Extraction found zero dishes but valid menu | "We found a menu but no dishes" | "Retake photo" | |

Offline notes: PWA caches the app shell only; **no API responses containing profiles are cached** [Sourced `react-pwa-camera`]. Saved scans are read from the device storage, not the cache. Offline banner is `role="status"`, persistent at the top.

---

## 7. Component list and copy-deck keys

### 7.1 Components (frontend-engineer builds; each must pass section 9)

`AppShell`, `TabBar`, `ActionBar` (Ask the menu, Show server card), `DisclaimerBlock` (single source for the required text; a test asserts it is rendered on S6/S7/S8/S9/S10/S12), `LanguagePicker`, `AllergenTile`, `AllergenToggleGrid`, `DietChip`, `BudgetField`, `ProfileSummaryChip`, `TipsSheet`, `ThumbnailStrip` (move buttons, no drag-only), `StageProgress` (+ throttled `LiveRegion`), `MenuSection`, `DishRow`, `AllergenBadge` (5 levels + `checking` transient), `BadgeGroup` (collapse rule 4.2), `DietStatus`, `EvidenceLine`, `TopPicksCard`, `PickCard`, `ExcludedGroup` (disclosure), `DishDetail`, `ChatThread`, `ChatInput`, `DishChip` (citation), `ServerCard` (+ `CardLanguageToggle`, `TextSizeStepper`, `ContrastToggle`), `HistoryRow`, `ConfirmDialog` (delete), `ErrorState` (variants E1 to E8), `OfflineBanner`, `EmptyState`.

### 7.2 Copy-deck keys (English shown; all UI text in `app/src/i18n/{en,es,pt-BR}.json`, none hard-coded [Sourced `dish-translation-localization`])

| Key | English (draft) | Status |
|---|---|---|
| `disclaimer.results` | Menu Lens estimates ingredients from the menu and typical recipes. Always confirm allergens with restaurant staff. | Verbatim [Sourced `docs/05`, `docs/08`]; translations pending |
| `onboard.privacy` | Your allergies and scans stay on this phone. Photos are sent to be read and are not stored. | Pending privacy review |
| `onboard.doesnt` | It can't promise a dish is right for your allergy. It checks only the allergens in your profile. | UX draft, pending allergen review (avoids the banned word "safe") |
| `profile.unchecked` | Menu Lens checks only the allergens in your profile list. It does not check other allergies or intolerances. | AR 4.1 exact |
| `profile.noAllergies` | I have no food allergies | UX draft |
| `profile.noneSet` | No profile set, so nothing was filtered. | UX draft, pending allergen review |
| `banner.allergy` | Menu Lens can be wrong. Show your allergy card and confirm every dish with your server. | AR 4.1 exact |
| `badge.stated` | Contains {allergen} (on menu) | AR 2.2 exact |
| `badge.likely` | Likely contains {allergen} | AR 2.2 exact |
| `badge.possible` | May contain {allergen} | AR 2.2 exact |
| `badge.ask` | Unknown: ask your server about {allergen} | C5 ruling exact (2026-12-11-c5-badge-wording-ruling.md) |
| `badge.notExpected` | No {allergen} expected. Confirm. | AR 2.2 exact |
| `badge.detail.*` | Five tap-detail strings in section 4.1 | AR 2.2 exact |
| `badge.checking` | Checking allergens… | The single pre-freeze string for any `not_expected` (PD v1.1 S.9 #7); no variants; not a level |
| `badge.unvalidated` | Unknown: ask your server about {Allergen} (second line: Not fully tested yet) | OD-4; C5 ruling exact (standard `badge.ask` plus tag) |
| `badge.unvalidated.a11y` | {Allergen}: unknown. Menu Lens hasn't been fully tested on this allergen yet. Ask your server. | C5 ruling exact |
| `badge.unvalidated.detail` | Menu Lens hasn't been fully tested on {Allergen} yet, so it can't rule it out. Ask your server. | AR sign-off item 3 exact |
| `allergen.unvalidated.tag` | Not fully tested yet | AR sign-off item 3 exact |
| `profile.chip.unvalidated` | {Allergen} (not fully tested yet) | AR sign-off item 3 exact |
| `allergen.unvalidated.help` | Menu Lens checks for this allergen, but it hasn't been fully tested yet. When it finds no sign of {Allergen}, it will still tell you to ask your server. | AR sign-off item 3 exact |
| `dish.checkingIngredients` | Checking ingredients… | K7 / C13. The one per-row placeholder in S6 after extraction; no variants; not an allergen level, so never shown as a badge. Same string for every dish row. |
| `stage.checkingIngredients` | Checking ingredients… {done} of {total} dishes | K7 / C13. Stage text and live-region message (3.3); counts filled in code. |
| `freeze.wait.picks` | Best matches appear when allergen checks finish. | UX draft |
| `freeze.wait.chat` / `freeze.wait.card` | Available when allergen checks finish. | UX draft |
| `freeze.done` | Allergen checks finished. {n} dishes checked. | UX draft (live region) |
| `check.failed` | Menu Lens couldn't check allergens for these dishes. Ask your server. | AR ALG-18 exact (per-dish row text) |
| `banner.failed.one` | Menu Lens couldn't check allergens for 1 dish. Ask your server about it. | AR sign-off item 2 exact; used when n = 1 |
| `banner.failed.many` | Menu Lens couldn't check allergens for {n} dishes. Ask your server about them. | AR sign-off item 2 exact; used when n >= 2 |
| `banner.failed.fryer.one` | Fried dishes may share a fryer with it, so ask about those too. | AR sign-off item 2 exact; appended only when C-5F fired and n = 1 |
| `banner.failed.fryer.many` | Fried dishes may share a fryer with them, so ask about those too. | AR sign-off item 2 exact; appended only when C-5F fired and n >= 2 |
| `dish.partlyLegible` | Part of this dish was hard to read, so allergens are marked unknown. | AR 4.1 exact |
| `badge.a11y.*` | Screen-reader names in the section 4.1 table, built from the same fixed strings | UX draft, pending allergen review |
| `diet.conflict` / `diet.unclear` / `diet.fits` | {diet}: not suited ({reason}) / unclear, ask / appears to fit | UX draft, pending allergen and nutrition review |
| `picks.title` | Best matches for your profile | AR 4.1 exact |
| `picks.sub` | None of your allergens are expected in these dishes' standard recipes. Confirm with your server. | AR 4.1 exact |
| `picks.few` | Only {n} best match(es) on this menu. | UX draft |
| `picks.none` | Menu Lens couldn't find a dish where none of your allergens are expected. Show your allergy card and ask what the kitchen can make for you. | AR 4.1 exact |
| `group.ask.title` / `.sub` | Ask your server first / These dishes may contain your allergens, or Menu Lens can't tell. | AR 4.1 exact |
| `group.excluded.title` / `.sub` | Contains your allergens / Menu Lens found your allergens on the menu or in the usual recipe. | AR 4.1 exact |
| `chat.footer` | Based on the menu and typical recipes. Please confirm with your server. | AR 4.2 exact |
| `chat.cantConfirm`, `chat.cantTell`, `chat.staffSaid` | AR 4.2 strings (see 3.6) | AR 4.2 exact |
| `card.*` | English master template in AR 4.3; es and pt reviewed templates | AR 4.3; translation review pending |
| `card.machine` | This card was machine-translated and not reviewed. Point to the English text too if you can. | AR 4.3 exact |
| `err.retake.title`, `err.notmenu.title`, `err.offline.title`, `err.slow.title`, `err.file.title`, `err.server.title`, `lowconf.dish` | See section 6 | UX; localisation by translation-localization-specialist |
| `history.empty`, `history.local`, `history.deleteAll.confirm` | See 3.8 | UX |

---

## 8. English, Spanish and Portuguese (pt-BR) layout considerations

| Concern | Rule | Basis |
|---|---|---|
| Text expansion | Design every container for **at least +30%** text; buttons wrap to two lines instead of truncating; no fixed-width badges | [Sourced `dish-translation-localization`] |
| Badge length | Badge text is the longest string in the UI ("Probablemente contiene cacahuate" vs "Likely contains peanuts": about 1.5x characters [Estimate: 32 vs 22 chars]). Badges are `inline-flex` with wrapping, min-height not fixed height. | [Estimate] |
| Allergen names | Regional variants: peanuts = cacahuate / maní / cacahuete (ES), amendoim (PT-BR); sesame = ajonjolí / sésamo (ES), gergelim (PT-BR); shrimp = camarón / gamba. Show both where unsure, in the card especially. Allergen names are glossary-controlled strings. | [Sourced `dish-translation-localization` for ES examples]; PT terms [Verify] Mateo |
| Language switching | Changing UI language re-renders fixed strings at once; dish explanations are produced by stage B in the chosen language, so a switch after scanning needs a re-enrich (cost). Option: keep original-language dish names always visible. **Open question** for ai-pipeline-architect. | [Sourced `docs/04`] |
| `lang` attribute | `<html lang>` follows the UI language; the server card, dish names in the menu's language and any foreign phrases carry their own `lang` | WCAG 3.1.1, 3.1.2 |
| Menu language vs UI language | Dish name shown **as printed** first, then the explanation in the user's language [Sourced skill]. Names are never translated word-for-word. | |
| Numbers and currency | Price shown as printed with currency symbol; budget field uses locale decimal separator (ES and PT-BR use a comma). Calorie ranges "450 a 700 kcal" / "450 a 700 kcal". | [Estimate] |
| Sorting | Section and dish order follows the menu, not alphabetical, so no locale collation issues. Allergen lists sorted by severity, then by localised name. | |
| Hyphenation | Enable `hyphens: manual`; avoid justified text (rivers hurt low-vision readers). | [Estimate] |
| Right-to-left | The server card may be needed in Arabic, Hebrew etc. when the menu is in an RTL language: card container needs `dir` per card language. Not in UI MVP, but the card must not assume LTR. | [Estimate] |
| Form of address | ES: "usted" for the server card (polite, `docs/04`), "tú" or neutral imperative for UI; PT-BR: "você". | [Verify] Mateo |
| Fonts | System font stack with full Latin-1 and accent support, plus fallback for CJK/Thai/Arabic server card text so a card in Thai doesn't show boxes. [Verify with frontend-engineer on Thai/Japanese/Arabic glyph coverage] | |

---

## 9. WCAG 2.2 AA checklist (target [Sourced `docs/02`]: https://www.w3.org/TR/WCAG22/)

Status column is the **design intent**; each needs an implementation and test by frontend-engineer and qa-test-engineer.

| # | WCAG 2.2 criterion | Applies to | Specific requirement for Menu Lens | Test |
|---|---|---|---|---|
| 1 | 1.1.1 Non-text Content (A) | Badge icons, thumbnails, tile icons | Icons `aria-hidden` with the text carrying the meaning; thumbnails alt "Menu page 2 of 3" | Screen-reader pass |
| 2 | 1.3.1 Info and Relationships (A) | Lists, sections, badge groups | Sections are headings; dishes are list items; badge group is a list; disclosure uses button + `aria-expanded` | axe + manual |
| 3 | 1.3.2 Meaningful Sequence (A) | S7 | DOM order = visual order; disclaimer precedes Top picks in DOM | Manual |
| 4 | 1.3.4 Orientation (AA) | All | Works in portrait and landscape; server card lays out in landscape too | Manual |
| 5 | 1.3.5 Identify Input Purpose (AA) | Budget, none else | No personal-identity fields; budget uses `inputmode`; no autocomplete needed | Manual |
| 6 | 1.4.1 Use of Color (A) | **Badges, diet chips, selected tiles** | Meaning carried by icon shape + text + border pattern; passes grayscale test | Grayscale screenshot test on all 5 levels |
| 7 | 1.4.3 Contrast Minimum (AA) | All text | 4.5:1 normal text, 3:1 large text, in light and dark mode, incl. badge text on its fill | Contrast tool [Verify] |
| 8 | 1.4.4 Resize Text (AA) | All | Usable at 200% browser/OS text size; no loss of content | 200% manual |
| 9 | 1.4.5 Images of Text (AA) | Server card | Card is real text, never an image | Code review |
| 10 | 1.4.10 Reflow (AA) | All | No two-direction scrolling at 320 CSS px width (equivalent to 400% zoom on 1280 px) | 320 px viewport |
| 11 | 1.4.11 Non-text Contrast (AA) | Badge icon/border, tile borders, focus ring, toggles | 3:1 against adjacent colors | Contrast tool |
| 12 | 1.4.12 Text Spacing (AA) | All | No clipping when line height 1.5, paragraph 2x, letter 0.12em, word 0.16em applied | Bookmarklet |
| 13 | 1.4.13 Content on Hover or Focus (AA) | Evidence sheet | Evidence is not hover-only; any popover is dismissible, hoverable, persistent | Manual |
| 14 | 2.1.1 Keyboard (A) and 2.1.2 No Keyboard Trap (A) | All, server card modal | Everything operable by keyboard / switch; modal has Esc and Close; focus returns to opener | Keyboard pass |
| 15 | 2.4.3 Focus Order (A) | All | Logical; focus does **not** jump on streaming updates | Manual |
| 16 | 2.4.6 Headings and Labels (AA) | All | Every screen has one `h1`; labels describe purpose | axe |
| 17 | 2.4.7 Focus Visible (AA) | All | Visible focus ring, 3:1 | Manual |
| 18 | 2.4.11 Focus Not Obscured (Minimum) (AA, new in 2.2) | Bottom ActionBar, TabBar, chat input, sticky banners | Focused item is never fully hidden by sticky bars or the on-screen keyboard; `scroll-padding-bottom` equals bar height | Manual with keyboard + zoom |
| 19 | 2.5.1 Pointer Gestures (A) | Thumbnail reorder, any swipe | No multi-point or path gestures required | Code review |
| 20 | 2.5.3 Label in Name (A) | Buttons | Visible label text is contained in the accessible name (e.g. "Show server card (2 allergens)") | Voice Control test |
| 21 | 2.5.7 Dragging Movements (AA, new in 2.2) | Page reorder | Move up / Move down buttons as the primary method; no drag-only | Manual |
| 22 | 2.5.8 Target Size (Minimum) (AA, new in 2.2): 24x24 px minimum | All controls | Menu Lens uses **44x44 px** minimum [Sourced `docs/02`], stricter than AA | Layout inspection |
| 23 | 3.1.1 Language of Page (A), 3.1.2 Language of Parts (AA) | App, server card, dish names | `lang` on root and on foreign text | axe + manual |
| 24 | 3.2.2 On Input (A) | Language picker, allergen tiles | Changing a control doesn't navigate or submit unexpectedly | Manual |
| 25 | 3.2.3 Consistent Navigation (AA), 3.2.4 Consistent Identification (AA) | Tab bar, action bar | Same order and labels on every screen | Manual |
| 26 | 3.2.6 Consistent Help (A, new in 2.2) | If a Help or About link exists | Same relative place on every screen (Profile tab > About) | Manual |
| 27 | 3.3.1 Error Identification (A), 3.3.3 Error Suggestion (AA) | Budget field, file errors, E1 to E8 | Errors in text, linked to the field, with the fix | Manual |
| 28 | 3.3.2 Labels or Instructions (A) | Profile, budget | Visible labels, not placeholder-only | axe |
| 29 | 3.3.4 Error Prevention (Legal, Financial, Data) (AA) | Delete history, delete all data, edit allergy list | Confirm dialog on destructive actions; allergy list edits reversible with "Undo" snackbar (timeout at least 8 s [Estimate] and `role="status"`) | Manual |
| 30 | 3.3.7 Redundant Entry (A, new in 2.2) | Re-scan, retake, server card | Profile never asked for again; "Retake" keeps other pages | Manual |
| 31 | 3.3.8 Accessible Authentication (Minimum) (AA, new in 2.2) | None | No login or accounts in MVP [Sourced `docs/01` non-goals], so N/A; keep it N/A | N/A |
| 32 | 4.1.2 Name, Role, Value (A) | Custom tiles, toggles, disclosure, tabs | Native elements first; ARIA only where needed; toggles expose pressed/checked state | axe + SR |
| 33 | 4.1.3 Status Messages (AA) | Streaming progress, errors, offline, "profile saved" | `role="status"` / `aria-live="polite"` for progress; `role="alert"` only for blocking errors; throttled (3.3) | NVDA, VoiceOver, TalkBack |
| 34 | 2.2.1 Timing Adjustable (A) | Timeouts | No auto-expiry of anything the user is reading; slow-request prompt lets the user keep waiting | Manual |
| 35 | 2.3.1 Three Flashes (A) | Progress, animations | No flashing | Code review |

**Additional, not strictly AA, but required by this project [Sourced `docs/02`, `ux-accessibility` skill]**
- **Dark mode** that follows `prefers-color-scheme`, with a manual override; all badge contrast rules apply in both.
- **Reduced motion** (`prefers-reduced-motion`): no shimmer, parallax or slide transitions. WCAG 2.3.3 Animation from Interactions is AAA, so this is a project rule.
- **Text zoom** 200% passes; also test the OS "large text" setting on iOS and Android.
- **Read-aloud** for the low-vision persona: all content is real text so the OS screen reader works; a built-in "Read this dish aloud" button is a **Could**.
- **Screen-reader smoke test** on VoiceOver (iOS Safari) and TalkBack (Android Chrome) per sprint-3 gate [Sourced `docs/02`].

---

## 10. Usability test plan (with product-manager; sprint 3 gate)

`docs/01` target is "5 of 5 users find a suitable dish unaided"; `docs/09` sprint-3 gate says "3 usability tests". Conflict noted: I plan **5 sessions**, run as 3 minimum for the gate, 5 for the metric [Estimate: 5 users reveal most major usability problems in a small iteration, per common practice; Verify].

| Task | Pass criterion |
|---|---|
| T1 Set up a peanut + sesame profile | Done in under 90 s, no help |
| T2 Scan a 2-page menu (including one forced retake) | Takes a second photo after the retake prompt without help |
| T3 Find a dish you could eat and say why you trust or doubt it | Participant cites the badge level or says they would ask the server; **no participant says the app told them a dish is "safe"** |
| T4 Show the server card | Finds and opens it in under 10 s from results |
| T5 Same on a dark screen, one-handed, 200% text | Completes T3 and T4 |
| T6 Same with VoiceOver or TalkBack | Completes T3 and T4 |

Recruit mix: one allergy-profile user, one ES or PT-BR user on a localised UI, one low-vision or screen-reader user, one simulating a dim room. Notes go in `knowledge/ux-designer/` as `YYYY-MM-DD-usability-notes.md`.

---

## 11. UX inputs for the product-manager's PRD

1. Treat **five** confidence levels as the product contract, and add "Checking..." (transient) as a UI state. Acceptance test: a profile allergen always yields a visible badge on every dish row (no blank).
2. **Best matches, chat and the server card are enabled only after the freeze** (levels locked after whole-menu rules; on stream failure, after the freeze runs on the failure result). Before it, `not_expected` shows "Checking allergens…" (AC-4.8, S.9 #7). Unvalidated keys (OD-4) never yield a pick. Adds a few seconds to the picks but removes a safety hole. Adopt the AR acceptance criteria ALG-1 to ALG-22 by reference rather than restating them; UX adds the screen-level tests in this doc.
3. **Disclaimer acceptance criterion:** the exact string is rendered in the first viewport on S6, S7, S8, S9, S10 and saved scans (automatable in Playwright).
4. **Profile minimum:** allergen step cannot be skipped; "no allergies" is an explicit answer; no-profile results carry a banner.
5. **Server card reachable in at most 2 taps** from S7 and S8, and from Profile with no scan.
6. **Onboarding at most 3 screens**, profile setup under 90 seconds.
7. **Accessibility is a Must:** WCAG 2.2 AA checklist (section 9) as acceptance criteria, 44x44 px targets, dark mode, 200% zoom, VoiceOver and TalkBack smoke tests.
8. **No dragging-only interactions**, no color-only meaning, no tap-only evidence.
9. **Retake is never optional to skip**: low-quality images give no "use anyway".
10. **Usability metric:** reconcile `docs/01` (5 of 5) with `docs/09` (3 tests).
11. Decisions needed: severity field on the profile (allergy vs intolerance), offline capture behaviour, chat history persistence, UI language switch after scan (re-enrich cost), whether non-profile allergens appear on the list.
12. Could-haves from this doc: live viewfinder with framing guide, on-device blur/dark check, "Read aloud", dish named on the server card, restaurant label in history.

---

## 12. Open questions

| # | Question | Owner |
|---|---|---|
| 1 | Diet chip wording (`diet.*`), `badge.a11y.*`, `onboard.doesnt`, `profile.noneSet`, `picks.few`, handwritten-menu banner (all UX drafts; badge, group, chat, card, banner strings are already final in the allergen review) | allergen-safety-advisor, nutrition-dietitian |
| 2 | Do reviewed server-card templates cover EN, ES, PT-BR plus the top 10 menu languages, and can they be built offline? | translation-localization-specialist, frontend-engineer |
| 3 | Offline capture: queue photos or block? | product-manager, frontend-engineer |
| 4 | Is `needs_retake` returned with a reason code (blur, dark, crop, glare)? | ai-pipeline-architect |
| 5 | Does stage A tag "not a menu" separately from `needs_retake`? | ai-pipeline-architect |
| 6 | Reason-line contradiction check (stage C) wiring | ai-pipeline-architect, frontend-engineer |
| 7 | Wake Lock, `navigator.language` and camera-capture support on the demo devices | frontend-engineer [Verify] |
| 8 | Is allergy-profile data entered in S2/S3 "health data" needing a consent line beyond the privacy block? | privacy-legal-advisor |
| 9 | Contrast values for the five badge styles in light and dark | frontend-engineer [Verify] |

## 13. Handoffs

- **allergen-safety-advisor:** review the UX-draft strings listed in open question 1; confirm that non-profile allergens appear only on S8; confirm the bilingual-always card layout (no toggle) and the group open/collapsed defaults in 4.4; confirm "Ask your server first" may default to collapsed above 8 dishes.
- **translation-localization-specialist:** ES and PT-BR for every key in 7.2; glossary for allergen names; card templates; usted vs tú.
- **frontend-engineer:** build per section 7 and 9; contrast, focus-not-obscured and live-region throttling.
- **ai-pipeline-architect:** reason codes for retake, not-a-menu, evidence strings always populated, stream-break behaviour.
- **qa-test-engineer:** turn section 9 and the disclaimer criterion into Playwright and axe tests.
- **ai-safety-red-team:** attack the "blank means OK" risk, the partial-stream state, chat "is it safe?" and the card wording. v1.1: check that no pre-freeze state shows `not_expected` and that an unvalidated key can never reach Best matches.
- **allergen-safety-advisor (v1.1):** review `badge.unvalidated*`, `allergen.unvalidated.*` and `freeze.*` strings; confirm the Spanish card text in 3.7 is a placeholder and give the real AR 4.3 es/pt wording.
- **ai-evaluation-engineer (v1.1):** own `VALIDATED_ALLERGEN_KEYS` and the rule for when a key becomes validated.
- **frontend-engineer and qa-test-engineer (v1.1):** tests for the freeze: zero "No ... expected" strings before the freeze; picks, chat and card disabled until the freeze; stream break still ends in a freeze; unvalidated key never a pick.

## 14. Proposed changes to `docs/01-09` (not edited; owner approval needed)

| File and section | Current | Proposed | Why |
|---|---|---|---|
| `docs/01` "The product" item 2 | Lists four confidence levels (Stated, Likely, Possible, Ask) | Add *Not expected* (with "confirm") as the fifth | Matches `docs/04` and `allergen-taxonomy` skill |
| `docs/01` "Value proposition" | "Know what's safe, what it is, and what to order" | Replace "what's safe" with "what's in it, what to ask, and what to order" | Contradicts the never-say-safe rule in `docs/01` non-goals, `docs/05` and `docs/08` |
| `docs/04` line after the confidence table | "The UI shows it [evidence] on tap" | "The detail screen shows evidence always; the list may show it on tap" | Accessibility: no tap-only critical info |
| `docs/04` stage C / `docs/01` M7 | Picks are ranked once menu is enriched (implicit) | State explicitly: picks, chat and server card only after the freeze; `not_expected` shown as "Checking allergens…" before it | Safety against late flags during streaming (C2) |
| `docs/work/decisions/LOG.md` OD-4 | "Proposed, awaiting owner" | Record the owner's decision: unvalidated keys selectable but flagged, `not_expected` shown as "Ask your server first" until validated (this file v1.1 implements it) | Status is stale |
| `personalized-ranking` skill step 2 and 5 (team-architect) | Possible/Ask dishes "stay rankable but demoted" | Possible/Ask dishes go to "Ask your server first" and are never picks (AR R3, ALG-4, ALG-5) | Conflict between skill and allergen review; I followed the allergen review |
| `ux-accessibility` skill, server card | "plus a 'show translation' toggle" | Bilingual always: menu language on top, user's language below (AR 4.3) | Conflict; followed the allergen review |
| `docs/01` metrics vs `docs/09` sprint 3 | 5 of 5 users vs 3 usability tests | Align the number | Inconsistency |
| `docs/02` accessibility needs | "works with VoiceOver and TalkBack; 200% zoom" | Add the WCAG 2.2 criteria in section 9, including 2.4.11, 2.5.7, 2.5.8, 3.3.7 | Specific, testable criteria |

---

## 15. Changelog

| Version | Date | Change |
|---|---|---|
| v1.1.2 | 2026-12-10 | Sprint 2 A10d (RT S2.1; K7, N5). K7: "Checking ingredients…" placeholder keyed as `dish.checkingIngredients` (row) and `stage.checkingIngredients` (stage text with counts); 3.3 and 7.2 updated. N5 recorded under C15: 3.3 intro no longer reads as a threshold; E4 "total over 30 s" trigger disabled; the 20 s stall is the only trigger until C15 sets values from measured p75/p90 (owners ux-designer, backend-engineer; S3 gate). |
| v1.1.2 | 2026-12-11 | Applied allergen-safety-advisor C5 badge ruling (`docs/work/reviews/2026-12-11-c5-badge-wording-ruling.md`): `badge.ask` and `badge.unvalidated` now "Unknown: ask your server about {allergen}"; `badge.unvalidated.a11y` adds "Ask your server"; wireframes S7/S8 wrap the longer badge onto two lines. Code: `app/shared/ui/results-copy.ts`. |
| v1.1.1 | 2026-12-10 | Applied allergen-safety-advisor "Sprint 2 start sign-off" (`allergen-rules-review.md`). (1) Failed-dish banner: new state E9 (section 6), wireframe in S7, 3.3 stream-break row, keys `banner.failed.one`, `banner.failed.many`, `banner.failed.fryer.one`, `banner.failed.fryer.many` (exact text; singular and plural separate; fryer sentence only when C-5F fired; S7 order disclaimer, allergy banner, failed-dish banner, Best matches). (2) "Not yet validated" replaced everywhere by canonical "Not fully tested yet" (picker tile and S2 wireframe, profile chip `{Allergen} (not fully tested yet)`, badge table, S7 note, keys). Unvalidated badge is now the standard `Unknown: ask about {Allergen}` with the tag on the second line (was "{Allergen}: ask your server first"); new keys `badge.unvalidated.detail`, `profile.chip.unvalidated`; help and a11y strings replaced with the exact AR text. "Checking allergens…" unchanged (approved). |
| v1.1 | 2026-12-10 | **C2 (freeze rule):** adopted `ai-pipeline-design.md` v1.1 S.9 #7. Any `not_expected` shows one keyed string "Checking allergens…" until whole-menu rules run and levels freeze; picks, chat and server card disabled until then (new table in 3.3). 3.3 rewritten; S6 pre-freeze wireframe added and S7 marked post-freeze; 4.1, 4.2, 3.5, 7.2, 11 and principle 5 aligned. **C13 (drift):** 3.7 server-card wireframe no longer has a translation toggle and no longer asks which dishes "don't contain" the allergens (Spanish text is a placeholder pending AR 4.3 es/pt wording). **C15:** E4 30 s threshold relabeled **[Estimate]** (was labeled Sourced) and flagged as too low. **OD-4:** unvalidated EU allergen keys are selectable but flagged "Not yet validated" in the profile (3.1, S2 wireframe); their `not_expected` displays as "ask your server first" and is never a pick (4.1, new badge state). Added 7.2 keys, 13 handoffs and 14 doc-update rows. |
| v1.0 | 2026-12-10 | First draft for Sprint 1 red-team review. |
