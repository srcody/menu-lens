import { describe, it, expect } from "vitest";
import { ALLERGEN_KEYS, CONFIDENCE_LEVELS, DIET_KEYS } from "../../shared/constants.js";
import { buildEnrichJsonSchema, buildMenuJsonSchema, checkApiCompatibility, obj } from "../../shared/json-schema.js";

type S = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- test-only JSON traversal

describe("structured-output JSON Schemas", () => {
  it("both schemas respect the API limits (PD §2)", () => {
    expect(checkApiCompatibility(buildMenuJsonSchema())).toEqual([]);
    expect(checkApiCompatibility(buildEnrichJsonSchema())).toEqual([]);
  });
  it("the checker catches violations", () => {
    expect(checkApiCompatibility({ type: "object", properties: {} })).toContain("$: object needs additionalProperties: false");
    expect(checkApiCompatibility({ type: "array", items: { type: "string", maxLength: 5 }, minItems: 15 }).length).toBe(2);
    expect(checkApiCompatibility({ oneOf: [] })).toEqual(['$: unsupported keyword "oneOf"']);
    expect(checkApiCompatibility({ $ref: "#/$defs/nope" })).toEqual(["$: unresolved $ref #/$defs/nope"]);
    expect(checkApiCompatibility({ type: "object", properties: { a: { type: "string" } }, required: [], additionalProperties: false }))
      .toEqual(['$: property "a" not required']);
  });
  it("enrich schema requires all 15 allergen keys and no others", () => {
    const s = buildEnrichJsonSchema() as S;
    const allergens = s.properties.dishes.items.properties.allergens;
    expect(allergens.required).toEqual([...ALLERGEN_KEYS]);
    expect(Object.keys(allergens.properties)).toEqual([...ALLERGEN_KEYS]);
    expect(allergens.additionalProperties).toBe(false);
    expect(s.$defs.allergen_flag.properties.level.enum).toEqual([...CONFIDENCE_LEVELS]);
  });
  it("enrich schema carries the v1.1 fields and all diets", () => {
    const dish = (buildEnrichJsonSchema() as S).properties.dishes.items;
    expect(dish.required).toEqual(expect.arrayContaining(["deep_fried", "menu_claims", "allergens", "id"]));
    expect(dish.properties.deep_fried.enum).toEqual(["yes", "no", "unclear"]);
    expect(dish.properties.diets.required).toEqual([...DIET_KEYS]);
    expect(dish.required).not.toContain("name_original"); // stage-A fields are not re-emitted
  });
  it("menu schema pins schema_version 1.1 and has menu_allergen_notices", () => {
    const m = buildMenuJsonSchema() as S;
    expect(m.properties.schema_version.const).toBe("1.1");
    expect(m.required).toContain("menu_allergen_notices");
    expect(m.required).not.toContain("menu_notes");
  });
  it("obj() marks every property required and closes the object", () => {
    expect(obj({ a: { type: "string" } })).toEqual({
      type: "object", properties: { a: { type: "string" } }, required: ["a"], additionalProperties: false,
    });
  });
});
