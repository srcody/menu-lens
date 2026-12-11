# Step 2 cuisine confirmations: granulado, roast chicken, chili crisp shrimp, GF spot-check

Author: Rosa, Cuisine & Culinary Expert · Date: 2026-12-11 · Status: advice for Helen (allergen-safety-advisor); no gold edited, no API calls
Question: HANDOFF "Next" step 2 and `docs/work/reviews/free-from-floor-and-diet-gold-ruling.md` §9 (granulado, jus/potatoes, chili crisp shrimp, 20% GF spot-check).
Knowledge folder: README only. Basis is cuisine knowledge, not new web sources, so every claim below is [Verify] for brand-level facts.

## 1. Brigadeiro (pt-01 s3-d1): keep GF `unclear`
- Canonical: condensed milk, cocoa or chocolate, butter, cooked down and rolled in chocolate granulado. No flour in the base [Sourced: gold ingredient list].
- Standard granulado is sugar, cocoa, vegetable fat, soy lecithin, so it is usually wheat-free. Brand variation exists (some blends, "crocante" or cereal-coated sprinkles, and gourmet rolls in cookie or cereal crumbs carry wheat or malt) [Verify: brand labels].
- Gold already has wheat and gluten_cereals = `possible` ("some chocolate sprinkles contain wheat", `evals/test-menus/pt-01-brazilian/expected.json:1782-1800`). Under the approved rubric, a `possible` wheat cell means GF `unclear`. So `yes` would contradict the cell clause.
- Answer: **keep `unclear`**. Confidence 80%. I cannot confirm "no wheat or malt" for the standard product with celiac-grade certainty.

## 2. Roast Chicken (ad-04 s2-d9): keep GF `unclear`
- Canonical: half chicken, lemon, thyme, butter or oil; roasted potatoes. The menu text lists no jus or gravy.
- Hidden wheat: pan jus or gravy is often flour- or roux-thickened (some are reduced stock only); potatoes are sometimes dusted with flour or semolina for crunch (a British Sunday-roast habit), but plain oil-roasted is the norm.
- Gold already has wheat `possible` ("pan jus sometimes thickened with flour") and gluten_cereals `possible` (`ad-04-fusion-table/expected.json:2181-2199`), and lists "pan jus" as typical. `yes` would break the cell clause.
- Answer: **keep `unclear`**. Confidence 90%.

## 3. Shrimp in chili crisp
- Shrimp is **not** typical. The best-known jarred chili crisp (Lao Gan Ma) is chili, soybean, peanut or oil, sesame, no shrimp [Verify: label]. Dried shrimp appears in some regional or restaurant versions (Chiu Chow and XO-style chili oils, some Southeast Asian chili pastes such as nam prik pao), so it is a "some versions" case.
- Where it matters: only **ad-01 s1-d4 Smashed Cucumber Salad**, the only menu that says "chili crisp". as-04 Smashed Cucumber says "chili oil", which is plain oil-infused chili, so it does not need it.
- Gold now: crustacean_shellfish `not_expected` (`ad-01-groundnut-sesame/expected.json:456-460`). Answer: **raise to `possible`**, evidence "some chili crisps contain dried shrimp". Confidence 75% that `possible` is the right level; 85% that `not_expected` is too low. Level is Helen's call.
- Consequence: vegetarian and vegan `unclear` then agree with the allergen cells. The same logic applies to pc-01 Garden Salad fish: the dressing is unknown, so the cell should be `ask` or `possible` (Helen).

## 4. Spot-check of changed GF cells
Only **2** GF cells changed after B3 (`docs/work/evals/b3-rescore-c7f.md` §2). The 20% sample is therefore all of them.
| Cell | Change | Check | Verdict |
|---|---|---|---|
| en-03 s3-d1 Creamed Spinach | unclear to no | Steakhouse creamed spinach is thickened with a butter-flour roux or béchamel; gold wheat `likely` | Agree (95%) |
| es-01 s2-d4 Pargo Frito | unclear to no | Whole snapper, deep-fried, flour dredge is standard in Cuban frying; gold wheat and gluten_cereals `likely` | Agree (90%). `no` also holds without the dredge clause only if a dedicated fryer is stated, which it is not |
The two rejected relabels (items 1 and 2) are consistent with the rubric. I disagree with none of the applied cells.

## Assumptions and open questions
- Brand-level granulado and chili crisp facts are [Verify]; confirm with a label check if a registered dietitian signs off the GF rubric.
- Hummus vegan stays blocked on its milk `possible` cell (Helen).

## Handoffs
- allergen-safety-advisor (Helen): decide ad-01 crustacean_shellfish to `possible`; keep Brigadeiro and Roast Chicken GF `unclear`.
- ai-evaluation-engineer (Noor): re-run `adjudicate-labels` after Helen edits gold.

## Files
- Created: `/home/user/menu-lens/docs/work/reviews/2026-12-11-step2-cuisine-confirmations.md`
