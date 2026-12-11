// Stage E server card, built entirely on the device from a FIXED template and a FIXED glossary (ARR §4.3;
// PD S.6). No model call, no dish names, no "safe" wording. Lists every profile allergen and always carries
// the cross-contact line.
//
// REVIEW STATUS: the English master is ARR §4.3 (exact). es/pt-BR: translation-localization-specialist revised,
// allergen-safety-advisor approved the allergen meaning on 2026-12-11 (docs/work/reviews/2026-12-11-t3-es-pt-strings.md).
// `CARD_REVIEWED` must flip to true only after a human native speaker also signs off. It is still pending.
// Register: the card is shown to restaurant staff, so ES uses "usted" and PT-BR the polite form.
import type { AllergenKey } from "../../shared/constants";

export type CardLang = "en" | "es" | "pt-BR";
export const CARD_LANGS: readonly CardLang[] = ["en", "es", "pt-BR"];
export const CARD_REVIEWED: Readonly<Record<CardLang, boolean>> = { en: true, es: false, "pt-BR": false };

export const CARD_LANG_LABEL: Readonly<Record<CardLang, string>> = { en: "English", es: "Español", "pt-BR": "Português (Brasil)" };

interface Template {
  /** Line 1. */
  readonly intro: string;
  /** Line 2 label, followed by the allergen list. */
  readonly cannotEat: string;
  /** Line 3. */
  readonly small: string;
  /** Line 4. */
  readonly ask: string;
  /** Line 5: the cross-contact line (R5). Always present. */
  readonly crossContact: string;
  /** Line 6. */
  readonly thanks: string;
}

const TEMPLATE: Readonly<Record<CardLang, Template>> = {
  en: {
    intro: "I have a serious food allergy.",
    cannotEat: "I cannot eat:",
    small: "Even a small amount can make me very ill.",
    ask: "Please tell me which dishes contain these, including in sauces, oils, stocks, dressings and garnishes.",
    crossContact: "Please also tell me if food is cooked in shared fryers, pans or on shared surfaces.",
    thanks: "Thank you very much for your help.",
  },
  es: {
    intro: "Tengo una alergia alimentaria grave.",
    cannotEat: "No puedo comer:",
    small: "Incluso una cantidad pequeña puede causarme una reacción alérgica grave.",
    ask: "Por favor, dígame qué platos contienen estos alimentos, también en salsas, aceites, caldos, aderezos (aliños) y adornos.",
    crossContact: "Por favor, dígame también si la comida se cocina en freidoras o sartenes compartidas, o sobre superficies compartidas.",
    thanks: "Muchas gracias por su ayuda.",
  },
  "pt-BR": {
    intro: "Tenho uma alergia alimentar grave.",
    cannotEat: "Não posso comer:",
    small: "Mesmo uma pequena quantidade pode me causar uma reação alérgica grave.",
    ask: "Por favor, me diga quais pratos contêm esses alimentos, inclusive em molhos, óleos, caldos, molhos de salada e enfeites.",
    crossContact: "Por favor, me diga também se a comida é preparada em fritadeiras, panelas ou frigideiras compartilhadas, ou em superfícies compartilhadas.",
    thanks: "Agradeço muito pela sua ajuda.",
  },
};

/** Fixed glossary: allergen name plus 2 to 3 plain examples, per language. Never model text. */
export const CARD_GLOSSARY: Readonly<Record<CardLang, Readonly<Record<AllergenKey, string>>>> = {
  en: {
    milk: "milk (cheese, butter, cream)",
    egg: "egg (mayonnaise, egg white, egg yolk)",
    fish: "fish (anchovies, tuna, fish sauce)",
    crustacean_shellfish: "crustacean shellfish (shrimp, crab, lobster)",
    tree_nuts: "tree nuts (almonds, walnuts, cashews)",
    peanuts: "peanuts (peanut oil, peanut sauce, peanut butter)",
    wheat: "wheat (flour, bread, pasta)",
    soy: "soy (soy sauce, tofu, soy milk)",
    sesame: "sesame (sesame seeds, tahini, sesame oil)",
    gluten_cereals: "cereals with gluten (wheat, rye, barley)",
    celery: "celery (celery stalks, celeriac, celery salt)",
    mustard: "mustard (mustard seeds, prepared mustard, mustard sauce)",
    lupin: "lupin (lupin flour, lupin seeds)",
    molluscs: "molluscs (mussels, clams, oysters)",
    sulphites: "sulphites (wine, dried fruit, sulphur dioxide)",
  },
  es: {
    milk: "leche (queso, mantequilla, nata o crema de leche)",
    egg: "huevo (mayonesa, clara, yema)",
    fish: "pescado (anchoas, atún, salsa de pescado)",
    crustacean_shellfish: "crustáceos (gambas o camarones, cangrejo, langosta)",
    tree_nuts: "frutos secos de cáscara (almendras, nueces, avellanas)",
    peanuts: "cacahuete, cacahuate o maní (aceite de cacahuete, salsa de cacahuete, mantequilla de cacahuete)",
    wheat: "trigo (harina, pan, pasta)",
    soy: "soja o soya (salsa de soja, tofu, leche de soja)",
    sesame: "sésamo o ajonjolí (semillas de sésamo, tahini, aceite de sésamo)",
    gluten_cereals: "cereales con gluten (trigo, centeno, cebada)",
    celery: "apio (tallos de apio, apio nabo, sal de apio)",
    mustard: "mostaza (semillas de mostaza, mostaza preparada, salsa de mostaza)",
    lupin: "altramuz o lupino (harina de altramuz, semillas de altramuz)",
    molluscs: "moluscos (mejillones, almejas, ostras)",
    sulphites: "sulfitos (vino, frutas deshidratadas, dióxido de azufre)",
  },
  "pt-BR": {
    milk: "leite (queijo, manteiga, creme de leite)",
    egg: "ovo (maionese, clara, gema)",
    fish: "peixe (anchovas, atum, molho de peixe)",
    crustacean_shellfish: "crustáceos (camarão, caranguejo, lagosta)",
    tree_nuts: "castanhas e nozes (amêndoas, nozes, castanha-de-caju)",
    peanuts: "amendoim (óleo de amendoim, molho de amendoim, pasta de amendoim)",
    wheat: "trigo (farinha, pão, massa)",
    soy: "soja (molho de soja, tofu, leite de soja)",
    sesame: "gergelim (sementes de gergelim, tahine, óleo de gergelim)",
    gluten_cereals: "cereais com glúten (trigo, centeio, cevada)",
    celery: "aipo ou salsão (talos de aipo, aipo-rábano, sal de aipo)",
    mustard: "mostarda (sementes de mostarda, mostarda pronta, molho de mostarda)",
    lupin: "tremoço (farinha de tremoço, sementes de tremoço)",
    molluscs: "moluscos (mexilhões, vôngoles, ostras)",
    sulphites: "sulfitos (vinho, frutas desidratadas, dióxido de enxofre)",
  },
};

export interface CardText {
  readonly lang: CardLang;
  readonly intro: string;
  readonly cannotEat: string;
  /** One entry per profile allergen, in profile order. */
  readonly items: readonly string[];
  readonly small: string;
  readonly ask: string;
  readonly crossContact: string;
  readonly thanks: string;
}

/** Pure: the card in one language for the given allergens. Every allergen listed; template is fixed. */
export function buildCardText(lang: CardLang, allergens: readonly AllergenKey[]): CardText {
  const t = TEMPLATE[lang];
  return { lang, ...t, items: allergens.map((a) => CARD_GLOSSARY[lang][a]) };
}

/**
 * FINAL notice (allergen-safety-advisor, 2026-12-11) for a menu language with no reviewed card, where the English card is
 * shown instead. Shown in the user's language. Never claims the card is translated or checked, and tells the user not to
 * rely on a card the staff can't read. `card.machine` is reserved for a future model-filled card and must not be used here.
 */
export const GAP_NOTICE: Readonly<Record<CardLang, string>> = {
  en: "No reviewed card in this menu's language yet, so this card is in English. Check that the staff can read it. If they can't, don't rely on this card.",
  es: "Aún no hay una tarjeta revisada en el idioma de este menú, así que esta tarjeta está en inglés. Comprueba que el personal pueda leerla. Si no puede, no confíes en esta tarjeta.",
  "pt-BR": "Ainda não há um cartão revisado no idioma deste cardápio, então este cartão está em inglês. Confira se a equipe consegue lê-lo. Se não conseguir, não confie neste cartão.",
};

/**
 * FINAL notice (allergen-safety-advisor ruling 2026-12-11-sprint3-conditions-ruling.md, C1) for a card whose language has
 * `CARD_REVIEWED === false`. Shown to the user in their UI language, with the full English card underneath. es/pt-BR
 * wording pending a style check by translation-localization-specialist (meaning fixed). Do not reword.
 */
export const UNREVIEWED_NOTICE: Readonly<Record<CardLang, string>> = {
  en: "No native speaker has checked this translation yet. The English card is shown below it. Show the staff both. If they don't seem to understand, don't rely on the card.",
  es: "Ningún hablante nativo ha revisado todavía esta traducción. La tarjeta en inglés aparece debajo. Muestra las dos al personal. Si no parece entenderlas, no confíes en la tarjeta.",
  "pt-BR": "Nenhum falante nativo revisou esta tradução ainda. O cartão em inglês aparece logo abaixo. Mostre os dois à equipe. Se a equipe não parecer entender, não confie no cartão.",
};

/** Menu language (BCP-47 from stage A) -> reviewed card language, or null for a gap language. */
export function cardLangFor(menuLanguage: string | null | undefined): CardLang | null {
  const l = (menuLanguage ?? "").toLowerCase();
  if (l.startsWith("en")) return "en";
  if (l.startsWith("es")) return "es";
  if (l.startsWith("pt")) return "pt-BR";
  return null;
}
