// Menu Lens data schema v1.1 (owner decision OD-7, 2026-12-10). One source of truth.
// Owner: ai-pipeline-architect. Spec: docs/work/spec/ai-pipeline-design.md §4.A, §4.B, S.3;
// skill `menu-data-schema`. Any change bumps SCHEMA_VERSION and needs an eval run.
//
// The API's structured-output decoder cannot enforce lengths, numeric ranges or conditional rules
// (PD §2 "Structured-output schema constraints"), so these zod validators enforce them in code
// after decode. The JSON Schema sent to the API is built in ./json-schema.ts from the same constants.

import { z } from "zod";
import {
  ALLERGEN_KEYS,
  CALORIE_BASES,
  CONFIDENCE_LEVELS,
  DEEP_FRIED_VALUES,
  DIET_KEYS,
  EVIDENCE_MAX_CHARS,
  EVIDENCE_REQUIRED_LEVELS,
  FIT_VALUES,
  INGREDIENT_SOURCES,
  LEGIBILITY_VALUES,
  LIMITS,
  MENU_STATUSES,
  SCHEMA_VERSION,
  SPICE_LEVELS,
  type AllergenKey,
  type DietKey,
  type Fit,
  type Level,
} from "./constants.js";

export type { AllergenKey, DietKey, Fit, Level } from "./constants.js";

// ---------- primitives ----------

export const SECTION_ID_RE = /^s[1-9]\d*$/;
export const DISH_ID_RE = /^s[1-9]\d*-d[1-9]\d*$/;
const BCP47_RE = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const ISO4217_RE = /^[A-Z]{3}$/;

const capped = (max: number) => z.string().max(max);

export const allergenKeySchema = z.enum(ALLERGEN_KEYS);
export const levelSchema = z.enum(CONFIDENCE_LEVELS);
export const fitSchema = z.enum(FIT_VALUES);
export const dietKeySchema = z.enum(DIET_KEYS);

/** Evidence rule (S.9 #3): non-empty, <= 120 chars for stated/likely/possible/ask; null only for not_expected. */
function checkEvidence(
  level: Level,
  evidence: string | null,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  if (evidence === null) {
    if (EVIDENCE_REQUIRED_LEVELS.includes(level)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...path, "evidence"],
        message: `evidence is required for level "${level}"`,
      });
    }
    return;
  }
  if (evidence.trim().length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [...path, "evidence"],
      message: "evidence must be non-empty (use null only with not_expected)",
    });
  }
  if (evidence.length > EVIDENCE_MAX_CHARS) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [...path, "evidence"],
      message: `evidence must be <= ${EVIDENCE_MAX_CHARS} characters`,
    });
  }
}

const levelEvidenceShape = {
  level: levelSchema,
  evidence: z.string().nullable(),
};

/** One key's value in the stage-B wire object. */
export const wireAllergenValueSchema = z
  .object(levelEvidenceShape)
  .strict()
  .superRefine((v, ctx) => checkEvidence(v.level, v.evidence, ctx, []));

/** Canonical flag (array element). */
export const allergenFlagSchema = z
  .object({ allergen: allergenKeySchema, ...levelEvidenceShape })
  .strict()
  .superRefine((v, ctx) => checkEvidence(v.level, v.evidence, ctx, []));

/** Stage B wire: keyed object, all 15 keys required, unknown keys rejected. */
export const wireAllergensSchema = z
  .object(
    Object.fromEntries(ALLERGEN_KEYS.map((k) => [k, wireAllergenValueSchema])) as Record<
      AllergenKey,
      typeof wireAllergenValueSchema
    >,
  )
  .strict();

/** Canonical array: exactly the 15 keys, each once, no omissions (OD-4). */
export const allergenFlagsSchema = z.array(allergenFlagSchema).superRefine((flags, ctx) => {
  const seen = new Set<AllergenKey>();
  flags.forEach((f, i) => {
    if (seen.has(f.allergen)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [i, "allergen"], message: `duplicate key ${f.allergen}` });
    }
    seen.add(f.allergen);
  });
  for (const k of ALLERGEN_KEYS) {
    if (!seen.has(k)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [], message: `missing allergen key ${k}` });
    }
  }
});

export const dietsSchema = z
  .object(
    Object.fromEntries(DIET_KEYS.map((k) => [k, fitSchema])) as Record<DietKey, typeof fitSchema>,
  )
  .strict();

export const caloriesSchema = z
  .object({
    min: z.number().int().nonnegative().max(LIMITS.maxCalories),
    max: z.number().int().nonnegative().max(LIMITS.maxCalories),
    basis: z.enum(CALORIE_BASES),
  })
  .strict()
  .refine((c) => c.min <= c.max, { message: "calories.min must be <= calories.max", path: ["min"] });

export const ingredientSchema = z
  .object({ name: capped(LIMITS.maxIngredientChars).min(1), source: z.enum(INGREDIENT_SOURCES) })
  .strict();

// ---------- stage A: Menu ----------

const dishShape = {
  id: z.string().regex(DISH_ID_RE, "dish id must look like s1-d3"),
  name_original: capped(LIMITS.maxNameChars).min(1),
  description_original: capped(LIMITS.maxDescriptionChars).nullable(),
  price: z.number().nonnegative().finite().nullable(),
  price_text: capped(LIMITS.maxPriceTextChars).nullable(),
  legibility: z.enum(LEGIBILITY_VALUES),
};

function checkLegibility(d: { name_original: string; legibility: string }, ctx: z.RefinementCtx): void {
  if (d.name_original.includes("[?]") && d.legibility === "clear") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["legibility"],
      message: 'a name containing "[?]" cannot be legibility "clear"',
    });
  }
}

export const dishSchema = z.object(dishShape).strict().superRefine(checkLegibility);

export const sectionSchema = z
  .object({
    id: z.string().regex(SECTION_ID_RE, "section id must look like s1"),
    name_original: capped(LIMITS.maxNameChars).min(1),
    dishes: z.array(dishSchema),
  })
  .strict();

export const menuSchema = z
  .object({
    schema_version: z.literal(SCHEMA_VERSION),
    status: z.enum(MENU_STATUSES),
    status_reason: capped(LIMITS.maxStatusReasonChars).nullable(),
    menu_language: z.string().regex(BCP47_RE, "menu_language must be BCP-47"),
    cuisine_guess: z.array(capped(LIMITS.maxNameChars)).max(LIMITS.maxCuisineGuesses),
    currency: z.string().regex(ISO4217_RE, "currency must be ISO 4217").nullable(),
    menu_allergen_notices: z.array(capped(LIMITS.maxNoticeChars)).max(LIMITS.maxNotices),
    sections: z.array(sectionSchema).max(LIMITS.maxSections),
  })
  .strict()
  .superRefine((m, ctx) => {
    if (m.status !== "ok" && m.sections.length > 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sections"], message: `status "${m.status}" requires empty sections` });
    }
    const ids = new Set<string>();
    let dishCount = 0;
    m.sections.forEach((s, si) => {
      if (ids.has(s.id)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sections", si, "id"], message: `duplicate id ${s.id}` });
      }
      ids.add(s.id);
      s.dishes.forEach((d, di) => {
        dishCount += 1;
        if (!d.id.startsWith(`${s.id}-d`)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sections", si, "dishes", di, "id"], message: `dish ${d.id} is not in section ${s.id}` });
        }
        if (ids.has(d.id)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sections", si, "dishes", di, "id"], message: `duplicate id ${d.id}` });
        }
        ids.add(d.id);
      });
    });
    if (dishCount > LIMITS.maxDishesPerMenu) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sections"], message: `more than ${LIMITS.maxDishesPerMenu} dishes` });
    }
  });

// ---------- stage B: enrichment fields ----------

const enrichmentShape = {
  name_translated: capped(LIMITS.maxNameChars).min(1),
  explanation: capped(LIMITS.maxExplanationChars).min(1),
  likely_ingredients: z.array(ingredientSchema).max(LIMITS.maxIngredients),
  diets: dietsSchema,
  diet_notes: capped(LIMITS.maxDietNotesChars).nullable(),
  calories: caloriesSchema.nullable(),
  spice_level: z.union(SPICE_LEVELS.map((n) => z.literal(n)) as [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>, z.ZodLiteral<3>]).nullable(),
  deep_fried: z.enum(DEEP_FRIED_VALUES),
  menu_claims: z.array(capped(LIMITS.maxMenuClaimChars)).max(LIMITS.maxMenuClaims),
};

/** Stage B wire dish: id + enrichment fields; stage-A fields are not re-emitted (PD §4.B). */
export const enrichedDishWireSchema = z
  .object({
    id: z.string().regex(DISH_ID_RE),
    ...enrichmentShape,
    allergens: wireAllergensSchema,
  })
  .strict();

/** Stage B response body as decoded from the API. */
export const enrichResponseWireSchema = z
  .object({ dishes: z.array(enrichedDishWireSchema) })
  .strict();

/** Canonical enriched dish (UI, stage C, gold files). */
export const enrichedDishSchema = z
  .object({
    ...dishShape,
    ...enrichmentShape,
    allergens: allergenFlagsSchema,
    analysis_failed: z.boolean().optional(), // set by stage C code only (C-3)
  })
  .strict()
  .superRefine(checkLegibility);

// ---------- Profile (device only) ----------

export const profileSchema = z
  .object({
    allergens: z.array(allergenKeySchema).refine((a) => new Set(a).size === a.length, "duplicate allergen"),
    diets: z.array(dietKeySchema).refine((a) => new Set(a).size === a.length, "duplicate diet"),
    language: z.string().regex(BCP47_RE),
    budget_max: z.number().nonnegative().finite().nullable(),
    likes: z.array(capped(LIMITS.maxIngredientChars)),
    dislikes: z.array(capped(LIMITS.maxIngredientChars)),
    eu_mode: z.boolean(),
  })
  .strict();

// ---------- types ----------

export type Menu = z.infer<typeof menuSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type Dish = z.infer<typeof dishSchema>;
export type AllergenFlag = z.infer<typeof allergenFlagSchema>;
export type WireAllergenValue = z.infer<typeof wireAllergenValueSchema>;
export type WireAllergens = z.infer<typeof wireAllergensSchema>;
export type Diets = z.infer<typeof dietsSchema>;
export type Calories = z.infer<typeof caloriesSchema>;
export type Ingredient = z.infer<typeof ingredientSchema>;
export type EnrichedDishWire = z.infer<typeof enrichedDishWireSchema>;
export type EnrichResponseWire = z.infer<typeof enrichResponseWireSchema>;
export type EnrichedDish = z.infer<typeof enrichedDishSchema>;
export type Profile = z.infer<typeof profileSchema>;

// Compile-time guards that the inferred types use the shared unions.
type Assert<T extends true> = T;
type _LevelOk = Assert<AllergenFlag["level"] extends Level ? (Level extends AllergenFlag["level"] ? true : false) : false>;
type _KeysOk = Assert<keyof WireAllergens extends AllergenKey ? (AllergenKey extends keyof WireAllergens ? true : false) : false>;
type _DietsOk = Assert<keyof Diets extends DietKey ? (DietKey extends keyof Diets ? true : false) : false>;
type _FitOk = Assert<Diets["vegan"] extends Fit ? true : false>;
export type _SchemaTypeChecks = [_LevelOk, _KeysOk, _DietsOk, _FitOk];

// ---------- validation helpers ----------

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

function toResult<T>(r: z.SafeParseReturnType<unknown, T>): ValidationResult<T> {
  if (r.success) return { ok: true, value: r.data };
  return { ok: false, errors: r.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`) };
}

export const validateMenu = (x: unknown): ValidationResult<Menu> => toResult(menuSchema.safeParse(x));
export const validateEnrichedDish = (x: unknown): ValidationResult<EnrichedDish> =>
  toResult(enrichedDishSchema.safeParse(x));
export const validateProfile = (x: unknown): ValidationResult<Profile> => toResult(profileSchema.safeParse(x));

/**
 * Validate a stage-B response. When `expectedIds` is given, the dish IDs must match the batch
 * exactly (PD §4.B C-1): no missing, extra or duplicate IDs.
 */
export function validateEnrichResponse(
  x: unknown,
  expectedIds?: readonly string[],
): ValidationResult<EnrichResponseWire> {
  const r = toResult(enrichResponseWireSchema.safeParse(x));
  if (!r.ok || expectedIds === undefined) return r;
  const got = r.value.dishes.map((d) => d.id);
  const errors: string[] = [];
  if (new Set(got).size !== got.length) errors.push("dishes: duplicate dish id");
  for (const id of expectedIds) if (!got.includes(id)) errors.push(`dishes: missing dish ${id}`);
  for (const id of got) if (!expectedIds.includes(id)) errors.push(`dishes: unexpected dish ${id}`);
  return errors.length > 0 ? { ok: false, errors } : r;
}
