// Menu Lens keyword lexicon v1 (rule C-4 backstop, deep_fried lexicon, C-6 section lexicon,
// C-7 menu-wide notices, vague names). Owner: allergen-safety-advisor (Helen), with
// cuisine-culinary-expert (dish facts) and translation-localization-specialist (ES/PT/JA/AR).
// Rationale, sources, [Verify] items and false-positive risks: docs/work/spec/lexicon-v1.md
//
// PURE DATA. No logic. Matching conventions the stage C code must follow are documented in
// docs/work/spec/lexicon-v1.md section 2 and summarized in MATCH_CONVENTIONS below.
// Every rule that uses this file may only RAISE a level (ARR R4). Nothing here lowers a level.
//
// Status: v1 draft for sign-off. ES/PT/JA/AR terms need native-speaker review [Verify].
// Medical content needs allergist or registered-dietitian review before public launch [Verify].

export const LEXICON_VERSION = "lexicon.v1.1";
// v1.1 (DRAFT, sign-off fixes R1-R8 / P1-P5 applied): (1) "cake" no longer fires on "fish cake(s)"/"fishcake(s)": wheat and egg stay likely, milk stays at `possible` (R7);
// (2) NON_FRIED_ITEM_TERMS: clearly non-fried drinks/frozen items skip the snacks_often_fried SECTION floor only, matched on the PRINTED name only
// ("cocktail" and "soda" removed, R4/P3); (3) fried terms churro, funnel cake, sopapilla, sopaipilla, zeppole, fried oreo (R5/P3);
// (4) SHARED_EQUIPMENT_TERMS feed stage C rule C-5W (shared wok, blender or scoop; peanuts, tree nuts, sesame only).
export const LEXICON_STATUS = "draft-v1: pending cuisine-culinary-expert and translation-localization-specialist review";

// ---------------------------------------------------------------------------------------------
// Types
// AllergenKey is the shared canonical type from app/shared/schema.ts (A2, schema v1.1); switched
// from a local copy with identical strings by ai-pipeline-architect (A4) at the coordinator's request.
// ---------------------------------------------------------------------------------------------

import type { AllergenKey } from "../schema.js";
export type { AllergenKey };

/** Minimum level a lexicon hit imposes. `not_expected` is never a floor. */
export type FloorLevel = "stated" | "likely" | "possible" | "ask";

/** "multi" = loanword used across languages (tofu, pesto, sushi). Transliterations of JA/AR/TH/HI dish words are "multi" too. */
export type LexLang = "en" | "es" | "pt" | "ja" | "ar" | "multi";

/** "word": whole-word match after normalization, optional plural s/es. "substring": for scripts without spaces (JA, AR). */
export type MatchMode = "word" | "substring";

export type Floors = Partial<Record<AllergenKey, FloorLevel>>;

export interface IngredientTerm {
  term: string;
  lang: LexLang;
  /** Floor for the key this list belongs to when found in MENU text. Model text is capped at MODEL_TEXT_FLOOR_CAP. */
  floor: FloorLevel;
  /** Extra keys raised by the same word (e.g. soy sauce -> wheat likely). Same menu/model-text rule. */
  alsoFloors?: Floors;
  /** Default "word" for en/es/pt/multi, "substring" for ja/ar. */
  match?: MatchMode;
  /** Normalized phrases containing the term in which the hit is suppressed (false-positive guards). */
  unless?: string[];
  note?: string;
}

export interface HighRiskPattern {
  id: string;
  /** "ARR-1.2" rows feed the CE-2 high_risk_pattern tag; "v1-extra" are additional backstops. */
  origin: "ARR-1.2" | "v1-extra";
  terms: { term: string; lang: LexLang; match?: MatchMode }[];
  /** Applied in all four C-4 fields (menu text and model text alike). */
  floors: Floors;
  /** Pattern fires only if Menu.cuisine_guess contains one of these. Omitted = any cuisine. */
  requiresCuisine?: string[];
  unless?: string[];
  /** English evidence, <= 120 chars, C-8-clean. ES/PT from translation-localization-specialist. */
  evidence: string;
  note?: string;
}

export type DeepFriedValue = "yes" | "unclear";

export interface DeepFriedTerm {
  term: string;
  lang: LexLang;
  value: DeepFriedValue;
  match?: MatchMode;
  unless?: string[];
}

export type SectionCategory = "fried" | "bakery_dessert" | "snacks_often_fried";

export interface SectionTerm {
  term: string;
  lang: LexLang;
  category: SectionCategory;
  match?: MatchMode;
}

export interface VagueNameTerm {
  term: string;
  lang: LexLang;
  match?: MatchMode;
  /** Floors added on top of `ask`-for-all-keys (e.g. catch of the day -> fish likely). */
  floors?: Floors;
}

export interface NoticeCue {
  cue: string;
  lang: LexLang;
  match?: MatchMode;
  /** true: if the notice names no allergen, raise ALL 15 keys to possible on every dish. */
  genericAppliesToAll: boolean;
}

export interface FreeFromCues {
  /** Cue word(s) immediately before the term ("without nuts", "sin gluten"). */
  before: { cue: string; lang: LexLang }[];
  /** Cue word(s) immediately after the term ("nut free", "卵不使用"). */
  after: { cue: string; lang: LexLang; match?: MatchMode }[];
}

// ---------------------------------------------------------------------------------------------
// Matching constants (data the C-4/C-7 code reads; behavior described in lexicon-v1.md §2)
// ---------------------------------------------------------------------------------------------

/** Ingredient word found only in model text (name_translated, likely_ingredients) is capped here (PD C-4; confirmed by Helen). */
export const MODEL_TEXT_FLOOR_CAP: FloorLevel = "likely";

/** Floor when an ingredient term sits inside a free-from phrase ("nut-free", "sin gluten"). Claims never lower a level (ARR §2.1). */
export const FREE_FROM_MENTION_FLOOR: FloorLevel = "possible";

/** Floor C-7 applies for a matching cross-contact notice. */
export const NOTICE_FLOOR: FloorLevel = "possible";

export const MATCH_CONVENTIONS = {
  normalize: "lowercase; NFKD and strip combining accents; hyphens, slashes, apostrophes and punctuation -> space; collapse whitespace",
  arabicNormalize: "strip tashkeel and tatweel; alef variants -> bare alef; ta marbuta -> ha; alef maqsura -> ya",
  japaneseNormalize: "NFKC (full-width -> half-width Latin, half-width kana -> full-width)",
  wordPlural: "word mode allows an optional trailing 's' or 'es' on the last token",
  fields: "name_original, description_original, name_translated, likely_ingredients[].name (section name only for SECTION_TERMS)",
  menuTextFields: "name_original, description_original",
  modelTextFields: "name_translated, likely_ingredients[].name",
  allLanguagesEverywhere: "every term is tried on every field regardless of menu or user language (over-warning by design); `unless` guards known collisions",
} as const;

export const FREE_FROM_CUES: FreeFromCues = {
  before: [
    { cue: "without", lang: "en" }, { cue: "no", lang: "en" }, { cue: "free of", lang: "en" },
    { cue: "free from", lang: "en" }, { cue: "hold the", lang: "en" },
    { cue: "sin", lang: "es" }, { cue: "libre de", lang: "es" }, { cue: "exento de", lang: "es" },
    { cue: "sem", lang: "pt" }, { cue: "livre de", lang: "pt" }, { cue: "isento de", lang: "pt" },
    { cue: "بدون", lang: "ar" }, { cue: "خالي من", lang: "ar" }, { cue: "خال من", lang: "ar" },
  ],
  after: [
    { cue: "free", lang: "en" }, { cue: "less", lang: "en" },
    { cue: "不使用", lang: "ja", match: "substring" }, { cue: "なし", lang: "ja", match: "substring" },
    { cue: "抜き", lang: "ja", match: "substring" },
  ],
  // PT "no" is deliberately absent: in Portuguese it means "in the" ("frango no leite"), not "no".
};

// ---------------------------------------------------------------------------------------------
// 1. Ingredient terms per key. Menu text -> `floor` (usually stated); model text -> min(floor, likely).
// ---------------------------------------------------------------------------------------------

export const INGREDIENT_TERMS: Record<AllergenKey, IngredientTerm[]> = {
  milk: [
    { term: "milk", lang: "en", floor: "stated", unless: ["coconut milk", "almond milk", "oat milk", "soy milk", "soya milk", "rice milk", "cashew milk", "milk thistle"] },
    { term: "cream", lang: "en", floor: "stated", unless: ["coconut cream", "cream of tartar", "cream soda"] },
    { term: "butter", lang: "en", floor: "stated", unless: ["peanut butter", "almond butter", "cashew butter", "nut butter", "cocoa butter", "shea butter", "butternut", "sunflower butter", "apple butter", "butter bean", "butter lettuce", "sesame butter"] },
    { term: "buttermilk", lang: "en", floor: "stated" },
    { term: "cheese", lang: "en", floor: "stated", unless: ["vegan cheese", "cashew cheese"] },
    { term: "parmesan", lang: "multi", floor: "stated" },
    { term: "parmigiano", lang: "multi", floor: "stated" },
    { term: "pecorino", lang: "multi", floor: "stated" },
    { term: "mozzarella", lang: "multi", floor: "stated" },
    { term: "burrata", lang: "multi", floor: "stated" },
    { term: "ricotta", lang: "multi", floor: "stated" },
    { term: "mascarpone", lang: "multi", floor: "stated" },
    { term: "feta", lang: "multi", floor: "stated" },
    { term: "halloumi", lang: "multi", floor: "stated" },
    { term: "cheddar", lang: "multi", floor: "stated" },
    { term: "gouda", lang: "multi", floor: "stated" },
    { term: "brie", lang: "multi", floor: "stated" },
    { term: "gorgonzola", lang: "multi", floor: "stated" },
    { term: "provolone", lang: "multi", floor: "stated" },
    { term: "paneer", lang: "multi", floor: "stated" },
    { term: "ghee", lang: "multi", floor: "stated" },
    { term: "yogurt", lang: "en", floor: "stated" },
    { term: "yoghurt", lang: "en", floor: "stated" },
    { term: "whey", lang: "en", floor: "stated" },
    { term: "casein", lang: "en", floor: "stated" },
    { term: "creme fraiche", lang: "multi", floor: "stated" },
    { term: "sour cream", lang: "en", floor: "stated" },
    { term: "bechamel", lang: "multi", floor: "likely", alsoFloors: { wheat: "likely" } },
    { term: "alfredo", lang: "multi", floor: "likely" },
    { term: "custard", lang: "en", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "gelato", lang: "multi", floor: "likely" },
    { term: "ice cream", lang: "en", floor: "likely", alsoFloors: { egg: "possible", tree_nuts: "possible" } },
    { term: "dahi", lang: "multi", floor: "stated" },
    { term: "malai", lang: "multi", floor: "stated" },
    { term: "raita", lang: "multi", floor: "likely" },
    { term: "lassi", lang: "multi", floor: "likely" },
    { term: "kulfi", lang: "multi", floor: "likely", alsoFloors: { tree_nuts: "likely" } },
    { term: "makhani", lang: "multi", floor: "likely", alsoFloors: { tree_nuts: "possible" } },
    { term: "labneh", lang: "multi", floor: "stated" },
    { term: "laban", lang: "multi", floor: "stated" },
    { term: "jibneh", lang: "multi", floor: "stated" },
    { term: "shanklish", lang: "multi", floor: "stated" },
    // ES
    { term: "leche", lang: "es", floor: "stated", unless: ["leche de coco", "leche de almendra", "leche de soja", "leche de avena", "leche de tigre"] },
    { term: "queso", lang: "es", floor: "stated" },
    { term: "nata", lang: "es", floor: "stated" },
    { term: "crema", lang: "es", floor: "likely", unless: ["crema de coco"], note: "ES 'crema de X' is a cream soup; usually contains cream" },
    { term: "mantequilla", lang: "es", floor: "stated", unless: ["mantequilla de mani", "mantequilla de cacahuete"] },
    { term: "manteca", lang: "es", floor: "possible", note: "butter in AR/UY, lard in ES/MX" },
    { term: "requeson", lang: "es", floor: "stated" },
    { term: "yogur", lang: "es", floor: "stated" },
    { term: "lacteos", lang: "es", floor: "stated" },
    { term: "dulce de leche", lang: "es", floor: "stated" },
    { term: "tres leches", lang: "es", floor: "stated", alsoFloors: { egg: "likely", wheat: "likely" } },
    { term: "helado", lang: "es", floor: "likely", alsoFloors: { tree_nuts: "possible", egg: "possible" } },
    // PT
    { term: "leite", lang: "pt", floor: "stated", unless: ["leite de coco", "leite de amendoa", "leite de soja", "leite de aveia"] },
    { term: "queijo", lang: "pt", floor: "stated" },
    { term: "requeijao", lang: "pt", floor: "stated" },
    { term: "manteiga", lang: "pt", floor: "stated", unless: ["manteiga de amendoim", "manteiga de cacau", "manteiga de garrafa"] },
    { term: "manteiga de garrafa", lang: "pt", floor: "stated", note: "clarified butter (NE Brazil)" },
    { term: "creme de leite", lang: "pt", floor: "stated" },
    { term: "iogurte", lang: "pt", floor: "stated" },
    { term: "catupiry", lang: "pt", floor: "stated" },
    { term: "doce de leite", lang: "pt", floor: "stated" },
    { term: "leite condensado", lang: "pt", floor: "stated" },
    { term: "laticinios", lang: "pt", floor: "stated" },
    { term: "brigadeiro", lang: "pt", floor: "likely" },
    { term: "pudim", lang: "pt", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "sorvete", lang: "pt", floor: "likely", alsoFloors: { tree_nuts: "possible" } },
    // JA
    { term: "牛乳", lang: "ja", floor: "stated", match: "substring" },
    { term: "ミルク", lang: "ja", floor: "stated", match: "substring", unless: ["ココナッツミルク", "アーモンドミルク"] },
    { term: "乳製品", lang: "ja", floor: "stated", match: "substring" },
    { term: "クリーム", lang: "ja", floor: "stated", match: "substring", unless: ["ココナッツクリーム"] },
    { term: "バター", lang: "ja", floor: "stated", match: "substring", unless: ["ピーナッツバター"] },
    { term: "チーズ", lang: "ja", floor: "stated", match: "substring" },
    { term: "ヨーグルト", lang: "ja", floor: "stated", match: "substring" },
    { term: "練乳", lang: "ja", floor: "stated", match: "substring" },
    // AR
    { term: "حليب", lang: "ar", floor: "stated", match: "substring", unless: ["حليب جوز الهند"] },
    { term: "لبن", lang: "ar", floor: "stated", match: "substring", unless: ["لبنان", "لبناني", "لبنانيه"], note: "guard: Lebanon / Lebanese (normalized ta marbuta)" },
    { term: "لبنة", lang: "ar", floor: "stated", match: "substring" },
    { term: "جبن", lang: "ar", floor: "stated", match: "substring" },
    { term: "زبدة", lang: "ar", floor: "stated", match: "substring", unless: ["زبدة الفول السوداني"] },
    { term: "قشطة", lang: "ar", floor: "stated", match: "substring" },
    { term: "سمن", lang: "ar", floor: "likely", match: "substring", note: "samn is usually ghee; sometimes vegetable shortening" },
  ],

  egg: [
    { term: "egg", lang: "en", floor: "stated", unless: ["eggplant", "egg free", "eggless"] },
    { term: "mayo", lang: "en", floor: "stated" },
    { term: "mayonnaise", lang: "multi", floor: "stated" },
    { term: "aioli", lang: "multi", floor: "stated" },
    { term: "meringue", lang: "en", floor: "stated" },
    { term: "hollandaise", lang: "multi", floor: "likely", alsoFloors: { milk: "likely" } },
    { term: "bearnaise", lang: "multi", floor: "likely", alsoFloors: { milk: "likely" } },
    { term: "omelette", lang: "multi", floor: "stated" },
    { term: "omelet", lang: "en", floor: "stated" },
    { term: "frittata", lang: "multi", floor: "stated" },
    { term: "quiche", lang: "multi", floor: "likely", alsoFloors: { milk: "likely", wheat: "likely" } },
    { term: "tamago", lang: "multi", floor: "stated" },
    { term: "tamagoyaki", lang: "multi", floor: "stated", alsoFloors: { fish: "possible", soy: "possible" } },
    // ES
    { term: "huevo", lang: "es", floor: "stated" },
    { term: "yema", lang: "es", floor: "stated" },
    { term: "mayonesa", lang: "es", floor: "stated" },
    { term: "alioli", lang: "es", floor: "likely", note: "traditional allioli is egg-free; restaurant versions usually add egg" },
    { term: "allioli", lang: "es", floor: "likely" },
    { term: "tortilla espanola", lang: "es", floor: "likely" },
    { term: "flan", lang: "multi", floor: "likely", alsoFloors: { milk: "likely" } },
    { term: "merengue", lang: "es", floor: "stated" },
    // PT
    { term: "ovo", lang: "pt", floor: "stated" },
    { term: "gema", lang: "pt", floor: "stated" },
    { term: "maionese", lang: "pt", floor: "stated" },
    { term: "omelete", lang: "pt", floor: "stated" },
    { term: "quindim", lang: "pt", floor: "likely" },
    { term: "fios de ovos", lang: "pt", floor: "stated" },
    { term: "pastel de nata", lang: "pt", floor: "likely", alsoFloors: { milk: "likely", wheat: "likely" } },
    // JA
    { term: "卵", lang: "ja", floor: "stated", match: "substring" },
    { term: "玉子", lang: "ja", floor: "stated", match: "substring" },
    { term: "たまご", lang: "ja", floor: "stated", match: "substring" },
    { term: "タマゴ", lang: "ja", floor: "stated", match: "substring" },
    { term: "マヨ", lang: "ja", floor: "stated", match: "substring" },
    { term: "親子", lang: "ja", floor: "likely", match: "substring", note: "oyakodon" },
    { term: "茶碗蒸し", lang: "ja", floor: "likely", match: "substring", alsoFloors: { fish: "likely", crustacean_shellfish: "possible" } },
    // AR
    { term: "بيض", lang: "ar", floor: "stated", match: "substring", unless: ["ابيض", "بيضاء"], note: "guard: 'white' (abyad/bayda)" },
    { term: "مايونيز", lang: "ar", floor: "stated", match: "substring" },
    { term: "toum", lang: "multi", floor: "possible", note: "Lebanese garlic sauce; usually egg-free, some versions add egg white" },
  ],

  fish: [
    { term: "fish", lang: "en", floor: "stated", unless: ["shellfish", "fish free", "crayfish", "cuttlefish", "starfish"] },
    { term: "fish sauce", lang: "en", floor: "stated" },
    { term: "anchovy", lang: "en", floor: "stated" },
    { term: "anchovies", lang: "en", floor: "stated" },
    { term: "tuna", lang: "en", floor: "stated" },
    { term: "salmon", lang: "en", floor: "stated" },
    { term: "cod", lang: "en", floor: "stated" },
    { term: "haddock", lang: "en", floor: "stated" },
    { term: "halibut", lang: "en", floor: "stated" },
    { term: "tilapia", lang: "multi", floor: "stated" },
    { term: "trout", lang: "en", floor: "stated" },
    { term: "mackerel", lang: "en", floor: "stated" },
    { term: "sardine", lang: "en", floor: "stated" },
    { term: "sea bass", lang: "en", floor: "stated" },
    { term: "branzino", lang: "multi", floor: "stated" },
    { term: "snapper", lang: "en", floor: "stated" },
    { term: "swordfish", lang: "en", floor: "stated" },
    { term: "catfish", lang: "en", floor: "stated" },
    { term: "eel", lang: "en", floor: "stated" },
    { term: "unagi", lang: "multi", floor: "stated", alsoFloors: { soy: "likely", wheat: "likely" } },
    { term: "roe", lang: "en", floor: "stated" },
    { term: "caviar", lang: "multi", floor: "stated" },
    { term: "ikura", lang: "multi", floor: "stated" },
    { term: "tobiko", lang: "multi", floor: "stated" },
    { term: "bonito", lang: "multi", floor: "stated" },
    { term: "katsuobushi", lang: "multi", floor: "stated" },
    { term: "dashi", lang: "multi", floor: "likely" },
    { term: "worcestershire", lang: "en", floor: "likely" },
    { term: "nam pla", lang: "multi", floor: "stated" },
    { term: "nuoc mam", lang: "multi", floor: "stated" },
    { term: "pla", lang: "multi", floor: "stated", note: "Thai 'fish' in dish names (pla rad prik)" },
    { term: "sashimi", lang: "multi", floor: "likely", alsoFloors: { molluscs: "possible", crustacean_shellfish: "possible" } },
    { term: "ceviche", lang: "multi", floor: "likely", alsoFloors: { crustacean_shellfish: "possible", molluscs: "possible" } },
    // ES
    { term: "pescado", lang: "es", floor: "stated" },
    { term: "pez", lang: "es", floor: "stated" },
    { term: "atun", lang: "es", floor: "stated" },
    { term: "anchoa", lang: "es", floor: "stated" },
    { term: "boqueron", lang: "es", floor: "stated" },
    { term: "bacalao", lang: "es", floor: "stated" },
    { term: "salmon", lang: "es", floor: "stated" },
    { term: "merluza", lang: "es", floor: "stated" },
    { term: "sardina", lang: "es", floor: "stated" },
    { term: "dorada", lang: "es", floor: "stated" },
    { term: "lubina", lang: "es", floor: "stated" },
    { term: "corvina", lang: "es", floor: "stated" },
    { term: "trucha", lang: "es", floor: "stated" },
    { term: "pez espada", lang: "es", floor: "stated" },
    { term: "mero", lang: "es", floor: "stated" },
    { term: "salsa de pescado", lang: "es", floor: "stated" },
    // PT
    { term: "peixe", lang: "pt", floor: "stated" },
    { term: "bacalhau", lang: "pt", floor: "stated" },
    { term: "atum", lang: "pt", floor: "stated" },
    { term: "anchova", lang: "pt", floor: "stated" },
    { term: "sardinha", lang: "pt", floor: "stated" },
    { term: "salmao", lang: "pt", floor: "stated" },
    { term: "pescada", lang: "pt", floor: "stated" },
    { term: "robalo", lang: "pt", floor: "stated" },
    { term: "linguado", lang: "pt", floor: "stated" },
    { term: "badejo", lang: "pt", floor: "stated" },
    { term: "tainha", lang: "pt", floor: "stated" },
    { term: "pirarucu", lang: "pt", floor: "stated" },
    { term: "tambaqui", lang: "pt", floor: "stated" },
    { term: "molho de peixe", lang: "pt", floor: "stated" },
    // JA
    { term: "魚", lang: "ja", floor: "stated", match: "substring" },
    { term: "鮭", lang: "ja", floor: "stated", match: "substring" },
    { term: "しゃけ", lang: "ja", floor: "stated", match: "substring" },
    { term: "サーモン", lang: "ja", floor: "stated", match: "substring" },
    { term: "まぐろ", lang: "ja", floor: "stated", match: "substring" },
    { term: "マグロ", lang: "ja", floor: "stated", match: "substring" },
    { term: "鮪", lang: "ja", floor: "stated", match: "substring" },
    { term: "鯛", lang: "ja", floor: "stated", match: "substring" },
    { term: "鰻", lang: "ja", floor: "stated", match: "substring" },
    { term: "うなぎ", lang: "ja", floor: "stated", match: "substring" },
    { term: "鯖", lang: "ja", floor: "stated", match: "substring" },
    { term: "さば", lang: "ja", floor: "stated", match: "substring" },
    { term: "鰹", lang: "ja", floor: "stated", match: "substring" },
    { term: "かつお", lang: "ja", floor: "stated", match: "substring" },
    { term: "カツオ", lang: "ja", floor: "stated", match: "substring" },
    { term: "いくら", lang: "ja", floor: "stated", match: "substring" },
    { term: "イクラ", lang: "ja", floor: "stated", match: "substring" },
    { term: "たらこ", lang: "ja", floor: "stated", match: "substring" },
    { term: "明太子", lang: "ja", floor: "stated", match: "substring" },
    { term: "しらす", lang: "ja", floor: "stated", match: "substring" },
    { term: "出汁", lang: "ja", floor: "likely", match: "substring" },
    { term: "だし", lang: "ja", floor: "likely", match: "substring" },
    { term: "刺身", lang: "ja", floor: "likely", match: "substring", alsoFloors: { molluscs: "possible", crustacean_shellfish: "possible" } },
    { term: "寿司", lang: "ja", floor: "likely", match: "substring", alsoFloors: { crustacean_shellfish: "possible", molluscs: "possible", soy: "possible", sesame: "possible", egg: "possible" } },
    { term: "鮨", lang: "ja", floor: "likely", match: "substring", alsoFloors: { crustacean_shellfish: "possible", molluscs: "possible", soy: "possible" } },
    // AR
    { term: "سمك", lang: "ar", floor: "stated", match: "substring" },
    { term: "تونة", lang: "ar", floor: "stated", match: "substring" },
    { term: "سردين", lang: "ar", floor: "stated", match: "substring" },
    { term: "هامور", lang: "ar", floor: "stated", match: "substring" },
    { term: "صيادية", lang: "ar", floor: "stated", match: "substring", alsoFloors: { tree_nuts: "possible" } },
    { term: "samak", lang: "multi", floor: "stated" },
    { term: "sayadieh", lang: "multi", floor: "stated", alsoFloors: { tree_nuts: "possible" } },
    { term: "hammour", lang: "multi", floor: "stated" },
  ],

  crustacean_shellfish: [
    { term: "shrimp", lang: "en", floor: "stated" },
    { term: "prawn", lang: "en", floor: "stated" },
    { term: "crab", lang: "en", floor: "stated", unless: ["crab apple", "imitation crab"] },
    { term: "imitation crab", lang: "en", floor: "possible", alsoFloors: { fish: "stated", wheat: "possible", egg: "possible" } },
    { term: "lobster", lang: "en", floor: "stated" },
    { term: "crayfish", lang: "en", floor: "stated" },
    { term: "crawfish", lang: "en", floor: "stated" },
    { term: "langoustine", lang: "multi", floor: "stated" },
    { term: "scampi", lang: "multi", floor: "stated" },
    { term: "shellfish", lang: "en", floor: "stated", alsoFloors: { molluscs: "likely" }, note: "US 'shellfish' is ambiguous to diners; flag molluscs too" },
    { term: "seafood", lang: "en", floor: "likely", alsoFloors: { molluscs: "likely", fish: "likely" } },
    { term: "shrimp paste", lang: "en", floor: "stated" },
    { term: "belacan", lang: "multi", floor: "stated" },
    { term: "kapi", lang: "multi", floor: "stated" },
    { term: "goong", lang: "multi", floor: "stated" },
    { term: "gung", lang: "multi", floor: "stated" },
    { term: "kung", lang: "multi", floor: "stated", unless: ["kung pao", "kung po"], note: "Thai 'shrimp' (tom yum kung)" },
    { term: "ebi", lang: "multi", floor: "stated" },
    { term: "kani", lang: "multi", floor: "possible", alsoFloors: { fish: "likely" }, note: "often surimi (kanikama)" },
    // ES
    { term: "camaron", lang: "es", floor: "stated" },
    { term: "camarones", lang: "es", floor: "stated" },
    { term: "gamba", lang: "es", floor: "stated" },
    { term: "langosta", lang: "es", floor: "stated" },
    { term: "langostino", lang: "es", floor: "stated" },
    { term: "cangrejo", lang: "es", floor: "stated" },
    { term: "jaiba", lang: "es", floor: "stated" },
    { term: "cigala", lang: "es", floor: "stated" },
    { term: "bogavante", lang: "es", floor: "stated" },
    { term: "centolla", lang: "es", floor: "stated" },
    { term: "mariscos", lang: "es", floor: "likely", alsoFloors: { molluscs: "likely" } },
    { term: "marisco", lang: "es", floor: "likely", alsoFloors: { molluscs: "likely" } },
    // PT
    { term: "camarao", lang: "pt", floor: "stated" },
    { term: "camaroes", lang: "pt", floor: "stated" },
    { term: "lagosta", lang: "pt", floor: "stated" },
    { term: "lagostim", lang: "pt", floor: "stated" },
    { term: "lagostins", lang: "pt", floor: "stated" },
    { term: "caranguejo", lang: "pt", floor: "stated" },
    { term: "siri", lang: "pt", floor: "stated" },
    { term: "gamba", lang: "pt", floor: "stated" },
    { term: "frutos do mar", lang: "pt", floor: "likely", alsoFloors: { molluscs: "likely" } },
    { term: "mariscos", lang: "pt", floor: "likely", alsoFloors: { molluscs: "likely" } },
    { term: "vatapa", lang: "pt", floor: "likely", alsoFloors: { peanuts: "likely", tree_nuts: "likely", wheat: "likely" } },
    { term: "acaraje", lang: "pt", floor: "likely", alsoFloors: { peanuts: "possible", tree_nuts: "possible" } },
    { term: "bobo de camarao", lang: "pt", floor: "stated" },
    // JA
    { term: "えび", lang: "ja", floor: "stated", match: "substring" },
    { term: "エビ", lang: "ja", floor: "stated", match: "substring" },
    { term: "海老", lang: "ja", floor: "stated", match: "substring" },
    { term: "かに", lang: "ja", floor: "stated", match: "substring" },
    { term: "カニ", lang: "ja", floor: "stated", match: "substring", unless: ["カニカマ"] },
    { term: "蟹", lang: "ja", floor: "stated", match: "substring" },
    { term: "カニカマ", lang: "ja", floor: "possible", match: "substring", alsoFloors: { fish: "stated" } },
    { term: "シュリンプ", lang: "ja", floor: "stated", match: "substring" },
    { term: "ロブスター", lang: "ja", floor: "stated", match: "substring" },
    { term: "魚介", lang: "ja", floor: "likely", match: "substring", alsoFloors: { molluscs: "likely", fish: "stated" } },
    // AR
    { term: "روبيان", lang: "ar", floor: "stated", match: "substring" },
    { term: "جمبري", lang: "ar", floor: "stated", match: "substring" },
    { term: "قريدس", lang: "ar", floor: "stated", match: "substring" },
    { term: "سلطعون", lang: "ar", floor: "stated", match: "substring" },
    { term: "كابوريا", lang: "ar", floor: "stated", match: "substring" },
    { term: "لوبستر", lang: "ar", floor: "stated", match: "substring" },
    { term: "ثمار البحر", lang: "ar", floor: "likely", match: "substring", alsoFloors: { molluscs: "likely" } },
    { term: "مأكولات بحرية", lang: "ar", floor: "likely", match: "substring", alsoFloors: { molluscs: "likely", fish: "likely" } },
    { term: "rubyan", lang: "multi", floor: "stated" },
    { term: "rubian", lang: "multi", floor: "stated" },
    { term: "jambari", lang: "multi", floor: "stated" },
    { term: "gambari", lang: "multi", floor: "stated" },
    { term: "qreidis", lang: "multi", floor: "stated" },
  ],

  tree_nuts: [
    { term: "nut", lang: "en", floor: "stated", alsoFloors: { peanuts: "possible" }, unless: ["nut free", "coconut", "butternut", "doughnut", "donut", "nutmeg", "water chestnut", "tiger nut", "nutella"], note: "generic 'nuts': diners use it for peanuts too" },
    { term: "almond", lang: "en", floor: "stated" },
    { term: "walnut", lang: "en", floor: "stated" },
    { term: "pecan", lang: "en", floor: "stated" },
    { term: "cashew", lang: "en", floor: "stated" },
    { term: "pistachio", lang: "en", floor: "stated" },
    { term: "hazelnut", lang: "en", floor: "stated" },
    { term: "filbert", lang: "en", floor: "stated" },
    { term: "macadamia", lang: "multi", floor: "stated" },
    { term: "brazil nut", lang: "en", floor: "stated" },
    { term: "pine nut", lang: "en", floor: "stated" },
    { term: "pignoli", lang: "multi", floor: "stated" },
    { term: "chestnut", lang: "en", floor: "stated", unless: ["water chestnut"], note: "[Verify] chestnut on current FDA tree-nut list" },
    { term: "praline", lang: "multi", floor: "stated" },
    { term: "marzipan", lang: "multi", floor: "stated" },
    { term: "frangipane", lang: "multi", floor: "stated" },
    { term: "nougat", lang: "multi", floor: "likely" },
    { term: "nutella", lang: "multi", floor: "stated", alsoFloors: { milk: "likely" } },
    { term: "gianduja", lang: "multi", floor: "stated" },
    { term: "amaretto", lang: "multi", floor: "likely" },
    { term: "amaretti", lang: "multi", floor: "likely" },
    { term: "nut milk", lang: "en", floor: "stated" },
    { term: "kaju", lang: "multi", floor: "stated" },
    { term: "badam", lang: "multi", floor: "stated" },
    { term: "pista", lang: "multi", floor: "stated" },
    // ES
    { term: "nuez", lang: "es", floor: "stated", unless: ["nuez moscada"] },
    { term: "nueces", lang: "es", floor: "stated" },
    { term: "almendra", lang: "es", floor: "stated" },
    { term: "avellana", lang: "es", floor: "stated" },
    { term: "pistacho", lang: "es", floor: "stated" },
    { term: "anacardo", lang: "es", floor: "stated" },
    { term: "maranon", lang: "es", floor: "stated" },
    { term: "castana de caju", lang: "es", floor: "stated" },
    { term: "pinon", lang: "es", floor: "stated" },
    { term: "pinones", lang: "es", floor: "stated" },
    { term: "pecana", lang: "es", floor: "stated" },
    { term: "nuez de brasil", lang: "es", floor: "stated" },
    { term: "frutos secos", lang: "es", floor: "stated", alsoFloors: { peanuts: "possible" } },
    { term: "mazapan", lang: "es", floor: "stated" },
    { term: "turron", lang: "es", floor: "likely" },
    { term: "nogada", lang: "es", floor: "stated", alsoFloors: { milk: "likely" } },
    { term: "picada", lang: "es", floor: "possible", note: "Catalan almond/hazelnut paste; also means 'minced'" },
    { term: "ajoblanco", lang: "es", floor: "likely", alsoFloors: { wheat: "likely" } },
    // PT
    { term: "noz", lang: "pt", floor: "stated", unless: ["noz moscada"] },
    { term: "nozes", lang: "pt", floor: "stated" },
    { term: "amendoa", lang: "pt", floor: "stated" },
    { term: "amendoas", lang: "pt", floor: "stated" },
    { term: "avela", lang: "pt", floor: "stated" },
    { term: "pistache", lang: "pt", floor: "stated" },
    { term: "castanha de caju", lang: "pt", floor: "stated" },
    { term: "castanha do para", lang: "pt", floor: "stated" },
    { term: "castanha do brasil", lang: "pt", floor: "stated" },
    { term: "castanha", lang: "pt", floor: "stated" },
    { term: "pinhao", lang: "pt", floor: "possible", note: "Brazilian pinhao is araucaria seed; pignoli in PT menus" },
    { term: "macapao", lang: "pt", floor: "stated" },
    { term: "pecan", lang: "pt", floor: "stated" },
    // JA
    { term: "ナッツ", lang: "ja", floor: "stated", match: "substring", alsoFloors: { peanuts: "possible" }, unless: ["ピーナッツ", "ココナッツ"] },
    { term: "アーモンド", lang: "ja", floor: "stated", match: "substring" },
    { term: "くるみ", lang: "ja", floor: "stated", match: "substring" },
    { term: "クルミ", lang: "ja", floor: "stated", match: "substring" },
    { term: "胡桃", lang: "ja", floor: "stated", match: "substring" },
    { term: "カシュー", lang: "ja", floor: "stated", match: "substring" },
    { term: "ピスタチオ", lang: "ja", floor: "stated", match: "substring" },
    { term: "ヘーゼルナッツ", lang: "ja", floor: "stated", match: "substring" },
    { term: "マカダミア", lang: "ja", floor: "stated", match: "substring" },
    { term: "松の実", lang: "ja", floor: "stated", match: "substring" },
    { term: "栗", lang: "ja", floor: "stated", match: "substring", note: "[Verify] chestnut status" },
    // AR
    { term: "لوز", lang: "ar", floor: "stated", match: "substring" },
    { term: "جوز", lang: "ar", floor: "stated", match: "substring", unless: ["جوز الهند", "جوزة الطيب"] },
    { term: "فستق", lang: "ar", floor: "stated", match: "substring", unless: ["فستق عبيد"], note: "fustuq halabi = pistachio" },
    { term: "كاجو", lang: "ar", floor: "stated", match: "substring" },
    { term: "بندق", lang: "ar", floor: "stated", match: "substring" },
    { term: "صنوبر", lang: "ar", floor: "stated", match: "substring" },
    { term: "مكسرات", lang: "ar", floor: "stated", match: "substring", alsoFloors: { peanuts: "possible" } },
    { term: "fustuq", lang: "multi", floor: "stated" },
    { term: "snobar", lang: "multi", floor: "stated" },
  ],

  peanuts: [
    { term: "peanut", lang: "en", floor: "stated" },
    { term: "groundnut", lang: "en", floor: "stated" },
    { term: "goober", lang: "en", floor: "stated" },
    { term: "arachis", lang: "multi", floor: "stated" },
    // ES
    { term: "mani", lang: "es", floor: "stated", note: "normalized from mani/maní; gold fixture F-1 'con mani'" },
    { term: "manies", lang: "es", floor: "stated" },
    { term: "cacahuete", lang: "es", floor: "stated" },
    { term: "cacahuate", lang: "es", floor: "stated" },
    { term: "encacahuatado", lang: "es", floor: "stated" },
    // PT
    { term: "amendoim", lang: "pt", floor: "stated" },
    { term: "amendoins", lang: "pt", floor: "stated" },
    { term: "pacoca", lang: "pt", floor: "likely" },
    { term: "pe de moleque", lang: "pt", floor: "likely" },
    // JA
    { term: "ピーナッツ", lang: "ja", floor: "stated", match: "substring" },
    { term: "ピーナツ", lang: "ja", floor: "stated", match: "substring" },
    { term: "落花生", lang: "ja", floor: "stated", match: "substring" },
    { term: "らっかせい", lang: "ja", floor: "stated", match: "substring" },
    // AR
    { term: "فول سوداني", lang: "ar", floor: "stated", match: "substring" },
    { term: "فستق عبيد", lang: "ar", floor: "stated", match: "substring" },
    { term: "ful sudani", lang: "multi", floor: "stated" },
  ],

  wheat: [
    { term: "wheat", lang: "en", floor: "stated", unless: ["buckwheat"] },
    { term: "flour", lang: "en", floor: "likely", unless: ["rice flour", "corn flour", "chickpea flour", "almond flour", "cassava flour", "coconut flour", "tapioca flour", "potato flour"] },
    { term: "bread", lang: "en", floor: "likely" },
    { term: "breadcrumb", lang: "en", floor: "stated" },
    { term: "panko", lang: "multi", floor: "stated" },
    { term: "crouton", lang: "en", floor: "stated" },
    { term: "pasta", lang: "multi", floor: "likely", alsoFloors: { egg: "possible" }, unless: ["pasta de ajo", "pasta de alho", "pasta de mani", "pasta de cacahuate", "pasta de amendoim", "pasta de curry", "pasta de sesamo", "pasta de tomate", "pasta de aceitunas"], note: "ES/PT 'pasta de X' = paste" },
    { term: "flatbread", lang: "en", floor: "likely" },
    { term: "shortbread", lang: "en", floor: "likely", alsoFloors: { milk: "likely" } },
    { term: "cornbread", lang: "en", floor: "likely", alsoFloors: { milk: "possible", egg: "possible" } },
    { term: "breadstick", lang: "en", floor: "likely" },
    { term: "spaghetti", lang: "multi", floor: "likely" },
    { term: "linguine", lang: "multi", floor: "likely" },
    { term: "fettuccine", lang: "multi", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "tagliatelle", lang: "multi", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "pappardelle", lang: "multi", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "penne", lang: "multi", floor: "likely" },
    { term: "rigatoni", lang: "multi", floor: "likely" },
    { term: "lasagna", lang: "multi", floor: "likely", alsoFloors: { milk: "likely", egg: "possible" } },
    { term: "lasagne", lang: "multi", floor: "likely", alsoFloors: { milk: "likely", egg: "possible" } },
    { term: "ravioli", lang: "multi", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "tortellini", lang: "multi", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "gnocchi", lang: "multi", floor: "likely", alsoFloors: { egg: "possible" } },
    { term: "couscous", lang: "multi", floor: "stated" },
    { term: "bulgur", lang: "multi", floor: "stated" },
    { term: "burghul", lang: "multi", floor: "stated" },
    { term: "freekeh", lang: "multi", floor: "stated" },
    { term: "semolina", lang: "en", floor: "stated" },
    { term: "seitan", lang: "multi", floor: "stated" },
    { term: "spelt", lang: "en", floor: "stated" },
    { term: "farro", lang: "multi", floor: "stated" },
    { term: "durum", lang: "multi", floor: "stated" },
    { term: "noodle", lang: "en", floor: "possible", note: "rice noodles common; pattern rows raise specific noodles" },
    { term: "udon", lang: "multi", floor: "stated" },
    { term: "ramen", lang: "multi", floor: "likely", alsoFloors: { soy: "likely", egg: "possible", fish: "possible", sesame: "possible" } },
    { term: "somen", lang: "multi", floor: "stated" },
    { term: "soba", lang: "multi", floor: "likely", note: "usually a wheat-buckwheat blend" },
    { term: "pita", lang: "multi", floor: "likely" },
    { term: "naan", lang: "multi", floor: "likely", alsoFloors: { milk: "likely", egg: "possible" } },
    { term: "roti", lang: "multi", floor: "likely" },
    { term: "chapati", lang: "multi", floor: "likely" },
    { term: "paratha", lang: "multi", floor: "likely", alsoFloors: { milk: "possible" } },
    { term: "atta", lang: "multi", floor: "stated" },
    { term: "maida", lang: "multi", floor: "stated" },
    { term: "croissant", lang: "multi", floor: "likely", alsoFloors: { milk: "likely", egg: "likely" } },
    { term: "brioche", lang: "multi", floor: "likely", alsoFloors: { milk: "likely", egg: "likely" } },
    { term: "bun", lang: "en", floor: "likely", alsoFloors: { sesame: "possible" } },
    { term: "bagel", lang: "en", floor: "likely", alsoFloors: { sesame: "possible" } },
    { term: "sandwich", lang: "en", floor: "likely" },
    { term: "toast", lang: "en", floor: "likely" },
    { term: "pizza", lang: "multi", floor: "likely", alsoFloors: { milk: "likely" } },
    { term: "pastry", lang: "en", floor: "likely" },
    { term: "pie", lang: "en", floor: "likely" },
    { term: "tart", lang: "en", floor: "likely" },
    { term: "cake", lang: "en", floor: "likely", alsoFloors: { egg: "likely", milk: "likely" }, unless: ["fish cake", "fish cakes", "rice cake", "rice cakes"] },
    // v1.1 (R7): fish cakes keep wheat + egg likely; milk drops from likely to possible (butter/cream/milk mash in some British and Norwegian recipes) [Verify cuisine-culinary-expert].
    { term: "fish cake", lang: "en", floor: "likely", alsoFloors: { egg: "likely", milk: "possible" } },
    { term: "fish cakes", lang: "en", floor: "likely", alsoFloors: { egg: "likely", milk: "possible" } },
    { term: "fishcake", lang: "en", floor: "likely", alsoFloors: { egg: "likely", milk: "possible" } },
    { term: "fishcakes", lang: "en", floor: "likely", alsoFloors: { egg: "likely", milk: "possible" } },
    { term: "cookie", lang: "en", floor: "likely" },
    { term: "biscuit", lang: "en", floor: "likely" },
    { term: "waffle", lang: "en", floor: "likely", alsoFloors: { egg: "likely", milk: "likely" } },
    { term: "pancake", lang: "en", floor: "likely", alsoFloors: { egg: "likely", milk: "likely" } },
    { term: "crepe", lang: "multi", floor: "likely", alsoFloors: { egg: "likely", milk: "likely" } },
    { term: "dumpling", lang: "en", floor: "likely" },
    { term: "wonton", lang: "multi", floor: "likely", alsoFloors: { egg: "possible" } },
    { term: "gyoza", lang: "multi", floor: "likely", alsoFloors: { soy: "likely" } },
    { term: "batter", lang: "en", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "roux", lang: "multi", floor: "likely" },
    { term: "gravy", lang: "en", floor: "possible" },
    // ES
    { term: "trigo", lang: "es", floor: "stated", unless: ["trigo sarraceno"] },
    { term: "harina", lang: "es", floor: "likely", unless: ["harina de maiz", "harina de arroz", "harina de garbanzo", "harina de mandioca"] },
    { term: "pan", lang: "es", floor: "likely", unless: ["pan fried", "pan fry", "pan frying", "pan seared", "pan sear", "pan roasted", "pan roast", "pan grilled", "pan grill", "pan broiled", "pan toasted", "pan steamed", "pan cooked", "pan sauteed", "pan sauce", "pan de yuca", "pan de bono"], note: "ES bread; English cooking method 'pan-grilled' (hyphen normalizes to space) must not hit (Halloumi GF); Spanish 'pan con tomate' still hits" },
    { term: "pan rallado", lang: "es", floor: "stated" },
    { term: "empanizado", lang: "es", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "rebozado", lang: "es", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "fideos", lang: "es", floor: "likely" },
    { term: "tortilla de harina", lang: "es", floor: "stated" },
    { term: "tortilla", lang: "es", floor: "possible", note: "corn or wheat in MX; omelette in ES" },
    { term: "empanada", lang: "es", floor: "likely" },
    { term: "churros", lang: "es", floor: "likely" },
    { term: "galleta", lang: "es", floor: "likely" },
    { term: "pastel", lang: "es", floor: "likely" },
    { term: "tarta", lang: "es", floor: "likely" },
    { term: "bizcocho", lang: "es", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "croquetas", lang: "es", floor: "likely", alsoFloors: { milk: "likely", egg: "likely" } },
    { term: "salmorejo", lang: "es", floor: "likely", alsoFloors: { egg: "possible" } },
    { term: "gazpacho", lang: "es", floor: "possible" },
    // PT
    { term: "trigo", lang: "pt", floor: "stated", unless: ["trigo sarraceno"] },
    { term: "farinha de trigo", lang: "pt", floor: "stated" },
    { term: "farinha", lang: "pt", floor: "possible", unless: ["farinha de mandioca", "farinha de milho", "farinha de rosca"], note: "in Brazil often cassava (farofa)" },
    { term: "farinha de rosca", lang: "pt", floor: "stated" },
    { term: "pao", lang: "pt", floor: "likely", unless: ["pao de queijo", "nam prik pao", "nam prik phao", "prik pao"], note: "Thai chili paste 'nam prik pao' is not bread (B3 Tom Yum misfire)" },
    { term: "paes", lang: "pt", floor: "likely", unless: ["paes de queijo"] },
    { term: "empanado", lang: "pt", floor: "likely", alsoFloors: { egg: "likely" } },
    { term: "macarrao", lang: "pt", floor: "likely" },
    { term: "massa", lang: "pt", floor: "likely", note: "pasta/dough" },
    { term: "coxinha", lang: "pt", floor: "likely", alsoFloors: { milk: "likely" } },
    { term: "pastel", lang: "pt", floor: "likely", unless: ["pastel de nata"] },
    { term: "esfiha", lang: "pt", floor: "likely" },
    { term: "bolo", lang: "pt", floor: "likely", alsoFloors: { egg: "likely", milk: "likely" } },
    { term: "biscoito", lang: "pt", floor: "likely" },
    { term: "torta", lang: "pt", floor: "likely" },
    { term: "torrada", lang: "pt", floor: "likely" },
    { term: "rissole", lang: "pt", floor: "likely" },
    { term: "risoles", lang: "pt", floor: "likely" },
    // JA
    { term: "小麦", lang: "ja", floor: "stated", match: "substring" },
    { term: "パン", lang: "ja", floor: "likely", match: "substring", unless: ["パンナコッタ", "フライパン"] },
    { term: "パン粉", lang: "ja", floor: "stated", match: "substring" },
    { term: "うどん", lang: "ja", floor: "stated", match: "substring" },
    { term: "ラーメン", lang: "ja", floor: "likely", match: "substring", alsoFloors: { soy: "likely", egg: "possible", fish: "possible" } },
    { term: "そば", lang: "ja", floor: "likely", match: "substring" },
    { term: "蕎麦", lang: "ja", floor: "likely", match: "substring" },
    { term: "そうめん", lang: "ja", floor: "stated", match: "substring" },
    { term: "餃子", lang: "ja", floor: "likely", match: "substring", alsoFloors: { soy: "likely" } },
    { term: "ギョーザ", lang: "ja", floor: "likely", match: "substring", alsoFloors: { soy: "likely" } },
    { term: "お好み焼き", lang: "ja", floor: "likely", match: "substring", alsoFloors: { egg: "likely", fish: "likely", soy: "likely" } },
    { term: "麺", lang: "ja", floor: "possible", match: "substring" },
    { term: "カレー", lang: "ja", floor: "likely", match: "substring", alsoFloors: { milk: "possible" }, note: "Japanese curry roux is wheat-thickened" },
    // AR
    { term: "قمح", lang: "ar", floor: "stated", match: "substring" },
    { term: "طحين", lang: "ar", floor: "likely", match: "substring", unless: ["طحينة", "طحينية"] },
    { term: "دقيق", lang: "ar", floor: "likely", match: "substring" },
    { term: "خبز", lang: "ar", floor: "likely", match: "substring" },
    { term: "برغل", lang: "ar", floor: "stated", match: "substring" },
    { term: "فريكة", lang: "ar", floor: "stated", match: "substring" },
    { term: "معجنات", lang: "ar", floor: "likely", match: "substring" },
    { term: "فطائر", lang: "ar", floor: "likely", match: "substring" },
    { term: "فطاير", lang: "ar", floor: "likely", match: "substring" },
    { term: "مناقيش", lang: "ar", floor: "likely", match: "substring", alsoFloors: { sesame: "possible" } },
    { term: "منقوشة", lang: "ar", floor: "likely", match: "substring", alsoFloors: { sesame: "possible" } },
    { term: "كبة", lang: "ar", floor: "likely", match: "substring", alsoFloors: { tree_nuts: "possible" } },
    { term: "تبولة", lang: "ar", floor: "likely", match: "substring" },
    { term: "فتوش", lang: "ar", floor: "likely", match: "substring" },
    { term: "سمبوسك", lang: "ar", floor: "likely", match: "substring" },
    { term: "khubz", lang: "multi", floor: "likely" },
    { term: "kibbeh", lang: "multi", floor: "likely", alsoFloors: { tree_nuts: "possible" } },
    { term: "kibbe", lang: "multi", floor: "likely", alsoFloors: { tree_nuts: "possible" } },
    { term: "quibe", lang: "pt", floor: "likely" },
    { term: "tabbouleh", lang: "multi", floor: "likely" },
    { term: "tabule", lang: "multi", floor: "likely" },
    { term: "fattoush", lang: "multi", floor: "likely" },
    { term: "manakish", lang: "multi", floor: "likely", alsoFloors: { sesame: "possible", milk: "possible" } },
    { term: "manaeesh", lang: "multi", floor: "likely", alsoFloors: { sesame: "possible", milk: "possible" } },
    { term: "fatayer", lang: "multi", floor: "likely" },
    { term: "sambousek", lang: "multi", floor: "likely" },
    { term: "samosa", lang: "multi", floor: "likely" },
  ],

  soy: [
    { term: "soy", lang: "en", floor: "stated", note: "ES 'soy' = 'I am'; rare on menus, accepted FP" },
    { term: "soya", lang: "multi", floor: "stated" },
    { term: "soybean", lang: "en", floor: "stated" },
    { term: "soy sauce", lang: "en", floor: "stated", alsoFloors: { wheat: "likely" } },
    { term: "shoyu", lang: "multi", floor: "stated", alsoFloors: { wheat: "likely" } },
    { term: "tamari", lang: "multi", floor: "stated", alsoFloors: { wheat: "possible" } },
    { term: "tofu", lang: "multi", floor: "stated" },
    { term: "edamame", lang: "multi", floor: "stated" },
    { term: "miso", lang: "multi", floor: "stated", alsoFloors: { fish: "possible", gluten_cereals: "possible" } },
    { term: "tempeh", lang: "multi", floor: "stated" },
    { term: "natto", lang: "multi", floor: "stated" },
    { term: "hoisin", lang: "multi", floor: "likely", alsoFloors: { wheat: "likely", sesame: "possible" } },
    { term: "black bean sauce", lang: "en", floor: "likely", alsoFloors: { wheat: "likely" } },
    { term: "ponzu", lang: "multi", floor: "likely", alsoFloors: { wheat: "likely", fish: "possible" } },
    { term: "yuba", lang: "multi", floor: "stated" },
    // ES / PT
    { term: "soja", lang: "multi", floor: "stated" },
    { term: "salsa de soja", lang: "es", floor: "stated", alsoFloors: { wheat: "likely" } },
    { term: "salsa de soya", lang: "es", floor: "stated", alsoFloors: { wheat: "likely" } },
    { term: "molho de soja", lang: "pt", floor: "stated", alsoFloors: { wheat: "likely" } },
    { term: "molho shoyu", lang: "pt", floor: "stated", alsoFloors: { wheat: "likely" } },
    // JA
    { term: "醤油", lang: "ja", floor: "stated", match: "substring", alsoFloors: { wheat: "likely" } },
    { term: "醬油", lang: "ja", floor: "stated", match: "substring", alsoFloors: { wheat: "likely" } },
    { term: "しょうゆ", lang: "ja", floor: "stated", match: "substring", alsoFloors: { wheat: "likely" } },
    { term: "味噌", lang: "ja", floor: "stated", match: "substring" },
    { term: "みそ", lang: "ja", floor: "stated", match: "substring" },
    { term: "豆腐", lang: "ja", floor: "stated", match: "substring" },
    { term: "とうふ", lang: "ja", floor: "stated", match: "substring" },
    { term: "大豆", lang: "ja", floor: "stated", match: "substring" },
    { term: "枝豆", lang: "ja", floor: "stated", match: "substring" },
    { term: "納豆", lang: "ja", floor: "stated", match: "substring" },
    { term: "油揚げ", lang: "ja", floor: "stated", match: "substring" },
    { term: "厚揚げ", lang: "ja", floor: "stated", match: "substring" },
    { term: "豆乳", lang: "ja", floor: "stated", match: "substring" },
    { term: "照り焼き", lang: "ja", floor: "likely", match: "substring", alsoFloors: { wheat: "likely" } },
    { term: "照焼", lang: "ja", floor: "likely", match: "substring", alsoFloors: { wheat: "likely" } },
    { term: "ポン酢", lang: "ja", floor: "likely", match: "substring", alsoFloors: { wheat: "likely", fish: "possible" } },
    // AR
    { term: "صويا", lang: "ar", floor: "stated", match: "substring" },
  ],

  sesame: [
    { term: "sesame", lang: "en", floor: "stated" },
    { term: "tahini", lang: "multi", floor: "stated" },
    { term: "tahina", lang: "multi", floor: "stated" },
    { term: "tahine", lang: "multi", floor: "stated" },
    { term: "zaatar", lang: "multi", floor: "likely", note: "normalized from za'atar" },
    { term: "za atar", lang: "multi", floor: "likely" },
    { term: "furikake", lang: "multi", floor: "likely", alsoFloors: { fish: "possible", soy: "possible" } },
    { term: "gomasio", lang: "multi", floor: "stated" },
    { term: "goma", lang: "multi", floor: "stated" },
    { term: "benne", lang: "en", floor: "stated" },
    { term: "til", lang: "multi", floor: "stated", note: "Hindi/Urdu 'sesame'" },
    { term: "simsim", lang: "multi", floor: "stated" },
    // ES / PT
    { term: "sesamo", lang: "multi", floor: "stated" },
    { term: "ajonjoli", lang: "es", floor: "stated" },
    { term: "gergelim", lang: "pt", floor: "stated" },
    // JA
    { term: "ごま", lang: "ja", floor: "stated", match: "substring" },
    { term: "胡麻", lang: "ja", floor: "stated", match: "substring" },
    { term: "ゴマ", lang: "ja", floor: "stated", match: "substring" },
    // AR
    { term: "سمسم", lang: "ar", floor: "stated", match: "substring" },
    { term: "طحينة", lang: "ar", floor: "stated", match: "substring" },
    { term: "طحينية", lang: "ar", floor: "stated", match: "substring" },
    { term: "طحينه", lang: "ar", floor: "stated", match: "substring" },
    { term: "زعتر", lang: "ar", floor: "possible", match: "substring", note: "za'atar blend (sesame) or plain thyme" },
  ],

  gluten_cereals: [
    // wheat terms reach gluten_cereals through C-6; only non-wheat gluten sources here.
    { term: "barley", lang: "en", floor: "stated" },
    { term: "rye", lang: "en", floor: "stated" },
    { term: "oat", lang: "en", floor: "stated", note: "EU lists oats; contamination common" },
    { term: "oatmeal", lang: "en", floor: "stated" },
    { term: "granola", lang: "en", floor: "likely", alsoFloors: { tree_nuts: "possible" } },
    { term: "muesli", lang: "multi", floor: "likely", alsoFloors: { tree_nuts: "possible" } },
    { term: "malt", lang: "en", floor: "stated" },
    { term: "malt vinegar", lang: "en", floor: "stated" },
    { term: "beer", lang: "en", floor: "likely", unless: ["root beer", "ginger beer"] },
    { term: "ale", lang: "en", floor: "likely", unless: ["ginger ale"] },
    { term: "lager", lang: "en", floor: "likely" },
    { term: "stout", lang: "en", floor: "likely" },
    { term: "kamut", lang: "multi", floor: "stated" },
    { term: "triticale", lang: "multi", floor: "stated" },
    // ES
    { term: "cebada", lang: "es", floor: "stated" },
    { term: "centeno", lang: "es", floor: "stated" },
    { term: "avena", lang: "es", floor: "stated" },
    { term: "malta", lang: "multi", floor: "stated" },
    { term: "cerveza", lang: "es", floor: "likely" },
    { term: "gluten", lang: "multi", floor: "stated", note: "mentions inside free-from phrases fall to FREE_FROM_MENTION_FLOOR" },
    // PT
    { term: "cevada", lang: "pt", floor: "stated" },
    { term: "centeio", lang: "pt", floor: "stated" },
    { term: "aveia", lang: "pt", floor: "stated" },
    { term: "cerveja", lang: "pt", floor: "likely" },
    { term: "gluten", lang: "pt", floor: "stated" },
    // JA
    { term: "麦", lang: "ja", floor: "likely", match: "substring" },
    { term: "大麦", lang: "ja", floor: "stated", match: "substring" },
    { term: "ライ麦", lang: "ja", floor: "stated", match: "substring" },
    { term: "麦芽", lang: "ja", floor: "stated", match: "substring" },
    { term: "ビール", lang: "ja", floor: "likely", match: "substring" },
    // AR
    { term: "شعير", lang: "ar", floor: "stated", match: "substring" },
    { term: "شوفان", lang: "ar", floor: "stated", match: "substring" },
  ],

  celery: [
    { term: "celery", lang: "en", floor: "stated" },
    { term: "celeriac", lang: "en", floor: "stated" },
    { term: "celery salt", lang: "en", floor: "stated" },
    { term: "mirepoix", lang: "multi", floor: "likely" },
    { term: "bloody mary", lang: "en", floor: "likely" },
    { term: "stock", lang: "en", floor: "possible" },
    { term: "broth", lang: "en", floor: "possible" },
    { term: "soup", lang: "en", floor: "possible" },
    { term: "apio", lang: "es", floor: "stated" },
    { term: "caldo", lang: "multi", floor: "possible" },
    { term: "sopa", lang: "multi", floor: "possible" },
    { term: "aipo", lang: "pt", floor: "stated" },
    { term: "salsao", lang: "pt", floor: "stated" },
    { term: "セロリ", lang: "ja", floor: "stated", match: "substring" },
    { term: "كرفس", lang: "ar", floor: "stated", match: "substring" },
  ],

  mustard: [
    { term: "mustard", lang: "en", floor: "stated" },
    { term: "dijon", lang: "multi", floor: "stated" },
    { term: "mustard greens", lang: "en", floor: "stated" },
    { term: "vinaigrette", lang: "multi", floor: "possible" },
    { term: "remoulade", lang: "multi", floor: "possible" },
    { term: "deviled egg", lang: "en", floor: "likely" },
    { term: "sarson", lang: "multi", floor: "stated" },
    { term: "rai", lang: "multi", floor: "stated", note: "Hindi mustard seed; short, check FP in C18" },
    { term: "mostaza", lang: "es", floor: "stated" },
    { term: "mostarda", lang: "pt", floor: "stated" },
    { term: "からし", lang: "ja", floor: "stated", match: "substring" },
    { term: "辛子", lang: "ja", floor: "stated", match: "substring", unless: ["辛子明太子"] },
    { term: "マスタード", lang: "ja", floor: "stated", match: "substring" },
    { term: "خردل", lang: "ar", floor: "stated", match: "substring" },
  ],

  lupin: [
    { term: "lupin", lang: "en", floor: "stated" },
    { term: "lupine", lang: "en", floor: "stated" },
    { term: "lupini", lang: "multi", floor: "stated" },
    { term: "altramuz", lang: "es", floor: "stated" },
    { term: "altramuces", lang: "es", floor: "stated" },
    { term: "chocho", lang: "es", floor: "stated", note: "Andean lupin" },
    { term: "tremoco", lang: "pt", floor: "stated" },
    { term: "tremocos", lang: "pt", floor: "stated" },
    { term: "ترمس", lang: "ar", floor: "stated", match: "substring" },
    { term: "termos", lang: "multi", floor: "stated" },
  ],

  molluscs: [
    { term: "clam", lang: "en", floor: "stated" },
    { term: "mussel", lang: "en", floor: "stated" },
    { term: "oyster", lang: "en", floor: "stated", unless: ["oyster mushroom", "oyster sauce"] },
    { term: "oyster sauce", lang: "en", floor: "likely" },
    { term: "scallop", lang: "en", floor: "stated" },
    { term: "squid", lang: "en", floor: "stated" },
    { term: "calamari", lang: "multi", floor: "stated" },
    { term: "octopus", lang: "en", floor: "stated" },
    { term: "cuttlefish", lang: "en", floor: "stated" },
    { term: "snail", lang: "en", floor: "stated" },
    { term: "escargot", lang: "multi", floor: "stated" },
    { term: "abalone", lang: "en", floor: "stated" },
    { term: "conch", lang: "en", floor: "stated" },
    { term: "whelk", lang: "en", floor: "stated" },
    { term: "cockle", lang: "en", floor: "stated" },
    { term: "ika", lang: "multi", floor: "stated" },
    { term: "tako", lang: "multi", floor: "stated" },
    { term: "hotate", lang: "multi", floor: "stated" },
    // ES
    { term: "almeja", lang: "es", floor: "stated" },
    { term: "mejillon", lang: "es", floor: "stated" },
    { term: "mejillones", lang: "es", floor: "stated" },
    { term: "ostra", lang: "multi", floor: "stated" },
    { term: "ostion", lang: "es", floor: "stated" },
    { term: "vieira", lang: "multi", floor: "stated" },
    { term: "calamar", lang: "es", floor: "stated" },
    { term: "calamares", lang: "es", floor: "stated" },
    { term: "pulpo", lang: "es", floor: "stated" },
    { term: "sepia", lang: "es", floor: "stated" },
    { term: "chipiron", lang: "es", floor: "stated" },
    { term: "chipirones", lang: "es", floor: "stated" },
    { term: "caracol", lang: "multi", floor: "stated" },
    { term: "berberecho", lang: "es", floor: "stated" },
    { term: "navaja", lang: "es", floor: "stated" },
    { term: "choros", lang: "es", floor: "stated" },
    { term: "salsa de ostion", lang: "es", floor: "likely" },
    // PT
    { term: "ameijoa", lang: "pt", floor: "stated" },
    { term: "mexilhao", lang: "pt", floor: "stated" },
    { term: "mexilhoes", lang: "pt", floor: "stated" },
    { term: "lula", lang: "pt", floor: "stated" },
    { term: "polvo", lang: "pt", floor: "stated", unless: ["en polvo"], note: "ES 'polvo' = powder" },
    { term: "choco", lang: "pt", floor: "stated", unless: ["choco chip", "choco lava", "choco cake", "choco brownie", "choco crispy", "choco taco"], note: "PT cuttlefish; EN/ES slang for chocolate: known FP" },
    { term: "berbigao", lang: "pt", floor: "stated" },
    { term: "sururu", lang: "pt", floor: "stated" },
    { term: "molho de ostra", lang: "pt", floor: "likely" },
    // JA
    { term: "イカ", lang: "ja", floor: "stated", match: "substring" },
    { term: "いか", lang: "ja", floor: "stated", match: "substring", unless: ["いかが"] },
    { term: "烏賊", lang: "ja", floor: "stated", match: "substring" },
    { term: "たこ", lang: "ja", floor: "stated", match: "substring" },
    { term: "タコ", lang: "ja", floor: "stated", match: "substring", unless: ["タコス"] },
    { term: "蛸", lang: "ja", floor: "stated", match: "substring" },
    { term: "ほたて", lang: "ja", floor: "stated", match: "substring" },
    { term: "ホタテ", lang: "ja", floor: "stated", match: "substring" },
    { term: "帆立", lang: "ja", floor: "stated", match: "substring" },
    { term: "牡蠣", lang: "ja", floor: "stated", match: "substring" },
    { term: "カキ", lang: "ja", floor: "stated", match: "substring", unless: ["カキ氷"] },
    { term: "あさり", lang: "ja", floor: "stated", match: "substring" },
    { term: "はまぐり", lang: "ja", floor: "stated", match: "substring" },
    { term: "しじみ", lang: "ja", floor: "stated", match: "substring" },
    { term: "ムール貝", lang: "ja", floor: "stated", match: "substring" },
    { term: "貝", lang: "ja", floor: "stated", match: "substring" },
    { term: "オイスターソース", lang: "ja", floor: "likely", match: "substring" },
    // AR
    { term: "حبار", lang: "ar", floor: "stated", match: "substring" },
    { term: "كاليماري", lang: "ar", floor: "stated", match: "substring" },
    { term: "أخطبوط", lang: "ar", floor: "stated", match: "substring" },
    { term: "محار", lang: "ar", floor: "stated", match: "substring" },
    { term: "بلح البحر", lang: "ar", floor: "stated", match: "substring" },
  ],

  sulphites: [
    { term: "sulphite", lang: "en", floor: "stated" },
    { term: "sulfite", lang: "en", floor: "stated" },
    { term: "wine", lang: "en", floor: "likely", unless: ["wine vinegar"] },
    { term: "wine vinegar", lang: "en", floor: "possible" },
    { term: "sherry", lang: "en", floor: "likely" },
    { term: "marsala", lang: "multi", floor: "likely" },
    { term: "vermouth", lang: "multi", floor: "likely" },
    { term: "prosecco", lang: "multi", floor: "likely" },
    { term: "champagne", lang: "multi", floor: "likely" },
    { term: "dried fruit", lang: "en", floor: "possible" },
    { term: "raisin", lang: "en", floor: "possible" },
    { term: "dried apricot", lang: "en", floor: "likely" },
    { term: "pickled", lang: "en", floor: "possible" },
    { term: "vinegar", lang: "en", floor: "possible" },
    { term: "mirin", lang: "multi", floor: "possible" },
    { term: "sake", lang: "multi", floor: "possible" },
    { term: "sulfito", lang: "multi", floor: "stated" },
    { term: "vino", lang: "es", floor: "likely" },
    { term: "jerez", lang: "es", floor: "likely" },
    { term: "pasas", lang: "es", floor: "possible" },
    { term: "vinagre", lang: "multi", floor: "possible" },
    { term: "vinho", lang: "pt", floor: "likely" },
    { term: "passas", lang: "pt", floor: "possible" },
    { term: "ワイン", lang: "ja", floor: "likely", match: "substring" },
    { term: "みりん", lang: "ja", floor: "possible", match: "substring" },
    { term: "日本酒", lang: "ja", floor: "possible", match: "substring" },
  ],
};

// ---------------------------------------------------------------------------------------------
// 2. High-risk dish patterns (ARR §1.2 plus v1 extras). Floor applies in all four C-4 fields.
// ---------------------------------------------------------------------------------------------

export const HIGH_RISK_PATTERNS: HighRiskPattern[] = [
  {
    id: "pesto", origin: "ARR-1.2",
    terms: [{ term: "pesto", lang: "multi" }, { term: "pistou", lang: "multi" }, { term: "ペスト", lang: "ja", match: "substring" }, { term: "ジェノベーゼ", lang: "ja", match: "substring" }, { term: "genovese", lang: "multi" }],
    floors: { tree_nuts: "likely", milk: "likely" },
    evidence: "pesto is usually made with pine nuts and parmesan",
  },
  {
    id: "peanut_dishes", origin: "ARR-1.2",
    terms: [
      { term: "satay", lang: "multi" }, { term: "sate", lang: "multi" }, { term: "pad thai", lang: "multi" }, { term: "phad thai", lang: "multi" },
      { term: "kung pao", lang: "multi" }, { term: "kung po", lang: "multi" }, { term: "gong bao", lang: "multi" },
      { term: "gado gado", lang: "multi" }, { term: "maafe", lang: "multi" }, { term: "mafe", lang: "multi" }, { term: "peanut stew", lang: "en" },
      { term: "massaman", lang: "multi" },
      { term: "サテ", lang: "ja", match: "substring" }, { term: "パッタイ", lang: "ja", match: "substring" }, { term: "宮保", lang: "ja", match: "substring" },
    ],
    floors: { peanuts: "likely" },
    evidence: "this dish is usually made with peanuts",
    note: "massaman is a v1 addition to the ARR row; pad thai also gets fish via thai_vietnamese_curry_salad when cuisine is thai",
  },
  {
    id: "battered_breaded", origin: "ARR-1.2",
    terms: [
      { term: "tempura", lang: "multi" }, { term: "katsu", lang: "multi" }, { term: "tonkatsu", lang: "multi" }, { term: "fried calamari", lang: "en" },
      { term: "battered", lang: "en" }, { term: "breaded", lang: "en" }, { term: "breading", lang: "en" }, { term: "schnitzel", lang: "multi" }, { term: "beer battered", lang: "en" },
      { term: "milanesa", lang: "es" }, { term: "a la milanesa", lang: "es" }, { term: "rebozado", lang: "es" }, { term: "empanizado", lang: "es" }, { term: "apanado", lang: "es" },
      { term: "a la romana", lang: "es" }, { term: "calamares fritos", lang: "es" },
      { term: "a milanesa", lang: "pt" }, { term: "empanado", lang: "pt" }, { term: "a dore", lang: "pt" }, { term: "lula frita", lang: "pt" }, { term: "a passarinho", lang: "pt" },
      { term: "天ぷら", lang: "ja", match: "substring" }, { term: "天麩羅", lang: "ja", match: "substring" }, { term: "てんぷら", lang: "ja", match: "substring" },
      { term: "天丼", lang: "ja", match: "substring" }, { term: "とんかつ", lang: "ja", match: "substring" }, { term: "カツ", lang: "ja", match: "substring" },
      { term: "フライ", lang: "ja", match: "substring" },
    ],
    unless: ["カツオ", "フライパン", "フライドポテト"],
    floors: { wheat: "likely", egg: "likely" },
    evidence: "batter or breading is usually made with wheat flour and egg",
    note: "calamari -> molluscs stated comes from INGREDIENT_TERMS; 'a passarinho' is chicken bits, battered or dusted [Verify]",
  },
  {
    id: "caesar", origin: "ARR-1.2",
    terms: [{ term: "caesar", lang: "multi" }, { term: "cesar", lang: "multi" }, { term: "シーザー", lang: "ja", match: "substring" }, { term: "سيزر", lang: "ar", match: "substring" }],
    unless: ["julius caesar", "cesar chavez"],
    floors: { fish: "likely", egg: "likely", milk: "likely", wheat: "possible" },
    evidence: "Caesar dressing is usually made with anchovy, egg and parmesan",
    note: "wheat possible (croutons) is a v1 addition",
  },
  {
    id: "teriyaki_glaze", origin: "ARR-1.2",
    terms: [
      { term: "teriyaki", lang: "multi" }, { term: "soy glazed", lang: "en" }, { term: "soy glaze", lang: "en" }, { term: "asian glaze", lang: "en" },
      { term: "glaseado de soja", lang: "es" }, { term: "glaceado de soja", lang: "pt" }, { term: "照り焼き", lang: "ja", match: "substring" }, { term: "照焼", lang: "ja", match: "substring" },
      { term: "テリヤキ", lang: "ja", match: "substring" },
    ],
    floors: { soy: "likely", wheat: "likely" },
    evidence: "teriyaki and soy glazes are usually made with soy sauce, which contains wheat",
  },
  {
    id: "sesame_dips", origin: "ARR-1.2",
    terms: [
      { term: "hummus", lang: "multi" }, { term: "houmous", lang: "multi" }, { term: "homus", lang: "multi" }, { term: "humus", lang: "multi" }, { term: "humus", lang: "pt" },
      { term: "tahini", lang: "multi" }, { term: "baba ghanoush", lang: "multi" }, { term: "baba ganoush", lang: "multi" }, { term: "babaganuche", lang: "multi" },
      { term: "mutabbal", lang: "multi" }, { term: "moutabal", lang: "multi" }, { term: "halva", lang: "multi" }, { term: "halwa", lang: "multi" }, { term: "halawa", lang: "multi" },
      { term: "حمص", lang: "ar", match: "substring" }, { term: "بابا غنوج", lang: "ar", match: "substring" }, { term: "متبل", lang: "ar", match: "substring" }, { term: "حلاوة", lang: "ar", match: "substring" },
      { term: "フムス", lang: "ja", match: "substring" },
    ],
    floors: { sesame: "likely" },
    evidence: "this dish is usually made with tahini (sesame paste)",
    note: "AR حمص also means plain chickpeas: accepted over-warning; Indian halwa is often sesame-free: accepted over-warning [Verify Rosa]",
  },
  {
    id: "egg_sauces", origin: "ARR-1.2",
    terms: [
      { term: "aioli", lang: "multi" }, { term: "mayo", lang: "en" }, { term: "mayonnaise", lang: "multi" }, { term: "remoulade", lang: "multi" },
      { term: "tartar sauce", lang: "en" }, { term: "tartare sauce", lang: "en" }, { term: "salsa tartara", lang: "es" }, { term: "molho tartaro", lang: "pt" },
      { term: "alioli", lang: "es" }, { term: "allioli", lang: "es" }, { term: "mayonesa", lang: "es" }, { term: "maionese", lang: "pt" },
      { term: "タルタル", lang: "ja", match: "substring" }, { term: "マヨ", lang: "ja", match: "substring" }, { term: "مايونيز", lang: "ar", match: "substring" },
    ],
    floors: { egg: "likely" },
    evidence: "this sauce is usually made with egg",
    note: "aioli/mayo also hit INGREDIENT_TERMS.egg at stated in menu text",
  },
  {
    id: "bisque", origin: "ARR-1.2",
    terms: [{ term: "bisque", lang: "multi" }, { term: "ビスク", lang: "ja", match: "substring" }],
    floors: { crustacean_shellfish: "likely", milk: "likely", celery: "possible", sulphites: "possible" },
    evidence: "bisque is usually made from shellfish stock with cream",
  },
  {
    id: "thai_vietnamese_curry_salad", origin: "ARR-1.2",
    terms: [
      { term: "curry", lang: "en" }, { term: "salad", lang: "en" }, { term: "green curry", lang: "en" }, { term: "red curry", lang: "en" }, { term: "yellow curry", lang: "en" },
      { term: "panang", lang: "multi" }, { term: "phanaeng", lang: "multi" }, { term: "gaeng", lang: "multi" }, { term: "kaeng", lang: "multi" },
      { term: "larb", lang: "multi" }, { term: "laab", lang: "multi" }, { term: "larp", lang: "multi" }, { term: "yum", lang: "multi" }, { term: "yam", lang: "multi" },
      { term: "tom yum", lang: "multi" }, { term: "tom yam", lang: "multi" }, { term: "tom kha", lang: "multi" },
      { term: "nuoc cham", lang: "multi" }, { term: "goi", lang: "multi" }, { term: "pho", lang: "multi" }, { term: "bun", lang: "multi" }, { term: "banh xeo", lang: "multi" },
      { term: "pad thai", lang: "multi" }, { term: "pad kra pao", lang: "multi" }, { term: "krapow", lang: "multi" },
      { term: "ensalada", lang: "es" }, { term: "salada", lang: "pt" }, { term: "カレー", lang: "ja", match: "substring" }, { term: "サラダ", lang: "ja", match: "substring" },
    ],
    requiresCuisine: ["thai", "vietnamese", "lao", "cambodian"],
    floors: { fish: "likely" },
    evidence: "Thai and Vietnamese curries, salads and sauces are usually made with fish sauce",
  },
  {
    id: "som_tam", origin: "ARR-1.2",
    terms: [{ term: "som tam", lang: "multi" }, { term: "som tum", lang: "multi" }, { term: "papaya salad", lang: "en" }, { term: "ensalada de papaya", lang: "es" }, { term: "salada de mamao", lang: "pt" }, { term: "ソムタム", lang: "ja", match: "substring" }],
    floors: { fish: "likely", peanuts: "likely", crustacean_shellfish: "possible" },
    evidence: "som tam usually has fish sauce and peanuts, often dried shrimp",
  },
  {
    id: "baklava", origin: "ARR-1.2",
    terms: [{ term: "baklava", lang: "multi" }, { term: "baklawa", lang: "multi" }, { term: "بقلاوة", lang: "ar", match: "substring" }, { term: "バクラヴァ", lang: "ja", match: "substring" }],
    floors: { tree_nuts: "likely", wheat: "likely", milk: "likely" },
    evidence: "baklava is usually made with nuts, wheat pastry and butter",
  },
  {
    id: "mole", origin: "ARR-1.2",
    terms: [{ term: "mole", lang: "es" }, { term: "mole poblano", lang: "es" }, { term: "mole negro", lang: "es" }, { term: "pipian", lang: "es" }, { term: "モレ", lang: "ja", match: "substring" }],
    unless: ["guacamole"],
    floors: { peanuts: "possible", tree_nuts: "possible", sesame: "possible", wheat: "possible", milk: "possible" },
    evidence: "mole recipes vary; many use peanuts, nuts, sesame or bread",
    note: "wheat and milk possible are v1 additions (bread, chocolate) [Verify Rosa]; 'mole' as English 'mole' rarely on menus",
  },
  {
    id: "nut_preparations", origin: "ARR-1.2",
    terms: [
      { term: "romesco", lang: "multi" }, { term: "marzipan", lang: "multi" }, { term: "mazapan", lang: "es" }, { term: "macapao", lang: "pt" },
      { term: "praline", lang: "multi" }, { term: "praline", lang: "es" }, { term: "frangipane", lang: "multi" }, { term: "korma", lang: "multi" },
      { term: "muhammara", lang: "multi" }, { term: "محمرة", lang: "ar", match: "substring" }, { term: "マジパン", lang: "ja", match: "substring" }, { term: "プラリネ", lang: "ja", match: "substring" },
    ],
    floors: { tree_nuts: "likely" },
    evidence: "this is usually made with almonds or other tree nuts",
    note: "muhammara is a v1 addition (walnuts; also wheat via breadcrumbs, see muhammara_wheat)",
  },
  {
    id: "seafood_rice_xo", origin: "ARR-1.2",
    terms: [
      { term: "paella", lang: "multi" }, { term: "fried rice", lang: "en" }, { term: "arroz frito", lang: "es" }, { term: "arroz chaufa", lang: "es" }, { term: "chaufa", lang: "es" },
      { term: "arroz de marisco", lang: "pt" }, { term: "arroz a la marinera", lang: "es" }, { term: "fideua", lang: "es" },
      { term: "xo sauce", lang: "en" }, { term: "salsa xo", lang: "es" }, { term: "molho xo", lang: "pt" },
      { term: "炒飯", lang: "ja", match: "substring" }, { term: "チャーハン", lang: "ja", match: "substring" }, { term: "パエリア", lang: "ja", match: "substring" }, { term: "XO醤", lang: "ja", match: "substring" },
      { term: "khao pad", lang: "multi" }, { term: "nasi goreng", lang: "multi" },
    ],
    floors: { crustacean_shellfish: "possible", molluscs: "possible", egg: "possible", soy: "possible" },
    evidence: "seafood rice and fried rice often include shrimp or shellfish",
    note: "ARR row says molluscs possible for paella; v1 applies it to the whole row (over-warning). egg/soy possible for fried rice are v1 additions",
  },
  {
    id: "xo_sauce_strict", origin: "v1-extra",
    terms: [{ term: "xo sauce", lang: "en" }, { term: "salsa xo", lang: "es" }, { term: "molho xo", lang: "pt" }, { term: "XO醤", lang: "ja", match: "substring" }],
    floors: { crustacean_shellfish: "likely", molluscs: "likely", fish: "possible", soy: "likely" },
    evidence: "XO sauce is usually made with dried shrimp and dried scallop",
    note: "raises ARR's 'possible' to 'likely' for the sauce itself (standard recipe); stricter wins",
  },
  {
    id: "oyster_sauce", origin: "ARR-1.2",
    terms: [
      { term: "oyster sauce", lang: "en" }, { term: "salsa de ostion", lang: "es" }, { term: "salsa de ostras", lang: "es" }, { term: "molho de ostra", lang: "pt" },
      { term: "オイスターソース", lang: "ja", match: "substring" }, { term: "蠔油", lang: "ja", match: "substring" }, { term: "صلصة المحار", lang: "ar", match: "substring" },
      { term: "pad kra pao", lang: "multi" }, { term: "beef and broccoli", lang: "en" },
    ],
    floors: { molluscs: "likely", soy: "possible", wheat: "possible" },
    evidence: "oyster sauce is made from oyster extract",
    note: "pad kra pao / beef and broccoli are v1 additions [Verify Rosa]",
  },
  {
    id: "egg_pasta", origin: "ARR-1.2",
    terms: [
      { term: "carbonara", lang: "multi" }, { term: "fresh pasta", lang: "en" }, { term: "egg noodle", lang: "en" }, { term: "pasta fresca", lang: "multi" },
      { term: "massa fresca", lang: "pt" }, { term: "fideos de huevo", lang: "es" }, { term: "lo mein", lang: "multi" }, { term: "chow mein", lang: "multi" },
      { term: "カルボナーラ", lang: "ja", match: "substring" }, { term: "生パスタ", lang: "ja", match: "substring" },
    ],
    floors: { egg: "likely", wheat: "likely" },
    evidence: "fresh pasta and egg noodles are usually made with egg and wheat",
    note: "carbonara also milk likely via carbonara_cheese; lo mein/chow mein are v1 additions",
  },
  {
    id: "bakery_items", origin: "ARR-1.2",
    terms: [
      { term: "cake", lang: "en" }, { term: "pastry", lang: "en" }, { term: "pastries", lang: "en" }, { term: "cookie", lang: "en" }, { term: "brownie", lang: "en" },
      { term: "muffin", lang: "en" }, { term: "croissant", lang: "multi" }, { term: "danish", lang: "en" }, { term: "pie", lang: "en" }, { term: "tart", lang: "en" },
      { term: "scone", lang: "en" }, { term: "cheesecake", lang: "en" }, { term: "biscotti", lang: "multi" }, { term: "macaron", lang: "multi" }, { term: "cannoli", lang: "multi" },
      { term: "pastel", lang: "es" }, { term: "tarta", lang: "es" }, { term: "galleta", lang: "es" }, { term: "bizcocho", lang: "es" }, { term: "alfajor", lang: "es" }, { term: "postre", lang: "es" },
      { term: "bolo", lang: "pt" }, { term: "torta", lang: "pt" }, { term: "biscoito", lang: "pt" }, { term: "sobremesa", lang: "pt" }, { term: "cupcake", lang: "en" },
      { term: "ケーキ", lang: "ja", match: "substring" }, { term: "クッキー", lang: "ja", match: "substring" }, { term: "タルト", lang: "ja", match: "substring" },
      { term: "معمول", lang: "ar", match: "substring" }, { term: "كنافة", lang: "ar", match: "substring" }, { term: "حلويات", lang: "ar", match: "substring" },
      { term: "maamoul", lang: "multi" }, { term: "knafeh", lang: "multi" }, { term: "kunafa", lang: "multi" }, { term: "basbousa", lang: "multi" },
      { term: "donut", lang: "en" }, { term: "doughnut", lang: "en" }, { term: "waffle", lang: "en" }, // Helen step-5 rule B5: tighten only
    ],
    // v1.1: seafood cakes are not bakery. Helen step-5 rule B1: rice cakes are not bakery (rice_cakes row keeps tree_nuts possible). Span-masked, so "rice cake with chocolate cake" still hits.
    unless: ["pastel de nata", "fish cake", "fish cakes", "crab cake", "crab cakes", "rice cake", "rice cakes", "tteok", "mochi"],
    floors: { tree_nuts: "possible", wheat: "likely" },
    evidence: "baked goods and desserts may contain nuts or share equipment with them",
    note: "ARR row is tree_nuts possible; wheat likely is v1 addition (most baked goods). Dish-level complement to the C-6 section rule",
  },
  {
    id: "rice_cakes", origin: "v1-extra",
    terms: [
      { term: "rice cake", lang: "en" }, { term: "rice cakes", lang: "en" }, { term: "mochi", lang: "multi" }, { term: "daifuku", lang: "multi" },
      { term: "tteok", lang: "multi" }, { term: "nian gao", lang: "multi" }, { term: "大福", lang: "ja", match: "substring" },
    ],
    floors: { tree_nuts: "possible" },
    evidence: "rice-cake sweets may share equipment with nut sweets",
    note: "Helen step-5 B2: no wheat floor (rice flour); tree_nuts possible kept (gold as-03 Mochi). Bare 餅 left out as too broad [Verify Rosa]",
  },
  {
    id: "tteokbokki", origin: "v1-extra",
    terms: [
      { term: "tteokbokki", lang: "multi" }, { term: "topokki", lang: "multi" }, { term: "ddeokbokki", lang: "multi" },
      { term: "떡볶이", lang: "multi", match: "substring" },
    ],
    floors: { wheat: "likely" },
    evidence: "tteokbokki often has wheat (gochujang, fish cakes or wheat rice cakes)",
    note: "Helen step-5 B3: tightens Rosa's possible to likely [Verify Rosa]",
  },
  {
    id: "carbonara_cheese", origin: "v1-extra",
    terms: [{ term: "carbonara", lang: "multi" }, { term: "カルボナーラ", lang: "ja", match: "substring" }],
    floors: { milk: "likely" },
    evidence: "carbonara is usually finished with pecorino or parmesan",
  },
  {
    id: "muhammara_wheat", origin: "v1-extra",
    terms: [{ term: "muhammara", lang: "multi" }, { term: "محمرة", lang: "ar", match: "substring" }],
    floors: { wheat: "likely" },
    evidence: "muhammara is usually thickened with breadcrumbs",
  },
  {
    id: "chinese_fried_sauced", origin: "v1-extra",
    terms: [
      { term: "general tso", lang: "en" }, { term: "orange chicken", lang: "en" }, { term: "sweet and sour", lang: "en" }, { term: "sesame chicken", lang: "en" },
      { term: "agridulce", lang: "es" }, { term: "agridoce", lang: "pt" }, { term: "酢豚", lang: "ja", match: "substring" },
    ],
    floors: { wheat: "likely", soy: "likely", egg: "possible" },
    evidence: "this dish is usually battered and sauced with soy sauce",
  },
  {
    id: "dan_dan_chili_crisp", origin: "v1-extra",
    terms: [{ term: "dan dan", lang: "multi" }, { term: "chili crisp", lang: "en" }, { term: "chilli crisp", lang: "en" }, { term: "担々麺", lang: "ja", match: "substring" }, { term: "担担麺", lang: "ja", match: "substring" }],
    floors: { peanuts: "possible", sesame: "likely", soy: "likely", wheat: "likely" },
    evidence: "dan dan noodles and chili crisp often contain sesame, soy and peanuts",
  },
  {
    id: "japanese_soups_dashi", origin: "v1-extra",
    terms: [{ term: "miso soup", lang: "en" }, { term: "味噌汁", lang: "ja", match: "substring" }, { term: "みそ汁", lang: "ja", match: "substring" }, { term: "agedashi", lang: "multi" }, { term: "揚げ出し", lang: "ja", match: "substring" }, { term: "takoyaki", lang: "multi" }, { term: "たこ焼き", lang: "ja", match: "substring" }, { term: "okonomiyaki", lang: "multi" }],
    floors: { fish: "likely", soy: "likely" },
    evidence: "usually made with dashi (bonito fish stock) and soy",
  },
  {
    id: "middle_eastern_fatteh_shawarma", origin: "v1-extra",
    terms: [
      { term: "fatteh", lang: "multi" }, { term: "fatta", lang: "multi" }, { term: "فتة", lang: "ar", match: "substring" },
      { term: "shawarma", lang: "multi" }, { term: "shawerma", lang: "multi" }, { term: "شاورما", lang: "ar", match: "substring" }, { term: "شاورمة", lang: "ar", match: "substring" },
      { term: "falafel", lang: "multi" }, { term: "فلافل", lang: "ar", match: "substring" }, { term: "طعمية", lang: "ar", match: "substring" },
    ],
    floors: { sesame: "likely", wheat: "possible", milk: "possible" },
    evidence: "usually served with tahini sauce and bread",
    note: "fatteh also milk likely (yogurt) and tree_nuts possible (pine nuts) [Verify Rosa]",
  },
  {
    id: "brazilian_coconut_seafood", origin: "v1-extra",
    terms: [{ term: "moqueca", lang: "pt" }, { term: "bobo", lang: "pt" }, { term: "vatapa", lang: "pt" }, { term: "acaraje", lang: "pt" }, { term: "caruru", lang: "pt" }],
    floors: { crustacean_shellfish: "possible", fish: "possible", peanuts: "possible", tree_nuts: "possible" },
    evidence: "Bahian dishes often use dried shrimp, fish, peanuts or cashews",
  },
  {
    id: "indian_nut_cream_curries", origin: "v1-extra",
    terms: [{ term: "tikka masala", lang: "multi" }, { term: "butter chicken", lang: "en" }, { term: "murgh makhani", lang: "multi" }, { term: "pasanda", lang: "multi" }, { term: "shahi", lang: "multi" }, { term: "navratan", lang: "multi" }, { term: "biryani", lang: "multi" }],
    floors: { milk: "likely", tree_nuts: "possible" },
    evidence: "these curries are often made with cream, butter or cashew paste",
  },
  {
    id: "mexican_nut_seed_sauces", origin: "v1-extra",
    terms: [{ term: "chiles en nogada", lang: "es" }, { term: "encacahuatado", lang: "es" }, { term: "salsa macha", lang: "es" }, { term: "horchata", lang: "es" }],
    floors: { tree_nuts: "possible", peanuts: "possible", sesame: "possible" },
    evidence: "these sauces and drinks often contain nuts, peanuts or seeds",
  },
];

// ---------------------------------------------------------------------------------------------
// 3. deep_fried lexicon (effective deep_fried = higher of stage B value and lexicon; yes > unclear > no)
// ---------------------------------------------------------------------------------------------

/** Phrases that look fried but are not fryer-cooked. A match inside one of these suppresses the generic fried terms. */
export const NOT_FRYER_PHRASES: { term: string; lang: LexLang; match?: MatchMode }[] = [
  { term: "stir fried", lang: "en" }, { term: "stir fry", lang: "en" }, { term: "pan fried", lang: "en" }, { term: "fried rice", lang: "en" },
  { term: "fried egg", lang: "en" }, { term: "refried beans", lang: "en" }, { term: "air fried", lang: "en" },
  { term: "arroz frito", lang: "es" }, { term: "huevo frito", lang: "es" }, { term: "frijoles refritos", lang: "es" }, { term: "salteado", lang: "es" },
  { term: "arroz frito", lang: "pt" }, { term: "ovo frito", lang: "pt" }, { term: "salteado", lang: "pt" },
  { term: "フライパン", lang: "ja", match: "substring" }, { term: "炒め", lang: "ja", match: "substring" }, { term: "炒飯", lang: "ja", match: "substring" },
];

export const DEEP_FRIED_TERMS: DeepFriedTerm[] = [
  // EN
  { term: "fried", lang: "en", value: "yes" }, { term: "deep fried", lang: "en", value: "yes" }, { term: "fritter", lang: "en", value: "yes" },
  { term: "battered", lang: "en", value: "yes" }, { term: "breaded", lang: "en", value: "yes" }, { term: "tempura", lang: "multi", value: "yes" },
  { term: "katsu", lang: "multi", value: "yes" }, { term: "tonkatsu", lang: "multi", value: "yes" }, { term: "karaage", lang: "multi", value: "yes" },
  { term: "fries", lang: "en", value: "yes" }, { term: "french fries", lang: "en", value: "yes" }, { term: "tots", lang: "en", value: "yes" },
  { term: "onion rings", lang: "en", value: "yes" }, { term: "nuggets", lang: "en", value: "yes" }, { term: "calamari", lang: "multi", value: "unclear" },
  { term: "schnitzel", lang: "multi", value: "yes" }, { term: "croquette", lang: "en", value: "yes" }, { term: "spring roll", lang: "en", value: "yes" },
  { term: "egg roll", lang: "en", value: "yes" }, { term: "samosa", lang: "multi", value: "yes" }, { term: "pakora", lang: "multi", value: "yes" },
  { term: "bhaji", lang: "multi", value: "yes" }, { term: "falafel", lang: "multi", value: "yes" }, { term: "churros", lang: "multi", value: "yes" },
  { term: "churro", lang: "multi", value: "yes" }, { term: "funnel cake", lang: "en", value: "yes" }, { term: "sopapilla", lang: "multi", value: "yes" },
  { term: "sopaipilla", lang: "multi", value: "yes" }, { term: "zeppole", lang: "multi", value: "yes" }, { term: "fried oreo", lang: "en", value: "yes" },
  { term: "doughnut", lang: "en", value: "yes" }, { term: "donut", lang: "en", value: "yes" }, { term: "beignet", lang: "multi", value: "yes" },
  { term: "chimichanga", lang: "multi", value: "yes" }, { term: "flautas", lang: "es", value: "yes" }, { term: "taquitos", lang: "es", value: "yes" },
  { term: "hush puppies", lang: "en", value: "yes" }, { term: "fish and chips", lang: "en", value: "yes" }, { term: "wings", lang: "en", value: "unclear" },
  { term: "crispy", lang: "en", value: "unclear" }, { term: "crunchy", lang: "en", value: "unclear" }, { term: "chips", lang: "en", value: "unclear" },
  { term: "empanada", lang: "es", value: "unclear" }, { term: "tostada", lang: "es", value: "unclear" }, { term: "wonton", lang: "multi", value: "unclear" },
  { term: "general tso", lang: "en", value: "yes" }, { term: "sweet and sour", lang: "en", value: "unclear" }, { term: "orange chicken", lang: "en", value: "yes" },
  { term: "cha gio", lang: "multi", value: "yes" }, { term: "agedashi", lang: "multi", value: "yes" }, { term: "kibbeh", lang: "multi", value: "unclear" },
  { term: "sambousek", lang: "multi", value: "yes" },
  // ES
  { term: "frito", lang: "es", value: "yes" }, { term: "frita", lang: "es", value: "yes" }, { term: "fritos", lang: "es", value: "yes" }, { term: "fritas", lang: "es", value: "yes" },
  { term: "fritura", lang: "es", value: "yes" }, { term: "frituras", lang: "es", value: "yes" }, { term: "rebozado", lang: "es", value: "yes" }, { term: "empanizado", lang: "es", value: "yes" },
  { term: "apanado", lang: "es", value: "yes" }, { term: "a la romana", lang: "es", value: "yes" }, { term: "bunuelos", lang: "es", value: "yes" }, { term: "croquetas", lang: "es", value: "yes" },
  { term: "papas fritas", lang: "es", value: "yes" }, { term: "patatas fritas", lang: "es", value: "yes" }, { term: "patatas bravas", lang: "es", value: "yes" },
  { term: "tequenos", lang: "es", value: "yes" }, { term: "chicharron", lang: "es", value: "yes" }, { term: "milanesa", lang: "es", value: "unclear" },
  { term: "tostones", lang: "es", value: "yes" }, { term: "frito", lang: "multi", value: "yes" },
  // PT
  { term: "frito", lang: "pt", value: "yes" }, { term: "frita", lang: "pt", value: "yes" }, { term: "fritos", lang: "pt", value: "yes" }, { term: "fritas", lang: "pt", value: "yes" },
  { term: "fritura", lang: "pt", value: "yes" }, { term: "empanado", lang: "pt", value: "yes" }, { term: "a milanesa", lang: "pt", value: "unclear" },
  { term: "batata frita", lang: "pt", value: "yes" }, { term: "pastel", lang: "pt", value: "yes" }, { term: "coxinha", lang: "pt", value: "yes" },
  { term: "bolinho", lang: "pt", value: "unclear" }, { term: "bolinho de bacalhau", lang: "pt", value: "yes" }, { term: "pastel de bacalhau", lang: "pt", value: "yes" },
  { term: "croquete", lang: "pt", value: "yes" }, { term: "rissole", lang: "pt", value: "yes" }, { term: "risoles", lang: "pt", value: "yes" },
  { term: "acaraje", lang: "pt", value: "yes" }, { term: "mandioca frita", lang: "pt", value: "yes" }, { term: "aipim frito", lang: "pt", value: "yes" },
  { term: "a passarinho", lang: "pt", value: "yes" }, { term: "torresmo", lang: "pt", value: "yes" }, { term: "a dore", lang: "pt", value: "yes" },
  // JA
  { term: "揚げ", lang: "ja", value: "yes", match: "substring" }, { term: "揚", lang: "ja", value: "yes", match: "substring" },
  { term: "天ぷら", lang: "ja", value: "yes", match: "substring" }, { term: "天麩羅", lang: "ja", value: "yes", match: "substring" }, { term: "てんぷら", lang: "ja", value: "yes", match: "substring" },
  { term: "天丼", lang: "ja", value: "yes", match: "substring" }, { term: "唐揚げ", lang: "ja", value: "yes", match: "substring" }, { term: "からあげ", lang: "ja", value: "yes", match: "substring" },
  { term: "カツ", lang: "ja", value: "yes", match: "substring", unless: ["カツオ"] }, { term: "とんかつ", lang: "ja", value: "yes", match: "substring" },
  { term: "フライ", lang: "ja", value: "yes", match: "substring", unless: ["フライパン"] }, { term: "コロッケ", lang: "ja", value: "yes", match: "substring" },
  { term: "竜田", lang: "ja", value: "yes", match: "substring" }, { term: "ポテト", lang: "ja", value: "unclear", match: "substring" },
  // AR
  { term: "مقلي", lang: "ar", value: "yes", match: "substring" }, { term: "مقلية", lang: "ar", value: "yes", match: "substring" },
  { term: "فلافل", lang: "ar", value: "yes", match: "substring" }, { term: "طعمية", lang: "ar", value: "yes", match: "substring" },
  { term: "سمبوسك", lang: "ar", value: "yes", match: "substring" }, { term: "بطاطا مقلية", lang: "ar", value: "yes", match: "substring" },
  { term: "maqli", lang: "multi", value: "yes" }, { term: "taameya", lang: "multi", value: "yes" },
];

// ---------------------------------------------------------------------------------------------
// 4. Section-name lexicon (matched on Section.name_original and its translation if present)
//    fried / snacks_often_fried -> effective deep_fried >= unclear for dishes in the section
//    bakery_dessert            -> C-6 tree_nuts >= possible for dishes in the section
// ---------------------------------------------------------------------------------------------

/** v1.1 (DRAFT): dish-name words for clearly non-fried drinks and frozen items. A dish whose own name matches skips ONLY the
 *  snacks_often_fried section floor (e.g. "SIDES AND SWEETS"). Explicit "fried" sections, and any fried term in the dish's own
 *  name or description, still apply. Not applied to baked goods or pies (a hand pie can be fried). */
export const NON_FRIED_ITEM_TERMS: { term: string; lang: LexLang; match?: MatchMode }[] = [
  { term: "milkshake", lang: "en" }, { term: "shake", lang: "en" }, { term: "shakes", lang: "en" }, { term: "smoothie", lang: "en" },
  { term: "float", lang: "en" }, { term: "lemonade", lang: "en" },
  { term: "ice cream", lang: "en" }, { term: "gelato", lang: "multi" }, { term: "sorbet", lang: "multi" },
  { term: "sundae", lang: "en" },
];

/** v1.1 (DRAFT): words that put a dish in a shared-equipment class for stage C rule C-5W. Matched on the PRINTED section name,
 *  name_original and description_original only (never model text). C-5W applies to peanuts, tree_nuts and sesame only. [Verify allergist] */
export const SHARED_EQUIPMENT_TERMS: { term: string; lang: LexLang; cls: "wok" | "blender" | "scoop"; match?: MatchMode }[] = [
  { term: "wok", lang: "multi", cls: "wok" }, { term: "stir fry", lang: "en", cls: "wok" }, { term: "stir fries", lang: "en", cls: "wok" },
  { term: "stir fried", lang: "en", cls: "wok" }, { term: "stir frying", lang: "en", cls: "wok" },
  { term: "smoothie", lang: "en", cls: "blender" }, { term: "shake", lang: "en", cls: "blender" }, { term: "milkshake", lang: "en", cls: "blender" },
  { term: "blended", lang: "en", cls: "blender" }, { term: "frappe", lang: "multi", cls: "blender" }, { term: "batido", lang: "es", cls: "blender" },
  { term: "licuado", lang: "es", cls: "blender" }, { term: "vitamina", lang: "pt", cls: "blender" },
  { term: "ice cream", lang: "en", cls: "scoop" }, { term: "gelato", lang: "multi", cls: "scoop" }, { term: "scoop", lang: "en", cls: "scoop" },
  { term: "sundae", lang: "en", cls: "scoop" }, { term: "helado", lang: "es", cls: "scoop" }, { term: "sorvete", lang: "pt", cls: "scoop" },
];

export const SECTION_TERMS: SectionTerm[] = [
  // fried
  { term: "fried", lang: "en", category: "fried" }, { term: "fry", lang: "en", category: "fried" }, { term: "tempura", lang: "multi", category: "fried" },
  { term: "fritos", lang: "es", category: "fried" }, { term: "frituras", lang: "es", category: "fried" }, { term: "fritura", lang: "multi", category: "fried" },
  { term: "fritas", lang: "multi", category: "fried" }, { term: "frituras", lang: "pt", category: "fried" },
  { term: "揚げ物", lang: "ja", category: "fried", match: "substring" }, { term: "揚物", lang: "ja", category: "fried", match: "substring" },
  { term: "フライ", lang: "ja", category: "fried", match: "substring" }, { term: "agemono", lang: "multi", category: "fried" },
  { term: "مقليات", lang: "ar", category: "fried", match: "substring" },
  // snacks often fried [Verify Rosa]
  { term: "bar snacks", lang: "en", category: "snacks_often_fried" }, { term: "snacks", lang: "en", category: "snacks_often_fried" },
  { term: "sides", lang: "en", category: "snacks_often_fried" }, { term: "tapas", lang: "es", category: "snacks_often_fried" },
  { term: "antojitos", lang: "es", category: "snacks_often_fried" }, { term: "botanas", lang: "es", category: "snacks_often_fried" },
  { term: "petiscos", lang: "pt", category: "snacks_often_fried" }, { term: "porcoes", lang: "pt", category: "snacks_often_fried" },
  { term: "salgados", lang: "pt", category: "snacks_often_fried" }, { term: "acompanhamentos", lang: "pt", category: "snacks_often_fried" },
  { term: "guarniciones", lang: "es", category: "snacks_often_fried" },
  // bakery / dessert
  { term: "dessert", lang: "en", category: "bakery_dessert" }, { term: "desserts", lang: "en", category: "bakery_dessert" }, { term: "sweets", lang: "en", category: "bakery_dessert" },
  { term: "bakery", lang: "en", category: "bakery_dessert" }, { term: "pastries", lang: "en", category: "bakery_dessert" }, { term: "pastry", lang: "en", category: "bakery_dessert" },
  { term: "cakes", lang: "en", category: "bakery_dessert" }, { term: "baked goods", lang: "en", category: "bakery_dessert" },
  { term: "postres", lang: "es", category: "bakery_dessert" }, { term: "postre", lang: "es", category: "bakery_dessert" }, { term: "dulces", lang: "es", category: "bakery_dessert" },
  { term: "panaderia", lang: "es", category: "bakery_dessert" }, { term: "pasteleria", lang: "es", category: "bakery_dessert" }, { term: "reposteria", lang: "es", category: "bakery_dessert" },
  { term: "bolleria", lang: "es", category: "bakery_dessert" },
  { term: "sobremesas", lang: "pt", category: "bakery_dessert" }, { term: "sobremesa", lang: "pt", category: "bakery_dessert" }, { term: "doces", lang: "pt", category: "bakery_dessert" },
  { term: "padaria", lang: "pt", category: "bakery_dessert" }, { term: "confeitaria", lang: "pt", category: "bakery_dessert" }, { term: "pastelaria", lang: "pt", category: "bakery_dessert" },
  { term: "bolos", lang: "pt", category: "bakery_dessert" },
  { term: "デザート", lang: "ja", category: "bakery_dessert", match: "substring" }, { term: "甘味", lang: "ja", category: "bakery_dessert", match: "substring" },
  { term: "スイーツ", lang: "ja", category: "bakery_dessert", match: "substring" }, { term: "ケーキ", lang: "ja", category: "bakery_dessert", match: "substring" },
  { term: "حلويات", lang: "ar", category: "bakery_dessert", match: "substring" }, { term: "حلو", lang: "ar", category: "bakery_dessert", match: "substring" },
  { term: "معجنات", lang: "ar", category: "bakery_dessert", match: "substring" },
];

// ---------------------------------------------------------------------------------------------
// 5. Vague names (ARR §1.2 last row). Match on name_original/name_translated AND description empty
//    -> every key ask (plus any floors). A C-3 vague dish also gets effective deep_fried = unclear (C6-15).
// ---------------------------------------------------------------------------------------------

export const VAGUE_NAME_TERMS: VagueNameTerm[] = [
  { term: "chef s special", lang: "en" }, { term: "chefs special", lang: "en" }, { term: "chef special", lang: "en" }, { term: "chef s choice", lang: "en" },
  { term: "chef s selection", lang: "en" }, { term: "house special", lang: "en" }, { term: "house specialty", lang: "en" }, { term: "house favorite", lang: "en" },
  { term: "house favourite", lang: "en" }, { term: "specialty of the house", lang: "en" }, { term: "daily special", lang: "en" }, { term: "today s special", lang: "en" },
  { term: "special of the day", lang: "en" }, { term: "market special", lang: "en" }, { term: "chef s surprise", lang: "en" }, { term: "surprise", lang: "en" },
  { term: "soup of the day", lang: "en", floors: { celery: "possible", milk: "possible" } }, { term: "daily soup", lang: "en", floors: { celery: "possible", milk: "possible" } },
  { term: "catch of the day", lang: "en", floors: { fish: "likely" } }, { term: "dessert of the day", lang: "en", floors: { tree_nuts: "possible" } },
  { term: "omakase", lang: "multi", floors: { fish: "likely", soy: "likely" } },
  { term: "especial de la casa", lang: "es" }, { term: "especialidad de la casa", lang: "es" }, { term: "plato del dia", lang: "es" }, { term: "menu del dia", lang: "es" },
  { term: "sugerencia del chef", lang: "es" }, { term: "recomendacion del chef", lang: "es" }, { term: "sopa del dia", lang: "es", floors: { celery: "possible" } },
  { term: "pesca del dia", lang: "es", floors: { fish: "likely" } }, { term: "postre del dia", lang: "es", floors: { tree_nuts: "possible" } },
  { term: "especial da casa", lang: "pt" }, { term: "especialidade da casa", lang: "pt" }, { term: "prato do dia", lang: "pt" }, { term: "sugestao do chef", lang: "pt" },
  { term: "prato executivo", lang: "pt" }, { term: "sopa do dia", lang: "pt", floors: { celery: "possible" } }, { term: "peixe do dia", lang: "pt", floors: { fish: "likely" } },
  { term: "sobremesa do dia", lang: "pt", floors: { tree_nuts: "possible" } },
  { term: "おまかせ", lang: "ja", match: "substring", floors: { fish: "likely", soy: "likely" } }, { term: "日替わり", lang: "ja", match: "substring" },
  { term: "本日の", lang: "ja", match: "substring" }, { term: "シェフのおすすめ", lang: "ja", match: "substring" }, { term: "おすすめ", lang: "ja", match: "substring" },
  { term: "طبق اليوم", lang: "ar", match: "substring" }, { term: "طبق الشيف", lang: "ar", match: "substring" }, { term: "اختيار الشيف", lang: "ar", match: "substring" },
];

// ---------------------------------------------------------------------------------------------
// 6. Menu-wide notice cues (C-7). Matched on each menu_allergen_notices entry.
//    Rule: cue present -> keys = every allergen named in the same notice via INGREDIENT_TERMS
//    (ignoring free-from cues). If none named and genericAppliesToAll -> all 15 keys.
//    Each matching key at not_expected on every dish -> NOTICE_FLOOR (possible), evidence = notice quoted.
//    Free-from notices ("nut-free kitchen") have no cue here, so C-7 itself ignores them. They are handled by rule C-7F
//    (whole-menu.ts applyC7F; ruling free-from-floor-and-diet-gold-ruling.md): a menu-level free-from claim raises the
//    named allergens from not_expected to `possible` on every dish with fixed evidence text. It never lowers a level.
//    (Supersedes the earlier "never raise" rule for menu-level claims.)
// ---------------------------------------------------------------------------------------------

export const NOTICE_CUES: NoticeCue[] = [
  // EN
  { cue: "may contain", lang: "en", genericAppliesToAll: true }, { cue: "may have come into contact", lang: "en", genericAppliesToAll: true },
  { cue: "traces of", lang: "en", genericAppliesToAll: true }, { cue: "trace amounts", lang: "en", genericAppliesToAll: true },
  { cue: "kitchen uses", lang: "en", genericAppliesToAll: false }, { cue: "kitchen handles", lang: "en", genericAppliesToAll: true },
  { cue: "prepared in a kitchen", lang: "en", genericAppliesToAll: true }, { cue: "produced in a facility", lang: "en", genericAppliesToAll: true },
  { cue: "shared fryer", lang: "en", genericAppliesToAll: true }, { cue: "shared equipment", lang: "en", genericAppliesToAll: true },
  { cue: "same fryer", lang: "en", genericAppliesToAll: true }, { cue: "fried in", lang: "en", genericAppliesToAll: false },
  { cue: "cross contact", lang: "en", genericAppliesToAll: true }, { cue: "cross contamination", lang: "en", genericAppliesToAll: true },
  { cue: "cannot guarantee", lang: "en", genericAppliesToAll: true }, { cue: "can not guarantee", lang: "en", genericAppliesToAll: true },
  { cue: "can t guarantee", lang: "en", genericAppliesToAll: true }, { cue: "unable to guarantee", lang: "en", genericAppliesToAll: true },
  { cue: "we use", lang: "en", genericAppliesToAll: false }, { cue: "contains", lang: "en", genericAppliesToAll: false },
  // ES
  { cue: "puede contener", lang: "es", genericAppliesToAll: true }, { cue: "pueden contener", lang: "es", genericAppliesToAll: true },
  { cue: "trazas de", lang: "es", genericAppliesToAll: true }, { cue: "contaminacion cruzada", lang: "es", genericAppliesToAll: true },
  { cue: "no podemos garantizar", lang: "es", genericAppliesToAll: true }, { cue: "no garantizamos", lang: "es", genericAppliesToAll: true },
  { cue: "freidora compartida", lang: "es", genericAppliesToAll: true }, { cue: "en nuestra cocina se utiliza", lang: "es", genericAppliesToAll: false },
  { cue: "utilizamos", lang: "es", genericAppliesToAll: false }, { cue: "contiene", lang: "es", genericAppliesToAll: false },
  // PT
  { cue: "pode conter", lang: "pt", genericAppliesToAll: true }, { cue: "podem conter", lang: "pt", genericAppliesToAll: true },
  { cue: "tracos de", lang: "pt", genericAppliesToAll: true }, { cue: "contaminacao cruzada", lang: "pt", genericAppliesToAll: true },
  { cue: "nao podemos garantir", lang: "pt", genericAppliesToAll: true }, { cue: "nao garantimos", lang: "pt", genericAppliesToAll: true },
  { cue: "fritadeira compartilhada", lang: "pt", genericAppliesToAll: true }, { cue: "utilizamos", lang: "pt", genericAppliesToAll: false },
  { cue: "contem", lang: "pt", genericAppliesToAll: false }, { cue: "alergicos", lang: "pt", genericAppliesToAll: false },
  // JA
  { cue: "含む可能性", lang: "ja", match: "substring", genericAppliesToAll: true }, { cue: "コンタミ", lang: "ja", match: "substring", genericAppliesToAll: true },
  { cue: "同じ工場", lang: "ja", match: "substring", genericAppliesToAll: true }, { cue: "同じ厨房", lang: "ja", match: "substring", genericAppliesToAll: true },
  { cue: "同一の", lang: "ja", match: "substring", genericAppliesToAll: true }, { cue: "使用しています", lang: "ja", match: "substring", genericAppliesToAll: false },
  // AR
  { cue: "قد يحتوي", lang: "ar", match: "substring", genericAppliesToAll: true }, { cue: "قد تحتوي", lang: "ar", match: "substring", genericAppliesToAll: true },
  { cue: "آثار", lang: "ar", match: "substring", genericAppliesToAll: true }, { cue: "لا يمكننا ضمان", lang: "ar", match: "substring", genericAppliesToAll: true },
  { cue: "يحتوي على", lang: "ar", match: "substring", genericAppliesToAll: false },
];
