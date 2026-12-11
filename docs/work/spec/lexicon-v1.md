# Lexicon v1 rationale (C7)

| Field | Value |
|---|---|
| Author agent | allergen-safety-advisor (Helen) |
| Date | 2026-12-10 |
| Status | **Draft v1, signed off by Helen for dev runs.** Needs cuisine-culinary-expert (dish facts) and translation-localization-specialist (ES/PT/JA/AR) review before the B6 gating run. Allergist or RD review before public launch **[Verify]** |
| Code | `app/shared/lexicon/lexicon.v1.ts`, `LEXICON_VERSION = "lexicon.v1"` |
| Inputs | ARR §1.1, §1.2, §2.1, §4.4, §5.3 (`docs/work/spec/allergen-rules-review.md`); PD §4.B C-4, C-5, C-5F, C-6, C-7, §4.B.2 C6-01..C6-15 (`docs/work/spec/ai-pipeline-design.md`); GS §2, §6, §10 (`docs/work/evals/gold-set-plan.md`); sprint-2 plan row A3 |
| Knowledge folders | `knowledge/allergen-safety-advisor/` and `knowledge/shared/` hold only READMEs |

Planning guidance, not medical advice.

## 1. What is in the file
| Export | Feeds | Content |
|---|---|---|
| `INGREDIENT_TERMS` (all 15 keys) | C-4 | Ingredient words per key, EN/ES/PT plus JA and AR script and common transliterations (Thai, Hindi/Urdu, Arabic, Japanese loanwords in Latin script). Each term has a `floor` and optional `alsoFloors` (e.g. soy sauce → soy stated, wheat likely) |
| `HIGH_RISK_PATTERNS` | C-4, CE-2 tagging | ARR §1.2 has 18 rows: 16 are covered by 17 pattern objects (`origin: "ARR-1.2"`; som tam split from the Thai row), row 16 (fryer inheritance) by rule C-5 fed by `DEEP_FRIED_TERMS`, row 18 (vague names) by `VAGUE_NAME_TERMS`. Plus 10 `v1-extra` patterns |
| `DEEP_FRIED_TERMS`, `NOT_FRYER_PHRASES` | effective `deep_fried` for C-5/C-5F | `yes`/`unclear` per term; stir-fried, pan-fried, fried rice, fried egg do not count as fryer |
| `SECTION_TERMS` | C-6 bakery rule; section `deep_fried ≥ unclear` (C6-02) | `fried`, `snacks_often_fried`, `bakery_dessert` |
| `VAGUE_NAME_TERMS` | ARR §1.2 last row; C6-15 | All keys `ask` when the description is empty; a few add floors (catch of the day → fish likely) |
| `NOTICE_CUES` | C-7 | Cross-contact cues per language, with a flag for whether a notice that names no allergen raises all 15 keys |
| `FREE_FROM_CUES`, `FREE_FROM_MENTION_FLOOR` | C-4 | A term inside "nut-free", "sin gluten", "卵不使用" gets floor `possible`, not `stated` |
| `MODEL_TEXT_FLOOR_CAP` | C-4 | `likely` |

## 2. Matching conventions (the A4 code must follow these)
1. Normalize both the text and the term: lowercase, strip accents, punctuation and hyphens → space, collapse spaces. Arabic: strip tashkeel, unify alef forms, ta marbuta → ha, alef maqsura → ya. Japanese: NFKC.
2. `word` mode (default for en/es/pt/multi): whole-word match; the last token may take a plural `s`/`es`. `substring` mode for JA and AR.
3. Every term is tried on every field in every language (over-warning by design). `unless` phrases suppress a hit only when the hit lies inside that phrase.
4. **Menu text** (`name_original`, `description_original`) → the term's floor. **Model text** (`name_translated`, `likely_ingredients`) → `min(floor, likely)`. Patterns apply their floor in all four fields. **Decision (PD S.9 #5, open item):** I confirm the "model text only → `likely`" split. `stated` means "printed on the menu" and its badge says "(on menu)", so a model-written word must not claim that. `likely` and `stated` have the same ranking effect (excluded), so no safety is lost.
5. Free-from mention: a term with a free-from cue directly before or after → floor `possible` for that hit. A free-from claim never lowers any level (ARR §2.1). PT "no" is deliberately not a cue ("frango no leite" = "chicken in milk").
6. Notices (C-7): a notice with a cue raises every allergen named in it to `possible` on all dishes. A cue with `genericAppliesToAll: true` and no named allergen raises **all 15 keys** to `possible`. Free-from notices ("nut-free kitchen") carry no cue: quoted, never raise, never lower. "Please tell your server about allergies" carries no cue and raises nothing.
7. Higher level always wins; nothing here can lower a level; evidence for a term hit is the matched words quoted, for a pattern its `evidence` string (EN, ≤ 120 chars, checked against ARR §4.4).

## 3. Decisions beyond ARR (all stricter, none weaker)
- XO sauce: crustacean and molluscs `likely` (ARR row says `possible`; the standard recipe has dried shrimp and scallop).
- Paella row: molluscs `possible` applied to fried rice and XO too; egg and soy `possible` for fried rice.
- Caesar adds wheat `possible` (croutons); mole adds wheat and milk `possible`; bakery adds wheat `likely`.
- Generic "nuts" → tree_nuts `stated` **and** peanuts `possible` (diners use "nuts" for both).
- "shellfish" → crustacean `stated` and molluscs `likely`; "seafood"/"mariscos"/"frutos do mar" → crustacean, molluscs and fish `likely`.
- Soups and stocks → celery `possible` (EU key; affects only celery users).
- Generic cross-contact notices raise all 15 keys (see §5 risk 6).

## 4. [Verify] items
| # | Item | Who |
|---|---|---|
| V1 | Current FDA tree-nut list (chestnut included here as `stated`; coconut **excluded**, consistent with ARR §1.1 note and Q5 scope). The FDA guidance was revised; I could not re-fetch it in this session | Helen, next session with web access; allergist |
| V2 | Every ES/PT/JA/AR term and transliteration; especially AR لبن, سمن, زعتر, حمص and JA hiragana いか, かに, さば | translation-localization-specialist + native speakers |
| V3 | Dish facts for v1-extra patterns (massaman peanuts, fatteh, Bahian dishes, Indian cream/cashew curries, pad kra pao oyster sauce, "à passarinho") and `snacks_often_fried` sections | cuisine-culinary-expert |
| V4 | Thai and Chinese **script** are not covered. Thai/Chinese menus rely on `name_translated` and `likely_ingredients` (model text, floor capped at `likely`) and patterns in Latin transliteration. Add script terms if the gold set uses Thai/Chinese script (GS §2 row 5 tag) | translation-localization-specialist, ai-evaluation-engineer |
| V5 | Hindi/Urdu words (paneer, ghee, kaju, til, rai, sarson) are in Latin script only | translation-localization-specialist |
| V6 | High-risk patterns and cross-contact defaults: allergist or RD review (ARR §7) | project owner |

## 5. Known false-positive risks (accepted; all over-warn, none under-warn)
1. Cross-language collisions: ES "pan" vs EN "pan-fried" (guarded), ES "soy" = "I am", ES "polvo" = powder vs PT octopus (guarded for "en polvo"), ES "pastel" (cake) marked fried via PT pastel, "choco" (PT cuttlefish vs chocolate slang, partly guarded), ES "pasta de X" = paste (guarded for common cases), ES "goma" (gum).
2. Substring scripts: AR حمص also means chickpeas and appears in "Homsi"; AR بيض inside "white" (guarded); AR لبن inside "Lebanon" (guarded); JA いか/かに/さば inside ordinary words; JA 麦 matches 蕎麦 (soba, usually wheat anyway).
3. Broad likely floors: "bread", "bun", "pasta", "noodle" (possible), "tortilla" (possible), "crema" (likely). Gluten-free versions still show wheat; the menu claim is quoted, never trusted (ARR §2.1).
4. Cuisine-gated Thai/Vietnamese pattern: every curry or salad on a Thai/Vietnamese menu gets fish `likely`, including vegetarian ones without fish sauce.
5. Short transliterations ("pla", "kung", "til", "rai", "ika", "tako", "goi", "bun") can hit unrelated words. C18 (free lexicon audit over gold negatives) measures this; each hit is relabeled or added to `unless`, never removed without Helen's sign-off.
6. Generic notices ("we cannot guarantee any dish is allergen-free") push every dish on that menu to "Ask your server first" for every user. This is honest (the restaurant said it), but it can empty "Best matches". product-manager and ux-designer should check the empty-state copy (ARR §4.1) covers it. Not weakened for UX reasons.

Each FP costs precision (≥ 70% gate, `ask`/flags counted). If C18 or the first dev run shows precision under 70% because of the lexicon, fix with targeted `unless` guards, not by lowering floors.

## 6. Change control
Any change bumps `LEXICON_VERSION` (cache key and eval report carry it, PD §8). Removing a term or lowering a floor needs Helen's sign-off and a dev eval run; adding a term or `unless` guard needs Helen's sign-off only.
