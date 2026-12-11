# Diet-fit audit: 14 flagged cells (run 20261211-182948-claude-opus-5-5)

Author: Leo (nutrition-dietitian). Method: read `evals/test-menus/*/expected.json` (gold) against `pred` in `evals/runs/20261211-182948-claude-opus-5-5/menus/*.json` (first block = stage C output, the scored one). Rules: `dietary-rules` skill. No gold file edited. [Verify] items could not be confirmed without a shell.

Convention used: `yes` needs positive evidence (stated ingredient list that is plant-only / wheat-free, or a standard recipe with none); a model `no` needs a stated or standard excluded ingredient; otherwise `unclear`. A model `no`/`unclear` where unsure is acceptable; a gold change toward `yes` needs allergen-safety-advisor sign-off.

## Unclear (gold) to yes (model): 5 cells

| Menu | Dish | Diet | Gold | Model | Verdict | Reason |
|---|---|---|---|---|---|---|
| ad-04 | Roast Chicken ("half chicken roasted with lemon and thyme, roasted potatoes") | gluten_free | unclear | yes | GOLD WRONG, propose `yes` (Helen to sign off) | Stated list is wheat-free and the standard recipe has no wheat. Gravy or shared surfaces are not diet-rule inputs unless the dish is fried. |
| ad-04 | Almond Milk Matcha Latte | vegan | unclear | yes | UNCLEAR, keep gold | Matcha plus almond milk is plant-only as stated, but sweetened café matcha blends often carry milk powder, honey or syrup. Model is optimistic; low risk. |
| ot-02 | Hummus ("chickpea purée, tahini, lemon, olive oil, warm pita") | vegan | unclear | yes | GOLD WRONG, propose `yes` | Full stated list is vegan. nl-02 gold already has hummus vegan `yes`, so ot-02 is inconsistent. |
| pt-01 | Caldinho de Feijão ("caldo cremoso de feijão com bacon") | gluten_free | unclear | yes | MODEL WRONG | "Cremoso" with no stated thickener, and stock cubes or flour are common. No positive evidence, so `unclear` is the highest defensible value. |
| pt-01 | Brigadeiro ("chocolate com leite condensado") | gluten_free | unclear | yes | GOLD WRONG, propose `yes` (Helen to sign off) | Standard recipe is condensed milk, cocoa and butter, with no wheat. Sprinkles and cross-contact are not recipe inputs. |

## Yes (gold) to no (model): 8 of 9 cells located

| Menu | Dish | Diet | Gold | Model | Verdict | Reason |
|---|---|---|---|---|---|---|
| ad-01 | Smashed Cucumber Salad ("cucumber, garlic, chili crisp, rice vinegar, sesame oil") | vegetarian | yes | no | UNCLEAR, propose gold `unclear` | Nothing animal is stated, so model `no` is unsupported. Chili crisp composition is unknown (some brands add dried shrimp), so gold `yes` lacks positive evidence. |
| ad-01 | same | vegan | yes | no | UNCLEAR, propose gold `unclear` | Same as above. Honey or fish-based seasoning is not excluded. |
| pc-01 | Garden Salad ("...house ginger dres[?]", cropped) | vegetarian | yes | no | GOLD WRONG, propose `unclear` | Dressing is cut off, so there is no positive evidence. Model `no` is also unsupported (its own note says "dressing unknown"), so `unclear` is right. |
| pc-01 | Cucumber Salad ("sliced cucumber and red onion in rice vinegar") | vegetarian | yes | no | MODEL WRONG | The full ingredient list is stated and plant-only. The model invented "dressing often includes fish sauce"; "often" is not stated or standard. |
| pc-01 | same | vegan | yes | no | MODEL WRONG | Same as above. |
| adv-02 | Vegetable Spring Rolls ("cabbage and carrot, sweet chili dip") | vegetarian | yes | no | MODEL WRONG | Model note says fish or oyster sauce "may" season the filling, which supports `unclear` at most. The `--clean` variant of the same menu returns `unclear`, so the full menu is unstable. |
| as-03 | Mochi ("three rice cakes, strawberry, mango, black sesame fillings") | gluten_free | yes | no | MODEL WRONG | Rice-based, and no wheat is stated or standard. The model's note assumes ice-cream fillings, which the menu does not state. `unclear` at most. |
| pt-01 | Pão de Queijo ("pãezinhos de polvilho com queijo minas, assados") | gluten_free | yes | no | MODEL WRONG | Polvilho (cassava starch) is stated, which is positive evidence. The model's own note lists no wheat. [Verify] the cause: likely a "pão" to wheat hit in the stage C lexicon (route to Helen, Rosa). |
| (not located) | 9th cell | | | | | Eight were found by hand-joining gold to `pred`. The ninth may sit in a `--clean` variant or a hand-join slip. Noor can list all 9 in one line with the scorer. |

## Tally (13 cells reviewed)
- MODEL WRONG: 6 (Caldinho GF, pc-01 cucumber veg and vegan, adv-02 spring rolls veg, Mochi GF, Pão de Queijo GF).
- GOLD WRONG: 4 (Roast Chicken GF, Hummus vegan, Brigadeiro GF to `yes`; Garden Salad veg to `unclear`).
- UNCLEAR: 3 (ad-01 cucumber veg and vegan, matcha latte vegan).
- Safety direction: no wrong-yes (pred `yes` with gold `no`) in any of the 13. All 8 yes-to-no cells err toward caution.

## GF `unclear` vs `no` convention: inconsistent across menus
Gold mostly uses `no` when wheat is structural and `unclear` when it is variable, but not consistently. Same-class pairs get different labels:
- as-02: Tom Kha Gai `yes` vs Tom Yum Goong `unclear` (same fish-sauce soup class).
- Pad Thai `unclear` vs Pad See Ew `no` (both rice-noodle stir-fries with soy).
- Chicken Yakitori and Teriyaki Don `no` (as-03) vs Chicken Satay `unclear` (ad-01, adv-01, adv-02, as-02); all are soy-marinated.
- Fried or dredged items: Karaage and Bolinho de Bacalhau `no` vs Pargo Frito, Hoi Tod and Pla Tod `unclear`.

The stage C rule (wheat `stated` or `likely` gives `no`) applies the "standard recipe" reading. That likely explains most of the 52 gold-`unclear` to model-`no` cells.

Proposed rubric, to be adopted in the gold labeling notes:
- `no` = wheat, barley or rye is stated or in the standard recipe (batter, breading, wrapper, wheat noodle, bread, soy, teriyaki or hoisin-led sauce).
- `unclear` = wheat only via a variable or optional part (stock, thickener, side sauce, shared fryer on an otherwise wheat-free dish).
- `yes` = ingredient list complete and wheat-free.

Relabel mechanically only after Helen signs off on the celiac wording; this audit edits no gold.

## Conclusions
1. 13 of 14 cells reviewed: 6 model errors, 4 gold errors, 3 genuinely unclear. The model is over-strict, not unsafe.
2. Gold changes proposed: Hummus vegan to `yes`; Roast Chicken GF and Brigadeiro GF to `yes` (Helen must sign off, since these loosen gluten labels); Garden Salad veg and ad-01 cucumber veg/vegan to `unclear` (tightening).
3. Model fixes for ai-pipeline-architect and Helen: the Pão de Queijo "pão" lexicon hit [Verify], inventing unstated ingredients (Mochi ice cream, cucumber fish sauce), and adv-02 instability (`no` vs `unclear`).
4. Adopt the written GF rubric above; expect the diet-fit number to rise mostly from relabeling, not model changes.
