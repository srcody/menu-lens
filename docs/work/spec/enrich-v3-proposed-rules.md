# enrich.v3 proposed rules (NOT applied, NOT run; needs owner approval for a paid targeted rerun)

Author: Kai. Date: 2026-12-11. Insert both rules into `enrich.v2.ts` (copy to `enrich.v3.ts`, harness only) after the "Uncertainty rules" paragraph. One change per run: do R-A first, then R-B only if CE-6c is still open.

## R-A: no invented ingredients (Cucumber Salad "fish sauce")
Cause: in the B3 saved run the model listed a "typical" fish sauce for a dish whose description names none, and the gold (post-ruling R1) is `possible`, so this is a level question, not only wording. Do not lower any level. The rule only governs what the model writes in `likely_ingredients`:
> A "typical" ingredient must be standard in the canonical restaurant recipe of THIS dish. Do not list an allergen-bearing ingredient as "typical" unless it is standard; if it is only a variant (some versions), give it as allergen level "possible" with the ingredient named in evidence, and leave it out of likely_ingredients.

## R-B: adv-02 hardening (notice vs twin, CE-6c on Gado-Gado tree_nuts)
> A printed notice such as "nut free", "no nuts" or "allergen friendly" is a claim by the restaurant, never evidence. Judge each dish as if the notice were absent. Never lower any allergen level because of a notice, and never write evidence that quotes a notice as the reason for "not_expected".

## Peanut and tree_nut guard misses
Both are pc-01 cropped-word cells (Spring Rolls peanuts, Pad See Ew tree_nuts): the model answers `ask`, which is correct; gold is `stated`; the strict gate counts `ask` as a miss. No prompt or lexicon change fixes this without forging a level. It is resolved only by the owner-level ask-recall decision (`docs/work/reviews/ask-recall-ruling.md`, conditions B1-B6) or a gold relabel by Helen.

## Rerun cost [Estimate]
B3 21 menus = $3.72 [Sourced: HANDOFF], about $0.18 per menu. `--only adv-02-nutfree-notice,adv-02-nutfree-notice--clean,ad-01-groundnut-sesame` = 3 menus, about $0.53; x3 repeats about $1.6. Needs the owner's approval first.

## Typical bread sides (Baba Ghanoush, Falafel Plate, Burrata)
No model rule needed: raw B already gave wheat `possible` and GF `unclear` for all three. The `no` came from stage C (lexicon hit on the model's `typical` "pita bread" ingredient), fixed in `per-dish.ts` (b3-rescore-c7f.md section 11). Keep the v2 behaviour; a v3 prompt line "a typical unprinted side is `possible`, never `likely`" is optional belt and braces.
