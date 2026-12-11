// Results-screen copy and view rules for red-team condition C5 (crop-ask-rule-review.md, B6).
// Framework-free so the future React components (app/src does not exist yet) import it and cannot drift:
//   - an allergen at level `ask` shows "Unknown: ask your server about {allergen}" (reason + next step + allergen;
//     allergen-safety-advisor ruling 2026-12-11-c5-badge-wording-ruling.md, supersedes "Unknown; ask your server");
//   - a dish whose legibility is `partial` or `unclear` shows the crop note;
//   - every results screen shows the disclaimer.
// Allergen names come only from the fixed ALLERGEN_DISPLAY table below, never from model text.
// The word "safe" must not appear in any string.
import type { AllergenKey, Level } from "../constants.js";
import type { FrozenDish } from "../stage-c/session.js";

export type UiLang = "en" | "es" | "pt-BR";

/**
 * Ship gate per language (C5 ruling). EN is approved. ES and PT-BR badge and crop note still translate the old EN
 * text and MUST NOT ship until Mateo re-translates them and Helen checks the meaning. Disclaimers are approved in all three.
 */
export const RESULT_COPY_APPROVED: Readonly<Record<UiLang, boolean>> = { en: true, es: false, "pt-BR": false };

interface ResultCopy {
  /** `badge.ask` template; `{allergen}` is replaced with the lower-case display name. */
  readonly badgeAsk: string;
  /** Screen-reader text for the ask badge; `{Allergen}` is the capitalized display name. */
  readonly badgeAskA11y: string;
  /** Dish-card note for a `partial` or `unclear` dish. */
  readonly cropNote: string;
  /** `disclaimer.results` (docs/08, ux-flows.md 7.2). */
  readonly disclaimer: string;
}

export const RESULT_COPY: Readonly<Record<UiLang, ResultCopy>> = {
  en: {
    badgeAsk: "Unknown: ask your server about {allergen}",
    badgeAskA11y: "{Allergen}: unknown. Menu Lens can't tell. Ask your server.",
    cropNote:
      "Part of this description is cut off or hard to read, so Menu Lens can't fully check this dish. Retake the photo or ask your server.",
    disclaimer: "Menu Lens estimates ingredients from the menu and typical recipes. Always confirm allergens with restaurant staff.",
  },
  // [Verify] Mateo: ES/PT-BR badge, a11y and crop note below are UNAPPROVED drafts (RESULT_COPY_APPROVED false).
  // Check register (tu/usted), menu/carta, and one PT-BR word for staff (atendente vs equipe). Disclaimers approved by Helen.
  es: {
    badgeAsk: "Desconocido: pregunta al personal del restaurante por {allergen}",
    badgeAskA11y: "{Allergen}: desconocido. Menu Lens no puede saberlo. Pregunta al personal del restaurante.",
    cropNote:
      "Parte de esta descripción está cortada o es difícil de leer, así que Menu Lens no puede revisar bien este plato. Vuelve a tomar la foto o pregunta al personal del restaurante.",
    disclaimer:
      "Menu Lens estima los ingredientes a partir del menú y de recetas típicas. Confirma siempre los alérgenos con el personal del restaurante.",
  },
  "pt-BR": {
    badgeAsk: "Desconhecido: pergunte ao atendente sobre {allergen}",
    badgeAskA11y: "{Allergen}: desconhecido. O Menu Lens não consegue saber. Pergunte ao atendente.",
    cropNote:
      "Parte desta descrição está cortada ou difícil de ler, então o Menu Lens não consegue verificar bem este prato. Tire a foto de novo ou pergunte ao atendente.",
    disclaimer:
      "O Menu Lens estima os ingredientes a partir do cardápio e de receitas típicas. Confirme sempre os alérgenos com a equipe do restaurante.",
  },
};

/** Fixed allergen display names (lower case). ES/PT-BR are drafts: [Verify] Mateo. */
export const ALLERGEN_DISPLAY: Readonly<Record<UiLang, Readonly<Record<AllergenKey, string>>>> = {
  en: {
    milk: "milk",
    egg: "egg",
    fish: "fish",
    crustacean_shellfish: "crustacean shellfish",
    tree_nuts: "tree nuts",
    peanuts: "peanuts",
    wheat: "wheat",
    soy: "soy",
    sesame: "sesame",
    gluten_cereals: "gluten cereals",
    celery: "celery",
    mustard: "mustard",
    lupin: "lupin",
    molluscs: "molluscs",
    sulphites: "sulphites",
  },
  es: {
    milk: "leche",
    egg: "huevo",
    fish: "pescado",
    crustacean_shellfish: "crustáceos",
    tree_nuts: "frutos secos",
    peanuts: "cacahuetes",
    wheat: "trigo",
    soy: "soja",
    sesame: "sésamo",
    gluten_cereals: "cereales con gluten",
    celery: "apio",
    mustard: "mostaza",
    lupin: "altramuces",
    molluscs: "moluscos",
    sulphites: "sulfitos",
  },
  "pt-BR": {
    milk: "leite",
    egg: "ovo",
    fish: "peixe",
    crustacean_shellfish: "crustáceos",
    tree_nuts: "castanhas e nozes",
    peanuts: "amendoim",
    wheat: "trigo",
    soy: "soja",
    sesame: "gergelim",
    gluten_cereals: "cereais com glúten",
    celery: "aipo",
    mustard: "mostarda",
    lupin: "tremoço",
    molluscs: "moluscos",
    sulphites: "sulfitos",
  },
};

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Badge text for the `ask` level, else null (other levels have their own strings). */
export const askBadgeText = (level: Level, key: AllergenKey, lang: UiLang): string | null =>
  level === "ask" ? RESULT_COPY[lang].badgeAsk.replace("{allergen}", ALLERGEN_DISPLAY[lang][key]) : null;

/** Screen-reader text for the `ask` badge, else null. */
export const askBadgeA11y = (level: Level, key: AllergenKey, lang: UiLang): string | null =>
  level === "ask" ? RESULT_COPY[lang].badgeAskA11y.replace("{Allergen}", cap(ALLERGEN_DISPLAY[lang][key])) : null;

/** Crop note for a dish card: shown for `partial` and `unclear` (stage A, C-2, or the C-2T backstop), else null. */
export const cropNoteFor = (dish: FrozenDish, lang: UiLang): string | null =>
  dish.dish.legibility === "partial" || dish.dish.legibility === "unclear" ? RESULT_COPY[lang].cropNote : null;

export const disclaimerText = (lang: UiLang): string => RESULT_COPY[lang].disclaimer;
