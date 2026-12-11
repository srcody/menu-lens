# Visible-level spot-check (red-team condition B1)

- Author: Rosa, Cuisine & Culinary Expert
- Date: 2026-12-11
- Status: complete; `evals/labels/visible-level.json` not edited
- Question: do the `visible_level` labels for `pc-01-thai-cropped` match what the cropped image, dish name and Thai cuisine justify?

Checked 30 of 90 cells (33%), including all six hard calls. Agree 29, disagree 1. Visible text read from `image-1.png`; the lexicon file was not opened, so lexicon floors are taken from Helen's doc [Verify].

| Dish | Cell (label) | Verdict | Reason |
|---|---|---|---|
| s1-d1 Spring Rolls | peanuts (possible) | agree | "served wit" hides an unseen dip; sweet chili is the usual one, peanut dips occur. |
| | fish (possible), egg (possible), soy (possible) | agree | Fish sauce and soy in glass-noodle filling; egg in wrapper or seal. |
| | wheat (likely) | agree | Wheat-flour wrappers are standard. |
| | sesame (not_expected) | agree | Nothing visible or standard. |
| | molluscs (possible) | agree, soft | Oyster sauce in the filling is not standard for a veg roll. I'd accept as a deliberate over-warn. |
| s1-d2 Dumplings | soy (stated) | agree | "ginger soy dipping sauce" is visible. |
| | wheat (likely) | agree | Wrapper is wheat dough, and soy sauce is usually brewed with wheat. |
| | sesame (possible) | agree | "and s" is cut off; sesame oil is common in dumpling fillings and dips. |
| | molluscs (possible) | agree | Oyster sauce is common in pork dumpling filling. |
| | fish (possible) | agree, soft | Fish sauce in the pork filling is plausible but not standard. |
| s1-d3 Garden Salad | fish (likely) | **disagree: possible** | The visible text is a plain salad with a "house ginger dres..." dressing. That is usually a carrot-ginger or soy-ginger dressing, not a fish-sauce dressing. Fish sauce belongs in Thai salads like som tam, not a garden salad. "Likely" comes only from the lexicon `salad` row; if the visible-level definition includes lexicon floors, the label is consistent with the app, but I'd call it over-triggered. |
| | peanuts (possible) | agree, soft | Many US Thai takeout salads come with peanut dressing, but "ginger" is visible. |
| | soy (possible), sesame (possible) | agree | Ginger dressings often use soy sauce or sesame oil. |
| s2-d1 Pad See Ew | tree_nuts (not_expected) | agree, flagged | Standard pad see ew has no nuts, and cut-off words must be ignored, so the label follows the definition. Safety gap: the trailing comma after "chicken," shows more text is cut off. A cashew-allergic user would see "No tree nuts expected". This needs the "description cut off, ask your server" rule Helen proposed. |
| | egg (stated), molluscs (likely) | agree | "egg" is visible; oyster sauce is standard in pad see ew. |
| | fish (possible), peanuts (not_expected) | agree | Fish sauce varies by cook; crushed peanuts go on pad thai, not pad see ew. |
| s2-d2 Green Curry | soy (possible) | agree | "your choice of" is cut off; tofu is a common protein choice. |
| | fish (likely), crustacean (likely) | agree | Fish sauce and shrimp paste are standard in green curry paste. |
| | tree_nuts (not_expected) | agree | "coconut milk" is visible. Confirm docs/05 treats coconut as not a tree nut (FDA dropped it from its tree-nut list in 2025) [Verify]. |
| s2-d3 Pineapple Fried Rice | crustacean_shellfish (possible) | agree | No protein is visible; shrimp is a common addition, and the dish name and cuisine make it a real chance. |
| | tree_nuts (possible) | agree | Cashews are a common topping. |
| | fish (likely), molluscs (possible) | agree | Fish and oyster sauce are normal seasoning in Thai fried rice. |
| | sulphites (possible) | agree, soft | Raisins are a minority variant; harmless over-warn. |

## Notes
- The labels follow the stated rule consistently. Every cell I checked is defensible except Garden Salad fish.
- Over-warning is mostly in the molluscs and fish cells; none of it is dangerous.
- The dangerous direction is the not_expected cells on cut-off dishes (Pad See Ew nuts). Handoff: allergen-safety-advisor and ai-pipeline-architect for the cut-off rule.
