---
name: nutrition-estimation
description: "Estimate calorie and macro ranges for restaurant dishes from the dish, cuisine and typical portion, and decide when to show ranges or nothing. Use for calorie features, diet scoring and nutrition copy."
metadata:
  used_by: [cuisine-culinary-expert, nutrition-dietitian]
---

# Nutrition estimation

## Procedure
1. If the menu states calories, use them (`basis: "stated"`).
2. Otherwise identify the typical restaurant portion for that dish and cuisine.
3. Estimate from components (protein, starch, fat or oil, sauce), using standard reference values (for example, USDA FoodData Central [Sourced]: https://fdc.nal.usda.gov/).
4. Give a range of about ±25% around the central estimate, rounded to the nearest 50 kcal.
5. Return `null` for vague dishes, shared platters without portions, or drinks with unknown sizes.

## Rules
- Never present a single number as fact unless the menu stated it.
- Restaurant portions usually exceed home portions; frying and sauces add the most error [Verify].
- No weight-loss or medical advice. Calories are context, not a recommendation.
- Low-carb or keto fit is a diet rule, not a calorie rule.
