---
name: personalized-ranking
description: "Rank dishes for a user profile: hard safety grouping in code, soft scoring for budget and taste among eligible dishes only, uncertain dishes never picked, and short honest reasons. Use for stage C and any 'what should I order' feature."
metadata:
  used_by: [product-manager, ai-pipeline-architect, nutrition-dietitian, ux-designer, frontend-engineer]
---

# Personalized ranking (stage C)

## Algorithm (deterministic code in the browser)
Runs only on frozen post-C levels (rule C-9, `docs/work/spec/ai-pipeline-design.md` §4.C; decision D-02).
1. **Contains your allergens:** any profile allergen `stated` or `likely`. Excluded from picks. Any required diet `no` → excluded.
2. **Ask your server first:** any profile allergen `possible`, `ask` or missing; an unvalidated key at `not_expected` (OD-4); any required diet `unclear`; or `analysis_failed`. Shown with "Ask your server about X". **Never a pick, never scored.**
3. **Eligible:** every profile allergen `not_expected` (and validated) and every required diet `yes`. Only these can be picks.
4. **Budget:** exclude when `price > budget_max`; keep dishes with an unknown price and label them.
5. **Score** eligible dishes only:
   - +3 for every like matched in name, ingredients or explanation; −3 for every dislike.
   - +1 if legibility is clear.
   - Tie-breaks: lower price, then menu order.
6. **Top picks** = the top 3 eligible dishes. If fewer than 3, say so plainly and show the server card; with none, show the ARR empty-state text.
6. **Reasons:** one model call writes a 1-line reason per pick from structured facts only. The reason must not contradict the flags.

## Rules
- The model never decides exclusions.
- Excluded dishes stay visible in the full menu with the reason, so users can see why.
- Ranking is reproducible: the same inputs always give the same order (unit-tested).
