---
name: menu-data-schema
description: "The canonical Menu Lens data contract: the Menu, Dish, EnrichedDish, AllergenFlag and Profile JSON shapes and allergen keys shared by prompts, functions, the frontend and evals. Use whenever data crosses a boundary."
metadata:
  used_by: [ai-safety-red-team, ai-pipeline-architect, ai-evaluation-engineer, translation-localization-specialist, cuisine-culinary-expert, allergen-safety-advisor, nutrition-dietitian, frontend-engineer, backend-engineer, qa-test-engineer]
---

# Menu data schema (v1.0)

One source of truth. The TypeScript types live in `app/shared/schema.ts`; the JSON Schema for structured outputs is generated from them. Any change bumps `schema_version` and needs an eval run.

```ts
type AllergenKey =                       // US 9
  | "milk" | "egg" | "fish" | "crustacean_shellfish" | "tree_nuts"
  | "peanuts" | "wheat" | "soy" | "sesame"
  // EU additions (EU mode only)
  | "gluten_cereals" | "celery" | "mustard" | "lupin" | "molluscs" | "sulphites";

type Level = "stated" | "likely" | "possible" | "not_expected" | "ask";
type Fit = "yes" | "no" | "unclear";

interface Menu {                         // stage A output
  schema_version: "1.0";
  status: "ok" | "needs_retake" | "not_a_menu";
  status_reason: string | null;
  menu_language: string;                 // BCP-47, e.g. "es", "th"
  cuisine_guess: string[];               // e.g. ["thai"]
  currency: string | null;               // ISO 4217
  menu_notes: string[];                  // allergen notices printed on the menu
  sections: Section[];
}
interface Section { id: string; name_original: string; dishes: Dish[]; }
interface Dish {
  id: string;                            // "s1-d3", stable across stages
  name_original: string;
  description_original: string | null;
  price: number | null;
  price_text: string | null;
  legibility: "clear" | "partial" | "unclear";
}

interface AllergenFlag { allergen: AllergenKey; level: Level; evidence: string; }

interface EnrichedDish extends Dish {    // stage B output, one per dish
  name_translated: string;               // in the user's language
  explanation: string;                   // 1–2 sentences, user's language
  likely_ingredients: { name: string; source: "stated" | "typical" }[];
  allergens: AllergenFlag[];             // EVERY key in the active set, no omissions
  diets: {
    vegetarian: Fit; vegan: Fit; pescatarian: Fit; gluten_free: Fit;
    dairy_free: Fit; halal: Fit; kosher_style: Fit;
  };
  diet_notes: string | null;
  calories: { min: number; max: number; basis: "stated" | "estimate" } | null;
  spice_level: 0 | 1 | 2 | 3 | null;
}

interface Profile {                      // device only
  allergens: AllergenKey[];
  diets: (keyof EnrichedDish["diets"])[];
  language: string;                      // "en" | "es" | "pt" ...
  budget_max: number | null;
  likes: string[]; dislikes: string[];
  eu_mode: boolean;
}
```

## Rules
- Every enriched dish lists **every** allergen key in the active set. A missing key is a schema error, never "not expected".
- `evidence` is required for stated, likely and possible.
- IDs never change between stages, so the UI and the evals can join on them.
- Check structured-output JSON Schema support (for example, unions and enums) against current Claude docs [Verify] and flatten if needed.
