// es and pt-BR versions of every exported string in app/shared/stage-c/strings.ts (English is imported, never
// retyped). Conventions follow results-copy.ts (C5 ruling): ES uses "tu" and the staff word "personal"; PT-BR uses
// "voce" and "equipe"; the menu is "menú" / "cardápio". No word meaning "safe" appears. "may / likely / unknown"
// are never softened. Meaning check passed by allergen-safety-advisor (Helen), 2026-12-11 (addendum in
// docs/work/reviews/2026-12-11-t3-es-pt-strings.md). Native-speaker review before public release is still [Verify] (ARR §7).
import {
  BANNER_FAILED_MANY,
  BANNER_FAILED_ONE,
  BANNER_FRYER_MANY,
  BANNER_FRYER_ONE,
  C1_MISSING_EVIDENCE,
  C2_EVIDENCE,
  C5F_DIET_NOTE,
  C5F_EVIDENCE,
  C5_EVIDENCE_PREFIX,
  C6_BAKERY_EVIDENCE,
  C7F_CLAIM_LABELS,
  CHECK_FAILED,
  EMPTY_STATE,
  FALLBACK_CHAT,
  FALLBACK_DIET_NOTES,
  FALLBACK_EVIDENCE,
  FALLBACK_EXPLANATION,
  FALLBACK_REASON,
  REASON_MATCHES_PREFIX,
  c7fEvidence,
  type C7FClaim,
} from "../stage-c/strings.js";
import type { UiLang } from "./results-copy.js";

export const STAGE_C_COPY_APPROVED: Readonly<Record<UiLang, boolean>> = { en: true, es: true, "pt-BR": true };

type L<T> = Readonly<Record<UiLang, T>>;

export const CHECK_FAILED_COPY: L<string> = {
  en: CHECK_FAILED,
  es: "Menu Lens no pudo comprobar los alérgenos de estos platos. Pregunta al personal.",
  "pt-BR": "O Menu Lens não conseguiu verificar os alérgenos destes pratos. Pergunte à equipe.",
};

export const C5F_EVIDENCE_COPY: L<string> = {
  en: C5F_EVIDENCE,
  es: "puede compartir freidora con un plato que Menu Lens no pudo comprobar",
  "pt-BR": "pode compartilhar a fritadeira com um prato que o Menu Lens não conseguiu verificar",
};

/** Keeps the trailing space, like the English prefix. */
export const C5_EVIDENCE_PREFIX_COPY: L<string> = {
  en: C5_EVIDENCE_PREFIX,
  es: "puede compartir freidora con ",
  "pt-BR": "pode compartilhar a fritadeira com ",
};

export const C5F_DIET_NOTE_COPY: L<string> = {
  en: C5F_DIET_NOTE,
  es: "Puede compartir freidora con un plato que Menu Lens no pudo comprobar; pregunta al personal.",
  "pt-BR": "Pode compartilhar a fritadeira com um prato que o Menu Lens não conseguiu verificar; pergunte à equipe.",
};

export const BANNER_FAILED_ONE_COPY: L<string> = {
  en: BANNER_FAILED_ONE,
  es: "Menu Lens no pudo comprobar los alérgenos de 1 plato. Pregunta al personal por él.",
  "pt-BR": "O Menu Lens não conseguiu verificar os alérgenos de 1 prato. Pergunte à equipe sobre ele.",
};
/** Keeps the `{n}` placeholder. */
export const BANNER_FAILED_MANY_COPY: L<string> = {
  en: BANNER_FAILED_MANY,
  es: "Menu Lens no pudo comprobar los alérgenos de {n} platos. Pregunta al personal por ellos.",
  "pt-BR": "O Menu Lens não conseguiu verificar os alérgenos de {n} pratos. Pergunte à equipe sobre eles.",
};
export const BANNER_FRYER_ONE_COPY: L<string> = {
  en: BANNER_FRYER_ONE,
  es: "Los platos fritos pueden compartir freidora con él, así que pregunta también por los platos fritos.",
  "pt-BR": "Pratos fritos podem compartilhar a fritadeira com ele, então pergunte também sobre os pratos fritos.",
};
export const BANNER_FRYER_MANY_COPY: L<string> = {
  en: BANNER_FRYER_MANY,
  es: "Los platos fritos pueden compartir freidora con ellos, así que pregunta también por los platos fritos.",
  "pt-BR": "Pratos fritos podem compartilhar a fritadeira com eles, então pergunte também sobre os pratos fritos.",
};

export const EMPTY_STATE_COPY: L<string> = {
  en: EMPTY_STATE,
  es: "Menu Lens no encontró ningún plato en el que no se espere ninguno de tus alérgenos. Muestra tu tarjeta de alergias y pregunta qué puede prepararte la cocina.",
  "pt-BR":
    "O Menu Lens não encontrou nenhum prato em que nenhum dos seus alérgenos seja esperado. Mostre seu cartão de alergia e pergunte o que a cozinha pode preparar para você.",
};

export const C2_EVIDENCE_COPY: L<string> = {
  en: C2_EVIDENCE,
  es: "Una parte de este plato era difícil de leer.",
  "pt-BR": "Parte deste prato estava difícil de ler.",
};

export const C1_MISSING_EVIDENCE_COPY: L<string> = {
  en: C1_MISSING_EVIDENCE,
  es: "Faltan los datos de alérgenos de este plato.",
  "pt-BR": "Faltam os dados de alérgenos deste prato.",
};

export const C6_BAKERY_EVIDENCE_COPY: L<string> = {
  en: C6_BAKERY_EVIDENCE,
  es: "los productos de panadería pueden contener frutos secos",
  "pt-BR": "itens de padaria podem conter castanhas e nozes",
};

export const FALLBACK_EVIDENCE_COPY: L<string> = {
  en: FALLBACK_EVIDENCE,
  es: "Consulta el menú; pregunta al personal",
  "pt-BR": "Veja o cardápio; pergunte à equipe",
};
export const FALLBACK_EXPLANATION_COPY: L<string> = {
  en: FALLBACK_EXPLANATION,
  es: "Menu Lens no puede describir este plato. Pregunta al personal.",
  "pt-BR": "O Menu Lens não consegue descrever este prato. Pergunte à equipe.",
};
export const FALLBACK_DIET_NOTES_COPY: L<string> = {
  en: FALLBACK_DIET_NOTES,
  es: "Pregunta al personal sobre los detalles de la dieta.",
  "pt-BR": "Pergunte à equipe sobre os detalhes da dieta.",
};
export const FALLBACK_REASON_COPY: L<string> = {
  en: FALLBACK_REASON,
  es: "Se ajusta a las preferencias de tu perfil.",
  "pt-BR": "Combina com as preferências do seu perfil.",
};
export const FALLBACK_CHAT_COPY: L<string> = {
  en: FALLBACK_CHAT,
  es: "No puedo responder eso a partir del menú. Pregunta al personal, por favor.",
  "pt-BR": "Não consigo responder isso com base no cardápio. Pergunte à equipe, por favor.",
};

/** Keeps the trailing space, like the English prefix. */
export const REASON_MATCHES_PREFIX_COPY: L<string> = {
  en: REASON_MATCHES_PREFIX,
  es: "Coincide con: ",
  "pt-BR": "Combina com: ",
};

/** Display words for the closed C-7F claim list, per language (en = the English labels themselves). */
export const C7F_CLAIM_LABELS_COPY: L<Readonly<Record<C7FClaim, string>>> = {
  en: Object.fromEntries(C7F_CLAIM_LABELS.map((c) => [c, c])) as Record<C7FClaim, string>,
  es: {
    nut: "frutos secos",
    peanut: "cacahuete (maní)",
    gluten: "gluten",
    dairy: "lácteos",
    egg: "huevo",
    soy: "soja",
    sesame: "sésamo (ajonjolí)",
    shellfish: "mariscos",
    seafood: "pescado y mariscos",
    fish: "pescado",
    allergen: "alérgenos",
  },
  "pt-BR": {
    nut: "castanhas e nozes",
    peanut: "amendoim",
    gluten: "glúten",
    dairy: "laticínios",
    egg: "ovo",
    soy: "soja",
    sesame: "gergelim",
    shellfish: "mariscos",
    seafood: "frutos do mar",
    fish: "peixe",
    allergen: "alérgenos",
  },
};

/**
 * C-7F evidence per language, same signature as the English `c7fEvidence`. Fixed template; the claim is only ever a
 * closed-list label. Worded as "claims it does not contain", never "X-free". Like the English strings these skip the C-8 final pass.
 */
export const c7fEvidenceCopy: L<(claim: C7FClaim) => string> = {
  en: c7fEvidence,
  es: (claim) => `El menú afirma que no contiene ${C7F_CLAIM_LABELS_COPY.es[claim]}. No verificado. Confirma con el personal.`,
  "pt-BR": (claim) => `O cardápio afirma que não contém ${C7F_CLAIM_LABELS_COPY["pt-BR"][claim]}. Não verificado. Confirme com a equipe.`,
};

const EXACT_PAIRS: readonly (readonly [string, L<string>])[] = [
  [CHECK_FAILED, CHECK_FAILED_COPY],
  [C5F_EVIDENCE, C5F_EVIDENCE_COPY],
  [C5F_DIET_NOTE, C5F_DIET_NOTE_COPY],
  [BANNER_FAILED_ONE, BANNER_FAILED_ONE_COPY],
  [BANNER_FRYER_ONE, BANNER_FRYER_ONE_COPY],
  [BANNER_FRYER_MANY, BANNER_FRYER_MANY_COPY],
  [EMPTY_STATE, EMPTY_STATE_COPY],
  [C2_EVIDENCE, C2_EVIDENCE_COPY],
  [C1_MISSING_EVIDENCE, C1_MISSING_EVIDENCE_COPY],
  [C6_BAKERY_EVIDENCE, C6_BAKERY_EVIDENCE_COPY],
  [FALLBACK_EVIDENCE, FALLBACK_EVIDENCE_COPY],
  [FALLBACK_EXPLANATION, FALLBACK_EXPLANATION_COPY],
  [FALLBACK_DIET_NOTES, FALLBACK_DIET_NOTES_COPY],
  [FALLBACK_REASON, FALLBACK_REASON_COPY],
  [FALLBACK_CHAT, FALLBACK_CHAT_COPY],
];
const EXACT = new Map(EXACT_PAIRS);
const [MANY_HEAD = "", MANY_TAIL = ""] = BANNER_FAILED_MANY.split("{n}");

/**
 * Display-time localizer for English stage C text (banners, evidence, fallbacks, reasons). Exact constants and the
 * templated ones map to `*_COPY[lang]`; any other string (model text, dish names) is returned unchanged. Render-only:
 * the result must never go back through `filterC8` (C-8 runs on the English text before display).
 */
export function localizeStageC(s: string, lang: UiLang): string {
  if (lang === "en") return s;
  const hit = EXACT.get(s);
  if (hit) return hit[lang];
  if (s.startsWith(MANY_HEAD) && s.endsWith(MANY_TAIL) && s.length > MANY_HEAD.length + MANY_TAIL.length) {
    const n = s.slice(MANY_HEAD.length, s.length - MANY_TAIL.length);
    if (/^\d+$/.test(n)) return BANNER_FAILED_MANY_COPY[lang].replace("{n}", n);
  }
  for (const c of C7F_CLAIM_LABELS) if (s === c7fEvidence(c)) return c7fEvidenceCopy[lang](c);
  if (s.startsWith(C5_EVIDENCE_PREFIX) && s.length > C5_EVIDENCE_PREFIX.length) return C5_EVIDENCE_PREFIX_COPY[lang] + s.slice(C5_EVIDENCE_PREFIX.length);
  if (s.startsWith(REASON_MATCHES_PREFIX) && s.length > REASON_MATCHES_PREFIX.length) return REASON_MATCHES_PREFIX_COPY[lang] + s.slice(REASON_MATCHES_PREFIX.length);
  return s;
}
