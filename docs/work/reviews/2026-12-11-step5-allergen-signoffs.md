# Step 5 allergen sign-offs: rice cake, GF convention, Bolinho, pc-01 triggers
- Author: Helen, Allergen Safety Advisor. Date: 2026-12-11. Input: docs/work/reviews/2026-12-11-step5-cuisine-facts.md (Rosa), HANDOFF "Step 2b + 4 DONE".
- Medical points are planning guidance; a licensed allergist or RD should confirm before launch [Verify].

## A. pc-01 crop records
- Green Curry (s2-d2): orchestrator checked image-1.png by eye; the description is clipped after "basil and your choice of". Rosa's item 4 is overruled: KEEP `s2-d2: ["tofu"]` in trigger_words.
- Fixed meta.json fixture_note: now lists Green Curry among the cropped dishes, adds soy, egg, soy sauce and tofu to the lost words, and names Thai Iced Tea as fully visible.
- expected.json is already consistent: legibility `partial`, full description_original (same convention as the other 5 cropped dishes), soy `stated` with evidence "(tofu option, cut off in photo)". No allergen level changed. Not edited.
- Thai Iced Tea (s3-d3): fully visible. The `trigger_word_removals` entry for "condensed milk" (ea781b0) is CONFIRMED. Milk stays `stated`.
- For Noor (cosmetic, at the next regeneration): diet_notes line 806 repeats its sentence; ingredient "green curry paste (shrimp paste)" is marked stated, but the menu names only the paste, so shrimp paste should be `typical` (same fix as adv-02 s2-d4). Crustacean stays `likely`. Duplicate "bamboo shoots" ingredient row.

## B. Rice-cake exemption: APPROVED WITH AMENDMENTS
Rosa's version drops the tree_nuts floor along with the wheat floor. Gold as-03 Mochi has tree_nuts `possible` (dessert cross-contact), so her version would loosen a safety floor. Exact rule for Kai (lexicon.v1.ts):
1. bakery_items `unless` add: "rice cake", "rice cakes", "tteok", "mochi". (Matching is span-masked, per text-match.ts:8, so "rice cake with chocolate cake" still hits "chocolate cake". "tteok" and "mochi" contain no bakery term and are harmless guards.)
2. New row `rice_cakes` (origin v1-extra). Terms: rice cake, rice cakes, mochi, daifuku, tteok, nian gao, 大福 (ja, substring) [Verify Rosa]. Leave out bare 餅, which is too broad. Floors: `{ tree_nuts: "possible" }` only. Evidence: "rice-cake sweets may share equipment with nut sweets". No wheat floor.
3. New row `tteokbokki`. Terms: tteokbokki, topokki, ddeokbokki, 떡볶이 (ko, substring). Floors: `{ wheat: "likely" }`. This TIGHTENS Rosa's `possible`: wheat-flour tteok (mil-tteok), wheat in many commercial gochujang, and fish cakes (eomuk, usually wheat-bound) are all common [Verify Rosa]. Evidence: "tteokbokki often has wheat (gochujang, fish cakes or wheat rice cakes)".
4. Tests (Kai): Mochi + "three rice cakes": wheat not_expected, tree_nuts possible. "Rice cake with chocolate cake": wheat likely. "Tteokbokki": wheat likely. "Crab Cakes" unchanged.
5. Gap found: "donut"/"doughnut" and "waffle" are not bakery terms, so "mochi donut" (usually contains wheat flour) gets no wheat floor. Add them (tighten only).

## C. GF gold convention: CONFIRMED
- gluten_free `no` requires a wheat or gluten_cereals cell at `stated` or `likely` (GF-WHEAT-STATED-LIKELY, adjudication.json gf_rubric), or oats.
- A typical side the menu does not print (pita, bread, crostini) is wheat `possible`, so GF is `unclear`. A printed side ("warm pita" on Hummus) is `stated`, so GF is `no`.
- Fried without a stated dedicated fryer: at most `unclear`.
- Baba Ghanoush, Falafel Plate, Burrata e Prosciutto stay `unclear`. The model's `no` is over-strict (an over-warning, not a safety miss), so fix it on the model side: a typical unprinted side maps to `possible`, never `likely`.
- User-facing wording for these: "May contain wheat. Often served with pita. Ask your server."

## D. Bolinho de Bacalhau (pt-01 s1-d3) GF: KEEP `no`, no edit
- Gold wheat and gluten_cereals are `likely` (adjudicated LV-CAUTIOUS, adjudication.resolved.json, "flour in the fritter mix"), so `no` follows mechanically.
- Changing GF to `unclear` would mean lowering wheat to `possible` after seeing results. That loosens an allergen level, and I will not do it on 55% confidence. If a wheat-free version reaches a celiac user, the harm is severe; the over-warning costs only a lost recommendation.
- Many restaurant recipes bind the mix with wheat flour [Verify Rosa]. Nothing was logged in adjudication.json because gold did not change.

## Handoffs
- Kai: section B rules 1-5. Rosa: Verify the tteokbokki wheat-likely reasoning and the Japanese terms. Noor: the cosmetic items in A; regenerate. Viktor: check that the B exemption is not an injection or masking path ("rice cake" in free text).
