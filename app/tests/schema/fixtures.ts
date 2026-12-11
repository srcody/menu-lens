// Hand-made fixtures for schema v1.1 tests. No model output, no paid calls.
import type { Dish, EnrichedDishWire, Menu, Profile, WireAllergens } from "../../shared/schema.js";

export const padThaiDish: Dish = {
  id: "s2-d4",
  name_original: "Pad Thai Goong",
  description_original: "Rice noodles, shrimp, tamarind, crushed peanuts",
  price: 14.5,
  price_text: "$14.50",
  legibility: "clear",
};

export function padThaiAllergens(): WireAllergens {
  return {
    milk: { level: "not_expected", evidence: null },
    egg: { level: "likely", evidence: "egg standard in pad thai" },
    fish: { level: "likely", evidence: "fish sauce standard in Thai noodles" },
    crustacean_shellfish: { level: "stated", evidence: "menu: 'shrimp'" },
    tree_nuts: { level: "not_expected", evidence: null },
    peanuts: { level: "stated", evidence: "menu: 'crushed peanuts'" },
    wheat: { level: "possible", evidence: "some kitchens add soy sauce" },
    soy: { level: "possible", evidence: "some versions use soy sauce or tofu" },
    sesame: { level: "not_expected", evidence: null },
    gluten_cereals: { level: "possible", evidence: "wheat: some kitchens add soy sauce" },
    celery: { level: "not_expected", evidence: null },
    mustard: { level: "not_expected", evidence: null },
    lupin: { level: "not_expected", evidence: null },
    molluscs: { level: "ask", evidence: "oyster sauce used in some versions" },
    sulphites: { level: "not_expected", evidence: "tamarind paste rarely has sulphites" },
  };
}

export function padThaiWire(): EnrichedDishWire {
  return {
    id: "s2-d4",
    name_translated: "Pad Thai with shrimp",
    explanation: "Stir-fried rice noodles with shrimp, egg and tamarind sauce, topped with crushed peanuts.",
    likely_ingredients: [
      { name: "shrimp", source: "stated" },
      { name: "rice noodles", source: "stated" },
      { name: "fish sauce", source: "typical" },
      { name: "peanuts", source: "stated" },
    ],
    allergens: padThaiAllergens(),
    diets: {
      vegetarian: "no", vegan: "no", pescatarian: "yes", gluten_free: "unclear",
      dairy_free: "yes", halal: "unclear", kosher_style: "no",
    },
    diet_notes: "Contains shrimp; fish sauce.",
    calories: { min: 600, max: 900, basis: "estimate" },
    spice_level: 1,
    deep_fried: "no",
    menu_claims: [],
  };
}

export function sampleMenu(): Menu {
  return {
    schema_version: "1.1",
    status: "ok",
    status_reason: null,
    menu_language: "en",
    cuisine_guess: ["thai"],
    currency: "USD",
    menu_allergen_notices: ["Kitchen uses peanuts"],
    sections: [
      { id: "s1", name_original: "Starters", dishes: [
        { id: "s1-d1", name_original: "Spring Rolls", description_original: null, price: 6, price_text: "$6", legibility: "clear" },
      ] },
      { id: "s2", name_original: "Noodles", dishes: [
        { id: "s2-d1", name_original: "Chef's Special", description_original: null, price: null, price_text: "MP", legibility: "partial" },
        { ...padThaiDish },
      ] },
    ],
  };
}

export function sampleProfile(): Profile {
  return {
    allergens: ["peanuts", "molluscs"],
    diets: ["pescatarian"],
    language: "es",
    budget_max: 20,
    likes: ["noodles"],
    dislikes: ["cilantro"],
    eu_mode: false,
  };
}
