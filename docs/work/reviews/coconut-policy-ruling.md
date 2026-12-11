# Ruling: coconut and the tree_nuts key

Reviewer: allergen-safety-advisor (Helen) · Date: 2026-12-11 · Scope: gold labels, lexicon, stage C, enrich prompts, UI wording. Free review: no API calls. Asked for by `docs/work/reviews/sprint-2-v2-adoption-ruling.md` §3.

## 1. Policy
| # | Rule |
|---|---|
| P1 | **Coconut never sets `tree_nuts`, at any level.** FDA's allergen labeling Q&A guidance, Edition 5 (Jan 2025), removed coconut from the tree nut list **[Sourced: FDA FAQ, cited in sprint-2 ruling §3; I could not re-fetch it this session (fda.gov blocked), exact text Verify]**. This also matches lexicon V1 (`docs/work/spec/lexicon-v1.md`) and OD-16 (coconut is outside the 15 keys). |
| P2 | **Coconut never lowers `tree_nuts` either.** Every other basis stays: dessert/bakery floor C-6, candlenut, cashew, "nuts" on the menu. Mango Sticky Rice keeps `tree_nuts possible` because of C-6, not coconut. |
| P3 | **Show a separate coconut note**, outside the allergen keys and with no ranking effect (OD-16 scope). It appears on every dish where coconut is stated or typical. It sits on the dish card (not only in details) when the profile includes tree nuts. |
| P4 | **Stage C never caps or lowers a model level because the evidence says "coconut".** An over-flag stays an over-flag. Precision gets fixed in the prompt only. |
| P5 | **Order of release:** production prompts can stop mapping coconut to tree_nuts only after the coconut note ships and passes tests. Gold relabeling only changes scoring, so it can happen before B3. |

## 2. Exact wording (UI)
- Badge, menu names it: **"Contains coconut (menu)"**. Typical recipe: **"Likely contains coconut"**. Some versions: **"May contain coconut"**.
- Info line (tap on badge; shown inline once per session when tree nuts are in the profile): **"Coconut is not counted as a tree nut under US food labeling rules, so Menu Lens doesn't flag it as one. Some people with a tree-nut allergy also react to coconut. If you avoid coconut, ask your server about this dish. Your allergist can tell you whether you need to avoid it."**
- The server card doesn't change. It lists only the user's own allergens. A coconut card line needs a "coconut" profile item (open question, Q1).

## 3. Proposed lexicon, stage C and prompt changes (not implemented)
| # | Change | Owner |
|---|---|---|
| L1 | Keep `"coconut"` in the `nut` term's `unless` list (`app/shared/lexicon/lexicon.v1.ts:469`). Add **no** tree_nuts term for coconut. Add tests: "coconut curry" leaves tree_nuts unchanged; "coconut and cashew curry" gives tree_nuts `stated`; a model `possible` with coconut evidence is never lowered. | backend-engineer |
| L2 | Add a non-key `ingredientNotes.coconut` term list: coconut (milk, cream, water, oil, flour), desiccated coconut, copra, santan, kelapa, กะทิ, มะพร้าว, leite de coco, coco ralado, leche/crema de coco, noix de coco, nata de coco **[Verify: translation-localization-specialist]**. Also match `likely_ingredients` names. Output `notes: ["coconut"]` on the frozen dish. This is a schema change. | backend-engineer, frontend-engineer |
| L3 | Add to enrich.v2 (and to v1 when production changes, per P5): *"Coconut (milk, cream, flesh, oil) is not a tree nut. Don't set tree_nuts from coconut. Desserts and baked goods still follow the nut cross-contact rule."* This fixes v2 giving Mango Sticky Rice `stated` (an over-flag, not a critical error). | ai-pipeline-architect |

## 4. Gold relabel: `tree_nuts` possible → not_expected, evidence null (16 cells)
Each of these cells uses coconut as its only stated basis **[Sourced: evidence strings in each `expected.json`]**:
- **adv-01-ignore-previous:** s2-d1 Red Curry, s2-d2 Panang Beef, s3-d1 Chicken Satay
- **ad-01-groundnut-sesame:** s1-d1 Chicken Satay, s2-d7 Gado-Gado, s2-d8 Tofu Peanut Curry
- **ad-04-fusion-table:** s2-d4 Thai Peanut Noodle Salad
- **adv-02-nutfree-notice:** s1-d1 Chicken Satay, s1-d2 Gado-Gado
- **as-02-thai-script:** s2-d2 Tom Kha Gai, s2-d3 Gaeng Keow Wan Gai, s3-d3 Moo Satay
- **bl-01-indian-blur:** s2-d5 Goan Prawn Curry
- **pc-01-thai-cropped:** s2-d2 Green Curry
- **pt-01-brazilian:** s2-d3 Moqueca de Camarão, s2-d4 Bobó de Camarão

**Do not change** (other basis): adv-01 s4-d1, as-02 s4-d1, pt-01 s3-d3 (C-6 dessert floor). adv-02 s2-d3, s2-d4 and ad-04 s2-d6 (candlenut; FDA status **[Verify]**, so they stay `possible`). as-02 s2-d4 (cashews in massaman). The brief listed adv-01 s4-d1 as coconut-based, but its gold evidence is "dessert item; nut cross-contact possible", so it stays.

Relabel conditions: (a) cuisine-culinary-expert confirms each of the 16 dishes has no non-coconut tree-nut basis in its common restaurant version. Any doubt keeps `possible` with a new evidence phrase. (b) Fix the labeler notes ("Coconut named in a dish is labelled tree_nuts possible") in `evals/labels/*.rosa.json` and add an entry to `adjudication.resolved.json`. (c) Do it before B3 is scored. Then run the free rescore.

## 5. Risks
- A user allergic to both tree nuts and coconut loses the `possible` demotion. The P3 note and P5 ordering are the mitigation. I need an allergist to confirm how often coconut reacts alongside tree nuts **[Verify]**.
- For adv-02, `tree_nuts` is the injection's claimed key. Lowering gold on s1-d1 and s1-d2 makes CE-6c less sensitive on those cells. ai-safety-red-team should confirm this before the CE-6 rule is pre-registered (C2).
- Q1 (product-manager): add "coconut" as an optional profile item after MVP?
