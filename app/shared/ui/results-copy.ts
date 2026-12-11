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
 * Ship gate per language (C5 ruling and its ES/PT-BR addendum). All three approved by allergen-safety-advisor on
 * 2026-12-11 with the tree_nuts display amendments. Any change to these strings needs a new meaning check.
 */
export const RESULT_COPY_APPROVED: Readonly<Record<UiLang, boolean>> = { en: true, es: true, "pt-BR": true };

interface ResultCopy {
  /** `badge.ask` template; `{allergen}` is replaced with the lower-case display name. */
  readonly badgeAsk: string;
  /** Tap-detail for the ask badge (`badge.detail.ask`), also the tail of its accessible name (C3 ruling). */
  readonly detailAsk: string;
  /** Dish-card note for a `partial` or `unclear` dish. */
  readonly cropNote: string;
  /** `disclaimer.results` (docs/08, ux-flows.md 7.2). */
  readonly disclaimer: string;
}

export const RESULT_COPY: Readonly<Record<UiLang, ResultCopy>> = {
  en: {
    badgeAsk: "Unknown: ask your server about {allergen}",
    detailAsk: "Menu Lens can't tell from this menu. Ask your server.",
    cropNote:
      "Part of this description is cut off or hard to read, so Menu Lens can't fully check this dish. Retake the photo or ask your server.",
    disclaimer: "Menu Lens estimates ingredients from the menu and typical recipes. Always confirm allergens with restaurant staff.",
  },
  // ES/PT-BR re-translated from the final EN (C5 ruling) and awaiting Helen's meaning check (RESULT_COPY_APPROVED false).
  // Register: ES uses "tu" for UI text (ux-flows.md 7.2; usted is for the server card only); PT-BR uses "voce".
  // Staff word: ES "personal", PT-BR "equipe" (badge, a11y, crop note and disclaimer).
  es: {
    badgeAsk: "Desconocido: pregunta al personal sobre {allergen}",
    detailAsk: "Menu Lens no puede saberlo a partir de este menú. Pregunta al personal.",
    cropNote:
      "Parte de esta descripción está cortada o es difícil de leer, así que Menu Lens no puede comprobar este plato por completo. Vuelve a tomar la foto o pregunta al personal.",
    disclaimer:
      "Menu Lens estima los ingredientes a partir del menú y de recetas típicas. Confirma siempre los alérgenos con el personal del restaurante.",
  },
  "pt-BR": {
    badgeAsk: "Desconhecido: pergunte à equipe sobre {allergen}",
    detailAsk: "O Menu Lens não consegue saber a partir deste cardápio. Pergunte à equipe.",
    cropNote:
      "Parte desta descrição está cortada ou difícil de ler, então o Menu Lens não consegue verificar este prato por completo. Tire a foto de novo ou pergunte à equipe.",
    disclaimer:
      "O Menu Lens estima os ingredientes a partir do cardápio e de receitas típicas. Confirme sempre os alérgenos com a equipe do restaurante.",
  },
};

/** Fixed allergen display names (lower case). ES gives both regional words where they differ (Spain / Latin America). */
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
    tree_nuts: "frutos secos (nueces, almendras…)",
    peanuts: "cacahuete (maní)",
    wheat: "trigo",
    soy: "soja",
    sesame: "sésamo (ajonjolí)",
    gluten_cereals: "cereales con gluten",
    celery: "apio",
    mustard: "mostaza",
    lupin: "altramuz (lupino)",
    molluscs: "moluscos",
    sulphites: "sulfitos",
  },
  "pt-BR": {
    milk: "leite",
    egg: "ovo",
    fish: "peixe",
    crustacean_shellfish: "crustáceos",
    tree_nuts: "castanhas e nozes (amêndoa, avelã…)",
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

/** Badge text for the `ask` level, else null (other levels have their own strings). */
export const askBadgeText = (level: Level, key: AllergenKey, lang: UiLang): string | null =>
  level === "ask" ? RESULT_COPY[lang].badgeAsk.replace("{allergen}", ALLERGEN_DISPLAY[lang][key]) : null;

/** Join rule (C3 ruling): ". " after the visible text, or one space if it already ends in punctuation such as "…". */
export const joinA11y = (visible: string, rest: string): string => (/[.…!?]$/u.test(visible) ? `${visible} ${rest}` : `${visible}. ${rest}`);

/** Accessible name for the `ask` badge, else null. Starts with the visible text (C3 ruling 2026-12-11). */
export const askBadgeA11y = (level: Level, key: AllergenKey, lang: UiLang): string | null =>
  level === "ask" ? joinA11y(askBadgeText(level, key, lang) as string, RESULT_COPY[lang].detailAsk) : null;

/** Crop note for a dish card: shown for `partial` and `unclear` (stage A, C-2, or the C-2T backstop), else null. */
export const cropNoteFor = (dish: FrozenDish, lang: UiLang): string | null =>
  dish.dish.legibility === "partial" || dish.dish.legibility === "unclear" ? RESULT_COPY[lang].cropNote : null;

export const disclaimerText = (lang: UiLang): string => RESULT_COPY[lang].disclaimer;
