---
name: menu-data-schema
description: "The canonical Menu Lens data contract: the Menu, Dish, EnrichedDish, AllergenFlag and Profile JSON shapes and allergen keys shared by prompts, functions, the frontend and evals. Use whenever data crosses a boundary."
metadata:
  used_by: [ai-safety-red-team, ai-pipeline-architect, ai-evaluation-engineer, translation-localization-specialist, cuisine-culinary-expert, allergen-safety-advisor, nutrition-dietitian, frontend-engineer, backend-engineer, qa-test-engineer]
---

# Menu data schema (v1.1)

Schema v1.1 approved by the owner (OD-7, 2026-12-10); details in `docs/work/spec/ai-pipeline-design.md` §4.A–4.B. One source of truth. The TypeScript types live in `app/shared/schema.ts`; the JSON Schema for structured outputs is generated from them. Any change bumps `schema_version` and needs an eval run.

```ts
type AllergenKey =                       // US 9
  | "milk" | "egg" | "fish" | "crustacean_shellfish" | "tree_nuts"
  | "peanuts" | "wheat" | "soy" | "sesame"
  // EU additions: always enriched too (OD-4); EU mode only changes profile suggestions
  | "gluten_cereals" | "celery" | "mustard" | "lupin" | "molluscs" | "sulphites";

type Level = "stated" | "likely" | "possible" | "not_expected" | "ask";
type Fit = "yes" | "no" | "unclear";

interface Menu {                         // stage A output
  schema_version: "1.1";
  status: "ok" | "needs_retake" | "not_a_menu";
  status_reason: string | null;
  menu_language: string;                 // BCP-47, e.g. "es", "th"
  cuisine_guess: string[];               // e.g. ["thai"]
  currency: string | null;               // ISO 4217
  menu_allergen_notices: string[];       // v1.1, replaces menu_notes: printed allergen notices, verbatim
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

interface AllergenFlag { allergen: AllergenKey; level: Level; evidence: string | null; } // null only for not_expected

// Stage B wire format: keyed object, all 15 keys `required` in the JSON Schema; code converts to AllergenFlag[]
type WireAllergens = Record<AllergenKey, { level: Level; evidence: string | null }>;

interface EnrichedDish extends Dish {    // stage B output, one per dish
  name_translated: string;               // in the user's language
  explanation: string;                   // 1–2 sentences, user's language
  likely_ingredients: { name: string; source: "stated" | "typical" }[];
  allergens: AllergenFlag[];             // all 15 keys, always, no omissions
  diets: {
    vegetarian: Fit; vegan: Fit; pescatarian: Fit; gluten_free: Fit;
    dairy_free: Fit; halal: Fit; kosher_style: Fit;
  };
  diet_notes: string | null;
  calories: { min: number; max: number; basis: "stated" | "estimate" } | null;
  spice_level: 0 | 1 | 2 | 3 | null;
  deep_fried: "yes" | "no" | "unclear";  // v1.1, feeds fryer rules C-5/C-5F
  menu_claims: string[];                 // v1.1, printed free-from claims, verbatim; never lower a level
  analysis_failed?: boolean;             // set by stage C code only (C-3 fail-safe)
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
- Every enriched dish lists **all 15** allergen keys, whatever the profile or EU mode (OD-4). A missing key is a schema error, coerced to `ask`, never "not expected".
- `evidence` is required (non-empty, ≤ 120 chars) for stated, likely, possible **and ask**; for `ask` it says why. It may be null only for `not_expected`.
- Menu claims and notices never lower a level.
- IDs never change between stages, so the UI and the evals can join on them.
- Check structured-output JSON Schema support (for example, unions and enums) against current Claude docs [Verify] and flatten if needed.
