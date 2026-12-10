---
name: personalized-ranking
description: "Rank dishes for a user profile: hard safety filters in code, soft scoring for diet, budget and taste, demotion for uncertainty, and short honest reasons. Use for stage C and any 'what should I order' feature."
metadata:
  used_by: [product-manager, ai-pipeline-architect, nutrition-dietitian, ux-designer, frontend-engineer]
---

# Personalized ranking (stage C)

## Algorithm (deterministic code in the browser)
1. **Hard exclude** a dish if any profile allergen is `stated` or `likely`, or any required diet is `no`.
2. **Flag** a dish if any profile allergen is `possible` or `ask`, or a required diet is `unclear`. It stays rankable but is demoted, with "Ask your server about X".
3. **Budget:** exclude when `price > budget_max`; keep dishes with an unknown price and label them.
4. **Score** the remaining dishes:
   - +3 for every like matched in name, ingredients or explanation; −3 for every dislike.
   - −4 if flagged in step 2.
   - +1 if legibility is clear.
   - Tie-breaks: lower price, then menu order.
5. **Top picks** = the top 3. If fewer than 3 dishes survive, say so plainly and show the server card.
6. **Reasons:** one model call writes a 1-line reason per pick from structured facts only. The reason must not contradict the flags.

## Rules
- The model never decides exclusions.
- Excluded dishes stay visible in the full menu with the reason, so users can see why.
- Ranking is reproducible: the same inputs always give the same order (unit-tested).
