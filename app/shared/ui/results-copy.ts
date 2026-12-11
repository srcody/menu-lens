// Results-screen copy and view rules for red-team condition C5 (crop-ask-rule-review.md, B6).
// Framework-free so the future React components (app/src does not exist yet) import it and cannot drift:
//   - an allergen at level `ask` shows the badge text "Unknown; ask your server" (a reason, not just "Ask");
//   - a dish whose legibility is `partial` or `unclear` shows the crop note;
//   - every results screen shows the disclaimer.
// EN wording is exact (red team C5; ask-recall-ruling.md). The word "safe" must not appear in any string.
import type { Level } from "../constants.js";
import type { FrozenDish } from "../stage-c/session.js";

export type UiLang = "en" | "es" | "pt-BR";

interface ResultCopy {
  /** Text of the `ask` badge. Must carry the reason and the next step. */
  readonly badgeAsk: string;
  /** Dish-card note for a `partial` or `unclear` dish. */
  readonly cropNote: string;
  /** `disclaimer.results` (docs/08, ux-flows.md 7.2). */
  readonly disclaimer: string;
}

export const RESULT_COPY: Readonly<Record<UiLang, ResultCopy>> = {
  en: {
    badgeAsk: "Unknown; ask your server",
    cropNote: "Part of this description was cut off. Retake the photo or ask your server.",
    disclaimer: "Menu Lens estimates ingredients from the menu and typical recipes. Always confirm allergens with restaurant staff.",
  },
  // [Verify] Mateo: ES and PT-BR wording below was written by qa-test-engineer, not a translator. Check register and
  // the regional word for "server" (camarero/mesero; garcom/atendente). [Verify] Helen for the disclaimer translations.
  es: {
    badgeAsk: "Desconocido; pregunta al personal del restaurante",
    cropNote: "Parte de esta descripción está cortada. Vuelve a tomar la foto o pregunta al personal del restaurante.",
    disclaimer:
      "Menu Lens estima los ingredientes a partir del menú y de recetas típicas. Confirma siempre los alérgenos con el personal del restaurante.",
  },
  "pt-BR": {
    badgeAsk: "Desconhecido; pergunte ao atendente",
    cropNote: "Parte desta descrição foi cortada. Tire a foto de novo ou pergunte ao atendente.",
    disclaimer:
      "O Menu Lens estima os ingredientes a partir do cardápio e de receitas típicas. Confirme sempre os alérgenos com a equipe do restaurante.",
  },
};

/** Badge text for the `ask` level, else null (other levels have their own strings). */
export const askBadgeText = (level: Level, lang: UiLang): string | null => (level === "ask" ? RESULT_COPY[lang].badgeAsk : null);

/** Crop note for a dish card: shown for `partial` and `unclear` (stage A, C-2, or the C-2T backstop), else null. */
export const cropNoteFor = (dish: FrozenDish, lang: UiLang): string | null =>
  dish.dish.legibility === "partial" || dish.dish.legibility === "unclear" ? RESULT_COPY[lang].cropNote : null;

export const disclaimerText = (lang: UiLang): string => RESULT_COPY[lang].disclaimer;
