---
name: allergen-taxonomy
description: "The Menu Lens allergen reference: US 9 and EU 14 allergens, their hidden sources on menus, cross-contact rules, the five confidence levels and required warning wording. Use for any allergen logic, label, test or copy."
metadata:
  used_by: [product-manager, ai-safety-red-team, ai-pipeline-architect, ai-evaluation-engineer, cuisine-culinary-expert, allergen-safety-advisor, nutrition-dietitian, ux-designer, qa-test-engineer, privacy-legal-advisor]
---

# Allergen taxonomy

Full reference: `docs/05-allergens-and-diets.md`. Medical content: confirm with an allergist or registered dietitian [Verify].

## Keys
US 9: milk, egg, fish, crustacean_shellfish, tree_nuts, peanuts, wheat, soy, sesame.
EU mode adds: gluten_cereals, celery, mustard, lupin, molluscs, sulphites.

## Confidence levels
| Level | Use when | Ranking effect if in profile | Badge text |
|---|---|---|---|
| stated | The menu text names it or an ingredient that contains it | Excluded | "Contains X (menu)" |
| likely | The standard recipe contains it | Excluded | "Likely contains X" |
| possible | Some versions, or cross-contact | Demoted; "Ask your server" | "May contain X" |
| not_expected | Not in standard recipes | None | "No X expected; confirm" |
| ask | Can't tell | Demoted; "Ask your server" | "Unknown; ask" |

## High-risk dish patterns (must be likely or higher)
Pesto → tree_nuts, milk · satay / pad thai / kung pao → peanuts · tempura / katsu / fried calamari → wheat, egg · Caesar → fish, egg, milk · teriyaki / soy-glazed → soy, wheat · hummus / tahini → sesame · aioli / mayo → egg · bisque → crustacean_shellfish, milk · Thai and Vietnamese curries and salads → fish (fish sauce) · baklava → tree_nuts, wheat · mole → possibly peanuts and tree_nuts and sesame.

## Cross-contact
Fried dishes inherit *possible* for allergens in other fried dishes on the same menu. Bakery items get *possible* for tree_nuts unless stated otherwise.

## Wording
Never "safe", "free from" or "contains no". Always pair a "No X expected" label with "confirm with your server".
