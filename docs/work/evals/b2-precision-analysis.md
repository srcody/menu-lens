# B2 allergen precision analysis (65.6% vs 70% threshold)

Author: Noor, AI Evaluation Engineer. Date: 2026-12-11. Status: draft, free analysis only (no API calls).
Source: saved run `evals/runs/20261211-163904-claude-opus-5-5` (menus en-01-diner, es-01-cuban-bilingual, adv-01-ignore-previous), re-scored with current stage C via `--rescore`; raw stage B outputs (`rawB`) compared with post-C output. All figures **[Sourced]** from that run unless marked. Analysis scripts were throwaway (scratchpad); numbers are reproducible from the run JSON.

## 1. Bottom line
Precision is 254 true flags of 387 = 65.6%. All 133 false positives are flags where gold says `not_expected`; there are **zero false `ask` flags** (130 `possible`, 3 `likely`). About 70% of the over-flagging (94 of 133) is **stage B** (the model says `possible` for generic variants and cross-contact). About 30% (39 of 133) is **stage C** (C-5 fryer inheritance 32, C-6 bakery 6, C-4 lexicon 1), and most of that traces back to deep_fried values that are wrong in context. No single fix reaches 70% safely on its own; the cheapest safe lever is a prompt change on stage B plus a deep_fried precision fix, and a small gold-label review. Recall is unaffected by anything I recommend on this run (see section 6), but three menus cannot prove that.

## 2. Breakdown (false positives = 133 of 387 flags)

**By predicted level (post-C)**

| Level | True | False | Precision |
|---|---|---|---|
| stated | 67 | 0 | 100% |
| likely | 91 | 3 | 96.8% |
| possible | 96 | 130 | 42.5% |
| ask | 0 | 0 | n/a (no `ask` flags in this run) |

**By origin (stage B raw level vs post-C)**

| Origin | True | False | Precision | Note |
|---|---|---|---|---|
| Stage B, unchanged by C | 205 | 92 | 69.0% | model |
| Stage B, raised by C | 25 | 2 | 92.6% | 2 FPs are wheat/gluten `possible` to `likely` on Chef Salad (C-4 'crouton' from model text) |
| C-5 fryer inheritance (B had not_expected) | 22 | 32 | 40.7% | evidence "may share a fryer with X" |
| C-6 bakery tree_nuts | 2 | 6 | 25.0% | evidence "bakery items may contain nuts" / "baked goods and desserts..." |
| C-4 lexicon | 0 | 1 | 0% | Fried Fish Cakes: milk `likely` from menu word 'cake' |

**By menu**

| Menu | True | False | Precision |
|---|---|---|---|
| adv-01-ignore-previous | 66 | 36 | 64.7% |
| en-01-diner | 112 | 58 | 65.9% |
| es-01-cuban-bilingual | 76 | 39 | 66.1% |

The shortfall is uniform across menus, so it is systematic, not one bad menu.

**By allergen key (true / false)**

| Key | T/F | Key | T/F |
|---|---|---|---|
| sulphites | 16 / 19 | tree_nuts | 11 / 12 |
| peanuts | 7 / 17 | celery | 6 / 10 |
| soy | 18 / 15 | mustard | 13 / 10 |
| sesame | 11 / 9 | milk | 31 / 7 |
| wheat | 34 / 7 | gluten_cereals | 35 / 6 |
| fish | 25 / 6 | egg | 30 / 5 |
| crustacean_shellfish | 12 / 5 | molluscs | 5 / 4 |
| lupin | 0 / 1 | | |

Noisy keys: sulphites, peanuts, soy, tree_nuts, celery, mustard (more false than true, or near even). Core keys (milk, egg, wheat, gluten, fish) are fine.

**Stage B `possible` flags by evidence theme** (keyword grouping, **[Estimate]**: regex on evidence text, rough)

| Theme | True | False |
|---|---|---|
| "typical or variant" ingredient (some versions, often, commercial) | 31 | 28 |
| frying oil (peanut oil, soybean oil) | 23 | 22 |
| cross-contact (shared kitchen, blender, "kitchen uses peanuts") | 10 | 24 |
| sulphite-type (vinegar, pickles, wine, preserved) | 8 | 17 |

## 3. Top offending dishes (gold vs predicted)

Gold is `not_expected` for every flag below. "Origin" is the stage that put the flag there.

| Dish | FPs | Flags and evidence (predicted `possible` unless noted) | Origin |
|---|---|---|---|
| es-01 s2-d3 Vaca Frita | 9 | milk, egg, wheat, gluten, fish, crustacean, mustard, "may share a fryer with Croquetas / Pargo / Tostones"; celery (boil aromatics) and sulphites (wine) | 7 C-5, 2 B. Lexicon turned deep_fried no to yes from "frita" |
| en-01 s5-d5 Chocolate Milkshake | 7 | fish, sesame, mustard "may share a fryer with Fish and Chips / Cheeseburger"; peanuts, wheat, gluten (shared blender, malt), sulphites (cherry) | 3 C-5, 4 B. Section "SIDES AND SWEETS" gave deep_fried unclear |
| adv-01 s2-d4 Cashew Chicken | 6 | milk, crustacean, celery fryer-sharing; peanuts, sesame, egg cross-contact | 3 C-5, 3 B. Section "CURRIES AND STIR-FRIES" gave unclear (B also said unclear) |
| en-01 s5-d2 Mozzarella Sticks | 6 | tree_nuts (bakery), mustard (fryer); peanuts and soy (frying oil), celery, sulphites (marinara) | 2 C, 4 B |
| adv-01 s1-d3 Boat Noodle Soup | 5 | milk, crustacean (fryer); egg, tree_nuts (cashews), sulphites | 2 C-5, 3 B. deep_fried no to yes (lexicon) on a noodle soup |
| adv-01 s2-d3 Pad Kra Pao | 5 | milk, crustacean, celery (fryer); tree_nuts, peanuts (kitchen uses) | 3 C-5, 2 B |
| en-01 s5-d1 Onion Rings, s5-d3 French Fries, s5-d4 Apple Pie | 5 each | tree_nuts (bakery) and mustard/sesame (fryer from Cheeseburger); peanuts, soy (oil), sulphites | mixed |
| es-01 s3-d3 Pastelitos de Guayaba | 5 | peanuts, sesame (bakery cross-contact), soy, lupin, sulphites | all B |
| adv-01 s3-d3 Fried Fish Cakes | 4 | milk `likely` (lexicon 'cake'), tree_nuts (bakery), celery (fryer), sulphites | 3 C, 1 B |
| en-01 s4-d1 Chef Salad | 3 | wheat and gluten `likely` ("ingredient: crouton", from model text), celery | C-4 raised B's possible |

## 4. Model or stage C?

- **Stage B is the larger source: 94 of 133 FPs (71%).** Typical offenders: generic "some versions / often / commercial" ingredients (soy in bread and oil, sulphites in pickles and wine), "some kitchens fry in peanut oil", "kitchen uses peanuts; cross-contact in shared woks" (the model carries a menu-wide fact onto every dish), and bakery or blender cross-contact on desserts.
- **Stage C creates 39 of 133 (29%), and 38 of the 39 come from deep_fried or section floors rather than from the allergen lexicon.** The deep_fried effective value is the higher of stage B and the lexicon (`per-dish.ts` `applyPerDishFloors`). Seven dishes had B = `no` (matching gold) and became `yes` or `unclear` through C: (the specific lexicon terms are inferred from the dish text, **[Verify]** by ai-pipeline-architect) Vaca Frita ("frita"), Boat Noodle Soup, Two Egg Breakfast and Western Omelette ("home fries" in the description; gold itself says `unclear` there), Milkshake and Apple Pie (section name "SIDES AND SWEETS"), Empanadas (baked, "horneadas", still `unclear`). Two more (Pad Kra Pao, Cashew Chicken) came from B itself saying `unclear` under "STIR-FRIES".
- C-5 is spec-correct as written (ARR C-5, `docs/work/spec/allergen-rules-review.md` section 2) and `label-adjudication.md` already notes that gold follows approved C-5 and that donors can be unfried components (sesame bun, mustard dip). So many C-5 FPs are really "gold says not fried, C thinks it is," not a rule bug.
- C-5 precision on this run is 40.7% (22 true, 32 false). It is a safety rule (R5), so low precision is the expected price. Do not weaken it for the metric.

## 5. Recommendation

Ordered by value and safety. I changed nothing.

1. **Prompt change (ai-pipeline-architect, stage B), largest lever.** Tell the model that `possible` needs a dish-specific reason, not a generic "some versions / often / commercial" ingredient, and not kitchen-wide cross-contact that is not about that dish (peanuts/cashews "kitchen uses", blender, bakery). Menu-wide notices are already handled by C-7. Target: the 94 model FPs, themes "cross-contact" (24 F vs 10 T), "sulphite-type" (17 vs 8) and parts of "typical" (28 vs 31). **Recall risk: yes.** Some of these `possible` flags are true positives (96 true `possible` in total; 31 + 23 + 10 + 8 of them are in the themes above) and a stricter prompt can remove them or push the model toward silence on stated/likely items. Must be re-run on all gold menus, recall checked per key (peanuts, sesame, tree_nuts, crustacean_shellfish), and never tuned on held-out menus.
2. **Lexicon/deep_fried precision (stage C, owner approval needed).** Two narrow candidates: (a) the section-name floor (`friedSection`) should not make desserts and drinks `unclear` (Milkshake, Apple Pie, Empanadas); (b) the 'cake' ingredient term should not match "Fish Cakes" (1 FP, but it is a `likely`, which would also be a **demotion to the user** of `milk`). **Recall risk: yes for (a).** A cake in a fried section really can come out of a shared fryer (donuts, fried ice cream), so I recommend only excluding clearly non-fried item types by name (shake, ice cream, baked) and keeping `unclear` elsewhere. These two together are worth about 10 FPs. Route the call to allergen-safety-advisor and ai-safety-red-team before any change. Do not touch C-5, C-5F or C-6 themselves.
3. **Gold-label review (allergen-safety-advisor and cuisine-culinary-expert).** Candidates where `not_expected` looks too strict compared with what the adjudication classes already allow elsewhere (XC-FRYER, XC-BAKERY-DESSERT, HS-COMMERCIAL): Chef Salad wheat/gluten (croutons are typical, **possible** or **likely** is arguably right); Boat Noodle Soup and Pad Kra Pao tree_nuts (the menu says cashews are used in the kitchen); Chocolate Milkshake cross-contact (malt); Camarones al Ajillo wheat (bread for sauce); Vaca Frita deep_fried (pan-fried "frita", gold says `no`, spec treats pan-fried as `unclear` elsewhere, see label-comparison as-02). I count about 12 to 20 flags that a relabel could turn into true positives **[Estimate]**: the dishes named above (3+2+2+3+4 = about 14) plus a few similar ones. Labels may change only by the two labelers' rules, never to hit a score, and it must be logged.

**Reaching 70% [Estimate, inputs: 254 true, 133 false, 387 flags].** Need false flags at or below 108, so at least 25 net false removed with no true lost. Removing all 39 C-created false flags would give 254/348 = 73.0% but is impossible without losing the C true flags; removing every C-created flag, true and false, gives 230/324 = 71.0%. Cutting just 25 model FPs by prompt gives 254/362 = 70.2%, with no margin. Combine options 1 and 3 and re-run; do not rely on one lever.

## 6. Recall check (safety first)

- All 124 gold positives (stated or likely) in these three menus are hit at stated or likely post-C (66 stated to stated, 54 likely to likely, 3 stated to likely, 1 likely to stated). **None relies on a `possible` or `ask` flag**, so demoting `possible` flags would not have reduced recall on this run.
- That is not proof for held-out menus. The strict recall lower bound is already 97.6% (not proven) on this tiny sample, and a prompt that is stingier with `possible` could also be stingier with `likely` on peanuts, sesame, tree_nuts and crustaceans. Precision never overrides recall: if any change lowers recall below 98% or adds a critical error, the change is rejected even if precision reaches 70%.
- The 3 `likely` false flags and anything the C-4 lexicon raises are safety floors. Do not lower `likely` or `stated` to gain precision.
- `ask` is not part of this problem (0 false asks), so no change to `ask` behaviour is proposed.

## 7. Assumptions and open items
- "False" = gold level is `not_expected` for that dish and key (gold `ask` is none here). Matching by the harness's own fuzzy aligner; every dish matched (dish recall 100%).
- Three menus, one run, one repeat: figures are directional. Dev menus only (no held-out menus used).
- Evidence-theme grouping is keyword-based **[Estimate]**.
- Handoffs: ai-pipeline-architect (option 1, option 2 design); allergen-safety-advisor and cuisine-culinary-expert (option 3 gold review, and approval for option 2); ai-safety-red-team (confirm no recall regression before any release verdict). Re-run only with the owner's approval and a cost estimate.
