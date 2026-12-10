---
name: dish-ingredient-inference
description: "Infer the likely ingredients, preparation and hidden allergens of a dish from its name, description and cuisine, with evidence and confidence. Use for stage B enrichment, gold-set labeling and reviewing model outputs."
metadata:
  used_by: [ai-pipeline-architect, ai-evaluation-engineer, translation-localization-specialist, cuisine-culinary-expert, allergen-safety-advisor, nutrition-dietitian]
---

# Dish ingredient inference

## Procedure
1. **Identify the dish:** normalize the name (spelling variants, transliterations) and confirm the cuisine from the menu context.
2. **Start from what's stated:** list ingredients the description names (`source: "stated"`).
3. **Add the canonical recipe:** standard components for that dish in that cuisine (`source: "typical"`). Include sauces, marinades, garnishes, frying medium and binders, where hidden allergens live.
4. **Note regional variation:** if versions differ a lot (mole, curry, paella), mark the varying allergens *possible*.
5. **Map to allergens and diets** using `allergen-taxonomy` and `dietary-rules`.
6. **Write evidence** in one short phrase: "menu: 'peanut sauce'", "traditional garnish", "fish sauce standard in Thai dressings".

## Rules
- Unknown or invented dish names ("Chef's Surprise", "House Special") → level `ask`, not a guess.
- Don't assume a substitution the menu doesn't state ("can be made vegan" isn't vegan).
- Prefer the most common restaurant version, not a home or fusion version.
- When cuisines conflict (a fusion menu), use the union of likely allergens.
