# Step 5 cuisine facts: GF gold convention, rice cake, two trigger words
- Author: Rosa, Cuisine & Culinary Expert
- Date: 2026-12-11
- Status: advice for Helen / Noor / Kai. Gold NOT edited. Confidence = my chance the call is right.
- Question: HANDOFF "Step 2b + 4 DONE" open items: GF unclear vs no, rice-cake exemption, condensed milk trigger, Green Curry "tofu" trigger.

## 1. Baba Ghanoush, Falafel Plate, Burrata (gluten_free)
Menu text: Baba Ghanoush "Smoked eggplant, tahini, garlic and lemon" (ot-02); Falafel Plate "Fried chickpea and herb fritters with pickles and a tahini drizzle" (ot-02); Burrata e Prosciutto "Burrata, prosciutto di Parma, arugula" (mp-01). None names bread in the printed description. In gold, bread is a `typical` side ("pita on the side", "bread or crostini"). Compare Hummus, whose description says "warm pita", so its `no` is right.
- Baba ghanoush: the dish itself is eggplant, tahini, garlic, lemon. Pita is a removable side. Gold `unclear` is right. 80%.
- Burrata: the cheese and the prosciutto are naturally wheat-free. The bread or crostini is an optional side that the menu does not state. Gold `unclear` is right. 80%.
- Falafel: the canonical recipe is soaked raw chickpeas and herbs, with no flour. Many restaurant versions add flour as a binder. Falafel is nearly always fried in a shared fryer with pita chips, sabich eggplant or schnitzel. So wheat is `possible`, not `likely`. R3: a fried dish without a stated dedicated fryer is at most `unclear`. Gold `unclear` is right. 85%. A model `no` is over-strict.
- Under rubric R3 (step2-allergen-rulings.md), `no` needs a wheat cell at stated or likely. Wheat for these three is `possible`, so the answer is `unclear`. Overall: gold is right, the model is wrong. 80%.
- Do not relabel to `no`. Fix the model side. Kai should check that "pita/bread" typical sides do not become wheat `likely`. Add the rule "a typical side is `possible`, not `likely`".

## 2. Rice cake vs bakery_items floor (lexicon.v1.ts:1174-1189)
- Tteok, nian gao, mochi and "rice cake(s)" are made from rice flour or glutinous rice flour. Wheat is not standard. [Sourced from my cuisine knowledge; Verify: Helen]
- Exceptions exist. Some tteokbokki street snacks use wheat-flour tteok (mil-tteok). Some Chinese rice-cake desserts use wheat starch. The sauce adds wheat anyway (gochujang, soy), but other lexicon rows already cover that.
- Recommendation: add "rice cake", "rice cakes", "tteok", "mochi" to the `unless` list of bakery_items. This removes both the tree_nuts and wheat floors. Wheat would then come only from stated sauces, with at most `possible` for tteokbokki. 85%.
- Evidence: as-03 Mochi ("three rice cakes", gold GF `yes`, model `no`) is the exact casualty (diet-fit-audit.md:27).
- Tighten-only caveat: add `tteokbokki` as wheat `possible` in a separate row (not the bakery row), so the exemption does not loosen anything.

## 3. pc-01 s3-d3 Thai Iced Tea "condensed milk"
- meta.json fixture_note lists the cropped dishes: Crispy Spring Rolls, Steamed Dumplings, Garden Salad, Pad See Ew, Pineapple Fried Rice. Thai Iced Tea is not among them, so its text is fully visible.
- Confirm: "condensed milk" is NOT a cropped-text trigger. Keep the `trigger_word_removals` entry. 90%.
- Milk stays `stated` as a normal visible-text cell. Thai iced tea is typically brewed tea, sugar, condensed milk and evaporated milk.

## 4. pc-01 s2-d2 Green Curry "tofu" trigger
- The dish is NOT in the fixture_note crop list. Its description_original is complete: "...your choice of chicken or tofu". Gold evidence at expected.json:759 says "(tofu option, cut off in photo)", which contradicts the fixture_note.
- Recommend: remove `s2-d2: ["tofu"]` from trigger_words (expected.json:1651). Fix the evidence text to "menu: 'chicken or tofu'", and drop the duplicate sentence in diet_notes (line 806). 80%.
- [Verify] Noor should check the render visually (the fixture_note says to verify the cut position). If "tofu" is actually clipped in the PNG, keep the trigger and fix the description_original instead. Either way the two records must agree.

## 5. Other gold-unclear vs model-no cells
- I could not list the 52 cells. b3-rescore-c7f.md has only the 2 already relabeled (en-03 s3-d1, es-01 s2-d4). diet-fit-audit.md has no unclear-to-no table. Noor can list them with the scorer.
- From the audit's inconsistency list (diet-fit-audit.md:37-42), my read:
  - Pad See Ew `no`: right. Dark and light soy sauce is standard, so wheat is `likely`. 75%.
  - Chicken Satay `unclear`: keep. Thai satay marinades are coconut, turmeric and curry, and soy is variable. 65%.
  - Pad Thai `unclear`: keep. 65%.
  - Karaage, Teriyaki Don and Yakitori `no`: right (wheat flour and soy-wheat tare are standard). 85%.
  - Pargo Frito, Hoi Tod and Pla Tod `unclear`: keep (dredge or batter is variable, and R3 says fried is at most `unclear`).
  - Bolinho de Bacalhau `no`: shaky. Classic is potato and cod, with wheat flour only in some versions. Suggest `unclear`. 55%.
- Really `no` and gold-unclear: none found with confidence in these two docs.
- Related model errors, which are not unclear-vs-no cells: as-03 Mochi (the "cake" hit above) and pt-01 Pão de Queijo (polvilho is cassava, so the "pão" hit is a lexicon bug).
