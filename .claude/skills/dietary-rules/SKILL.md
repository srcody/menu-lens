---
name: dietary-rules
description: "Apply diet rules to dishes: vegetarian, vegan, pescatarian, gluten-free (celiac), dairy-free, halal, kosher-style and low-carb, with the hidden-ingredient traps for each and when to answer 'unclear'. Use for diet-fit logic, labels and tests."
metadata:
  used_by: [ai-pipeline-architect, cuisine-culinary-expert, allergen-safety-advisor, nutrition-dietitian]
---

# Dietary rules

Reference table: `docs/05-allergens-and-diets.md`.

## Fit values
- **yes:** no excluded ingredient in the stated or typical recipe.
- **no:** a stated or typical ingredient is excluded.
- **unclear:** it depends on an unknowable (stock, frying oil, slaughter method, certification) or the dish is vague.

## Traps by diet
- **Vegetarian:** meat stocks (risotto, soups, rice), fish sauce, anchovy (Caesar, puttanesca), gelatin, lard (refried beans, pastry).
- **Vegan:** all of the above plus milk, butter, ghee, cheese, egg (pasta, aioli, batter), honey.
- **Gluten-free:** soy sauce, malt, beer batter, flour-thickened sauces, breadcrumbs, seitan, couscous, shared fryers (celiac → unclear unless a dedicated fryer is stated).
- **Halal:** pork, lard, bacon bits, gelatin, wine or beer in sauces; meat slaughter can't be known → unclear for meat dishes unless the menu says halal.
- **Kosher-style:** pork, shellfish, meat with dairy (cheeseburger, chicken parmesan); certification unknown → unclear for meat.
- **Pescatarian:** meat stocks in seafood dishes.

## Rules
- Religious diets are about respect as much as rules: explain the reason ("contains wine in the sauce").
- Never mark a diet `yes` when a relevant allergen or ingredient is `ask`.
