---
name: dish-translation-localization
description: "Explain and translate dishes across languages and cuisines (meaning, not word-for-word), localize the UI in English, Spanish and Portuguese, and write the allergy server card in the menu's language. Use for any user-facing text in another language."
metadata:
  used_by: [translation-localization-specialist, cuisine-culinary-expert, ux-designer, frontend-engineer]
---

# Dish translation and localization

## Dish explanations
- Keep the original name, then explain it: "Ropa vieja: shredded beef stewed with tomato, peppers and onion (Cuban)".
- Explain what it **is**, not what the words mean.
- 1–2 sentences, plain words, no marketing adjectives.
- Name the main protein, how it's cooked and any notable sauce or spice.
- Keep culturally specific names and don't rename dishes.

## UI localization
- MVP languages: English, Spanish, Portuguese (Brazil). All strings live in `app/src/i18n/<lang>.json`; no hard-coded text.
- Allergen and safety wording is translated once, reviewed, and fixed in the string files, never generated live.
- Allow for about 30% text expansion in Spanish and Portuguese layouts.

## Server card
- Short, polite and specific, in the menu's language. Example (Spanish): "Tengo alergia grave a: cacahuate (maní) y ajonjolí (sésamo). ¿Me puede indicar qué platos no los contienen, incluyendo salsas, aceites y contaminación cruzada? Gracias."
- Use regional words where they differ (cacahuate vs maní; camarón vs gamba) and include both when unsure.
- Fixed, human-reviewed templates for the top 10 languages; the model fills the rest and labels them "machine translated".
