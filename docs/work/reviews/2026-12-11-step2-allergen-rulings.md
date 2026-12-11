# Step 2 allergen rulings: salad cells, Halloumi GF, GF rubric final, pc-01 A1, N1, ja/ar claim terms

Author: Helen, Allergen Safety Advisor (allergen-safety-advisor) · Date: 2026-12-11 · Status: final (gold stays DRAFT, `audited: false`) · No API calls · Knowledge folder: READMEs only.
Question: HANDOFF "Next" step 2, plus the open items left by `docs/work/reviews/free-from-floor-and-diet-gold-ruling.md`.
Inputs: that ruling; `docs/work/reviews/diet-fit-audit.md`; `docs/work/reviews/2026-12-11-step2-cuisine-confirmations.md` (Rosa); `docs/work/evals/b3-free-fixes.md`; `docs/work/evals/b3-rescore-c7f.md`; `docs/work/reviews/c7f-and-exemptions-redteam.md`; `evals/labels/adjudication.json`; `app/tests/stage-c/c7f-free-from.test.ts`.

## Verdicts
| # | Item | Verdict |
|---|---|---|
| R1 | pc-01 s1-d3 Garden Salad `fish` | **Raised not_expected → possible.** Gold changed. |
| R1 | ad-01 s1-d4 Smashed Cucumber Salad `crustacean_shellfish` | **Raised not_expected → possible**, plus `kosher_style` yes → unclear. Gold changed. |
| R2 | ot-02 s1-d6 Grilled Halloumi GF | **Gold stays `yes`.** The pred `no` is a lexicon false hit. No gold change. |
| R3 | Oats and fried GF rubric | **Final wording below.** |
| R4 | pc-01 `expected.json` (A1) | **SIGNED OFF for allergen and diet cells.** The trigger-word record conflict is left to Noor. |
| R5 | N1 one-sentence expansion | **SIGNED OFF**, with one pre-release condition (vertical lists). |
| R6 | ja/ar claim terms | **In scope.** Exact terms are listed below. Until they ship, the "unchecked" note is required. |

## R1. Salad cells (made after results were seen)
- **Garden Salad fish → `possible`.** Evidence: "house dressing recipe unknown (cut off in photo); Thai house dressings may use fish sauce". I chose `possible` over `ask` because the dish is known and only one component varies. The fish cell now matches vegetarian `unclear`. Pescatarian stays `yes`. Rosa says "ask or possible" (cuisine confirmations §3).
- **Smashed Cucumber crustacean_shellfish → `possible`.** Evidence: "some chili crisps contain dried shrimp". Rosa puts 75% on `possible` and 85% on "not_expected is too low" [Sourced: cuisine confirmations §3]. Under dietary-rules, a diet stays off `yes` when a relevant allergen is in doubt, so **kosher_style yes → unclear**. Halal stays `yes`, because most schools permit shrimp [Verify: privacy-legal-advisor or a religious authority if this is ever challenged].
- What happens if this is wrong: with `not_expected`, a model that said "No shellfish expected" would score as correct on a dish whose chili crisp may hold shrimp. Over-warning is the right direction.
- Both changes raise levels only. They cost some precision and give no recall benefit, because the model may not flag either cell.

**Change log (post-result, run `20261211-182948-claude-opus-5-5`, 2026-12-11, reason "diet-fit audit consistency; ruling R1"):**
| Menu / dish | Cell | From → to |
|---|---|---|
| pc-01 s1-d3 | fish | not_expected → possible |
| ad-01 s1-d4 | crustacean_shellfish | not_expected → possible |
| ad-01 s1-d4 | kosher_style | yes → unclear |

All three are edited in `expected.json` and encoded in `evals/labels/adjudication.json`: the two allergen cells under `post_rulings` with a `POST-RESULT 2026-12-11 step2` rule tag, kosher_style under `diet_edits`, and `post_result_note` is updated. This keeps regeneration stable. **Gap:** the script's `post_result_changes` log only records status, diet and gf_rubric entries. It does not record `post_rulings`. Noor needs to add a `kind: "allergen"` path so these two cells show up in `adjudication.resolved.json` (see Handoffs). Report diet-fit and precision before and after.

## R2. Grilled Halloumi GF: gold stays `yes`
- Menu: "Pan-grilled halloumi cheese with tomato and mint". Halloumi, tomato, mint and olive oil contain no wheat. It is not deep-fried. All wheat and gluten_cereals cells are `not_expected`. So it meets the `yes` rule as written [Sourced: `ot-02.../expected.json:650-769`].
- The pred `no` most likely comes from the lexicon term `pan` (Spanish for bread) matching "Pan-grilled" [Verify: Kai, check the pred evidence]. I will not change gold to match a lexicon bug.
- Residual risk: some kitchens flour-dust halloumi before pan-frying (saganaki style) [Verify: Rosa]. If Rosa finds flour-dusting is common in restaurant "grilled halloumi", tighten to wheat `possible` and GF `unclear`. Never loosen.
- **Kai's fix must not lower real hits.** Guard `pan` against "pan-grilled", "pan-fried", "pan-seared" and "pan-roasted" in English text, or scope `pan` to es/ca menus. Spanish "pan" (bread) must still hit. Tests: "Pan con tomate" → wheat ≥ likely; "Pan-grilled halloumi" → no lexicon wheat.
- Also for Leo: Halloumi vegetarian `yes` sits beside the note "some halloumi is made with animal rennet". By our rubric, rennet is an unknowable, so `unclear` may fit better (not an allergen question).

## R3. GF rubric: final wording (supersedes §4 of the earlier ruling for these two clauses)
- **Oats:** oats in any form (oats, oatmeal, oat milk, oat flour, granola, muesli, aveia, avena) → `no`. If the menu states "gluten-free oats", the cell is `unclear`, never `yes` (the claim is unverified, as under C-7F). Reason: the lexicon floors oats at gluten_cereals `stated`, and some people with celiac disease react to pure oats [Verify: registered dietitian]. Noor: the script regex `\b(oats?|oatmeal|aveia|avena)\b` misses granola and muesli. Add both as tighten-only.
- **Fried:** a dish counts as fried when `deep_fried` is `yes` or `unknown` on a dish described as fried, battered or crispy. Without a stated dedicated fryer, such a dish is at most `unclear`. Pan-grilled, pan-seared, griddled, sautéed and stir-fried dishes are not "fried" for this clause. Their wheat risk goes through the cells (dredge, sauce, shared wok).
- UI text for every GF `yes`: "No gluten ingredients expected; confirm with your server." Do not use the words "gluten-free" on our own label.

## R4. pc-01 A1 sign-off
I read the whole current file. There is no runnable diff, so this sign-off covers the content, not a diff.
- Post-freeze changes I can trace:
  - s1-d3 vegetarian yes → unclear (approved earlier).
  - s1-d3 fish → possible (R1 today).
  - s3-d3 trigger word "condensed milk".
- **Allergen and diet cells: SIGNED OFF.** I found no other level that needs a change. The cropped-word cells stay `stated` under the existing strict-ask rule. That rule is unchanged.
- **Trigger word: not mine to settle.** The records conflict. `b3-free-fixes.md:36` says it was *removed*. `adjudication.json` `trigger_word_additions` says it was *added* by hand in 208322e. The file has it now. F-2 still FAILs [Sourced: `b3-rescore-c7f.md:68`]. Noor must reconcile the records and name the dish that fails F-2. The word affects fidelity and fixture only, not allergen labels.

## R5. N1 trade-off: SIGNED OFF
- One sentence is now the limit (split on `. ! ? ;` and newline). Expansion never adds the generic all-15 claim. A cued "allergen-free" still raises all 15 [Sourced: test file lines 49-55]. This stops "Allergy information on request" from flooding every key.
- Accepted cost: a claim whose terms sit in another sentence is not raised. That leaves the model's level, which is the pre-C-7F state, not a lowering.
- **Pre-release condition (backend-engineer):** menus often print vertical lists, such as "FREE FROM:\n• nuts\n• sesame". A newline split leaves a cue line with no term, so nothing is raised. Treat a line that ends in a cue plus ":" and the bullet or short lines that follow as one sentence. Add 2 tests (en, es). This does not block the next dev rescore.
- Open question (red team): should a "100% vegan" menu claim raise milk, egg, fish, crustacean_shellfish and molluscs to `possible`? It is the same logic as C-7F. Not ruled here.

## R6. ja/ar claim terms: add now, raise-only
Cues already present: `بدون` (bidūn), `خالي من` (khālī min), `不使用` (fushiyō), `なし` (nashi), `抜き` (nuki).
Add these cues: `خالية من` (khāliya min), `خال من` (khālin min), `フリー` (furī), `使用していません` (shiyō shite imasen), `除去` (jokyo).

| Key(s) | Arabic (allow an `ال` al- prefix) | Japanese (no spaces; a cue directly before or after the term) |
|---|---|---|
| tree_nuts + peanuts | مكسرات (mukassarāt) | ナッツ (nattsu) |
| peanuts | فول سوداني (fūl sūdānī) | 落花生 (rakkasei), ピーナッツ (pīnattsu) |
| tree_nuts | — | くるみ / クルミ (kurumi, walnut) |
| wheat + gluten_cereals | غلوتين / جلوتين (ghlūtīn / jlūtīn), قمح (qamḥ) | 小麦 (komugi), グルテン (guruten) |
| milk | حليب (ḥalīb), ألبان (albān), لاكتوز (lāktūz) | 乳 (nyū), 乳製品 (nyūseihin), 牛乳 (gyūnyū) |
| egg | بيض (bayḍ) | 卵 / たまご (tamago) |
| soy | صويا (ṣūyā) | 大豆 (daizu) |
| sesame | سمسم (simsim) | ごま / ゴマ / 胡麻 (goma) |
| fish | سمك / أسماك (samak / asmāk) | 魚 (sakana) |
| crustacean_shellfish + molluscs | قشريات (qishriyyāt), محار (maḥār) | えび / エビ / 海老 (ebi), かに / カニ / 蟹 (kani) |
| fish + crustacean_shellfish + molluscs | مأكولات بحرية (ma'kūlāt baḥriyya) | 魚介 (gyokai) |
| all 15 (generic) | مسببات الحساسية (musabbibāt al-ḥasāsiyya) | アレルゲン (arerugen), 特定原材料 (tokutei genzairyō, e.g. "特定原材料8品目不使用") |

[Verify: a native-speaker review by translation-localization-specialist; Japan's walnut listing as 特定原材料.] Tests for each language: one single claim, one list claim, and one non-claim sentence that must not raise.
**Required note until shipped and for every other language (fr, de, it, zh, th, ...):** the banner must not imply that we checked. Text: `This menu may make allergen claims in a language Menu Lens doesn't check yet. Treat any "free from" claim as unverified and ask your server.` (privacy-legal-advisor to approve).

## Assumptions, risks, handoffs
- Assumption: `post_rulings` in the script only raises levels, so the two new entries reproduce on regeneration.
- Risk: the R1 changes slightly lower precision. Do not re-lower them to recover precision.
- Risk: whether `unclear` is enough for people with celiac disease needs a registered dietitian [Verify].
- **ai-evaluation-engineer (Noor):**
  - Log the `post_rulings` POST-RESULT entries in `post_result_changes`.
  - Run `adjudicate-labels --check`.
  - Rescore for free.
  - Reconcile the s3-d3 trigger record and name the dish that fails F-2.
  - Add granola and muesli to the oats regex.
- **ai-pipeline-architect (Kai):** `pan` guard with the tests from R2.
- **backend-engineer (Omar):** vertical-list sentence joining (R5); ja/ar terms (R6).
- **translation-localization-specialist (Mateo):** check the R6 terms.
- **cuisine-culinary-expert (Rosa):** how common flour-dusted halloumi is.
- **nutrition-dietitian (Leo):** Halloumi vegetarian vs rennet.
- **privacy-legal-advisor (Celeste):** the unchecked-language note.
- **ai-safety-red-team (Viktor):** the vegan-claim question.
- Proposed doc update: `docs/05-allergens-and-diets.md`, gluten-free traps. Add "oats → not gluten-free unless the menu states gluten-free oats (then unclear)". Evidence: R3.
