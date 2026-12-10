# 01. Product vision

## The problem
Ordering from an unfamiliar menu is hard and, for some people, dangerous:
- **Language.** Travelers, immigrants and international students face menus they can't read. Word-for-word translation fails on dish names ("ropa vieja" is shredded beef stew, not "old clothes").
- **Allergies and diets.** Menus rarely list every ingredient. A person with a peanut, sesame or shellfish allergy, celiac disease, or a religious diet has to guess what's inside a dish or question the server item by item.
- **Choice overload.** Long menus, unknown cuisines and no calorie or price context make it hard to pick something you'll enjoy within your budget.

US federal allergen-labeling law covers packaged foods, not restaurant menu items, so restaurant menus are not required to list allergens **[Verify]** (FDA, FALCPA scope: https://www.fda.gov/food/food-labeling-nutrition/food-allergies). Chain restaurants with 20 or more locations must post calories, but most independent restaurants don't **[Verify]** (FDA menu labeling rule: https://www.fda.gov/food/food-labeling-nutrition/menu-labeling-requirements).

## The product
**Menu Lens** is an AI web app. You point your phone at any menu and get:
1. **Every dish read and explained** in your language, with what it actually is.
2. **Allergen and diet flags** for your profile, each with a confidence level: *Stated on menu*, *Likely*, *Possible*, or *Ask your server*.
3. **Calorie and price context**, as ranges rather than false precision.
4. **Top picks for you**, ranked against your allergies, diet, budget and taste, with a one-line reason for each.
5. **Ask the menu:** a chat about this menu ("what's the least spicy dish without shellfish?").
6. **Server card:** a short card in the restaurant's language listing your allergies, to show staff.

## Value proposition
"Snap any menu. Know what's safe, what it is, and what to order, in seconds."

## MVP scope (must have)
| # | Feature | Why it's in the MVP |
|---|---|---|
| M1 | Camera capture or photo upload of 1–3 menu pages | Core input |
| M2 | Structured extraction of sections, dishes, descriptions and prices | Everything else depends on it |
| M3 | Dish explanation and translation into the user's language | Main value for travelers |
| M4 | Allergen flags (US 9; EU 14 optional) with confidence levels | Main value for allergy users; safety-critical |
| M5 | Diet fit (vegetarian, vegan, pescatarian, gluten-free, halal, kosher-style, dairy-free) | Broad audience |
| M6 | Personal profile kept on the device (allergies, diets, language, budget) | Personalization without accounts |
| M7 | Ranked top picks with reasons | The "what should I order" answer |
| M8 | Server card in the menu's language | Turns uncertainty into a safe action |
| M9 | Safety disclaimer and "Ask your server" on every uncertain flag | Non-negotiable safety rule |

## Should have (if time allows)
- S1 Calorie ranges per dish.
- S2 Ask-the-menu chat.
- S3 Scan history kept on the device.
- S4 Installable PWA with offline viewing of past scans.

## Non-goals (for the final project)
- No user accounts, payments or restaurant-side features.
- No medical claims. Menu Lens never says a dish is "safe"; it says what is stated, what is likely and what to ask.
- No native iOS or Android app. A PWA covers the demo.
- No storing menu photos on the server.

## Success metrics
| Metric | Target for the demo | Owner |
|---|---|---|
| Dish extraction recall on the gold set | ≥ 95% of dishes found **[Estimate]** | ai-evaluation-engineer |
| Allergen recall (flags a present allergen) | ≥ 98% on the gold set; zero "stated free" errors **[Estimate]** | allergen-safety-advisor |
| Time from photo to first results | ≤ 15 s p50, ≤ 30 s p90 **[Estimate]** | backend-engineer |
| Cost per scan | ≤ $0.20 **[Estimate]** (see `04-ai-pipeline.md`), measured from `usage` | ai-pipeline-architect |
| Task success in 5 usability tests | 5 of 5 users find a suitable dish unaided | ux-designer |

Targets are starting points. The product-manager confirms them in the PRD.
