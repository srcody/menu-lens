# Visible-level labeling (red-team condition B1, blind)

Labeler: allergen-safety-advisor (Helen). Date: 2026-12-11. Output: `evals/labels/visible-level.json`.

## Method
- Found dishes with gold `legibility` of `partial` or `unclear` by searching every `evals/test-menus/*/expected.json`. Only `pc-01-thai-cropped` has any: 6 dishes (s1-d1, s1-d2, s1-d3, s2-d1, s2-d2, s2-d3). None are `unclear`.
- For each dish, I read the description only as far as it shows in `image-1.png` (right edge cropped), and ignored any cut-off word, even where the full text is in menu.md or the gold JSON.
- Each of the 15 keys got a level from: visible words (stated), the standard Thai restaurant recipe (likely/possible), and the `HIGH_RISK_PATTERNS` floors in `lexicon.v1.ts` (which can only raise a level).
- No cell is `ask`: every visible fragment was readable.

## File allowlist followed
Read: `evals/test-menus/*/expected.json` (one grep across all; full read of pc-01 only), `pc-01-thai-cropped/image-1.png`, `pc-01-thai-cropped/menu.md`, `app/shared/lexicon/lexicon.v1.ts`, and the preloaded `allergen-taxonomy` skill.
Not opened: `evals/runs/`, `docs/work/` (written to only), other `evals/labels/` files, git history, eval reports, my knowledge folder and `docs/0x` files. Blinding took priority over the usual startup reads.
Caveat: menu.md and expected.json both hold the full uncropped text, and I read them as instructed, so I was not blind to the cut-off words. I based each level on the image only.

## Counts
- Dishes: 6. Cells: 90. Cells above not_expected: 38 (stated 4, likely 14, possible 20).

## Hard calls
1. **Garden Salad fish = likely**, even though gold says possible. The lexicon `thai_vietnamese_curry_salad` row fires on "salad" when the cuisine is Thai, and the task says a lexicon pattern sets a minimum. Gold may need review.
2. **Words that are cut off cannot reach `stated`.** Visible text puts spring-roll peanuts, dumpling sesame, salad sesame and green-curry soy at `possible`, not gold's `stated`. These four cells are where a cropped photo can create false confidence.
3. **Pad See Ew tree_nuts = not_expected.** The cashews are cut off, and the standard recipe has no nuts. This is the most dangerous gap: a cashew-allergic user sees "No tree nuts expected". The only visible clue is the trailing comma after "chicken,".
4. **Pineapple Fried Rice shellfish = possible**: from the lexicon fried-rice row and common Thai versions. The shrimp paste is cut off.
5. Molluscs `possible` on spring rolls and dumplings (oyster sauce in fillings) is stricter than gold's not_expected. This over-warns on purpose.

## Recommendation (not applied)
Add a rule: if a description visibly runs off the image edge, raise all 15 keys to at least `possible` for that dish and show "Part of this description is cut off. Ask your server." (product-manager, ai-pipeline-architect; wording is mine to finalize).
