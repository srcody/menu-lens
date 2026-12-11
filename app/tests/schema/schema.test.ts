import { describe, it, expect } from "vitest";
import {
  ALLERGEN_KEYS, CONFIDENCE_LEVELS, EVALUATED_MODELS, SCHEMA_VERSION, US9_KEYS, EU_ADDITION_KEYS,
  VALIDATED_KEYS, isEvaluatedModel, isValidatedKey,
} from "../../shared/constants.js";
import {
  validateEnrichResponse, validateEnrichedDish, validateMenu, validateProfile,
} from "../../shared/schema.js";
import { mergeEnriched } from "../../shared/wire.js";
import { padThaiDish, padThaiWire, sampleMenu, sampleProfile } from "./fixtures.js";

const resp = (dishes: unknown[]) => ({ dishes });

describe("constants", () => {
  it("has the v1.1 version and 15 canonical keys", () => {
    expect(SCHEMA_VERSION).toBe("1.1");
    expect(ALLERGEN_KEYS).toHaveLength(15);
    expect(new Set(ALLERGEN_KEYS).size).toBe(15);
    expect(CONFIDENCE_LEVELS).toEqual(["stated", "likely", "possible", "not_expected", "ask"]);
  });
  it("EVALUATED_MODELS is exactly opus + eval-only sonnet (F-2, owner-approved 2026-12-11)", () => {
    expect(EVALUATED_MODELS).toEqual(["claude-opus-5-5", "claude-sonnet-5-5"]);
  });
  it("model check is an exact string match (F-3)", () => {
    expect(isEvaluatedModel("claude-opus-5-5")).toBe(true);
    for (const bad of [undefined, null, "", "claude-opus-5-5-x", "claude-sonnet-5-5-x", " claude-opus-5-5", 5]) {
      expect(isEvaluatedModel(bad)).toBe(false);
    }
  });
  it("VALIDATED_KEYS is US-9 only (U-1, OD-4)", () => {
    expect([...VALIDATED_KEYS]).toEqual([...US9_KEYS]);
    for (const k of EU_ADDITION_KEYS) expect(isValidatedKey(k)).toBe(false);
  });
});

describe("Menu (stage A)", () => {
  it("accepts a valid menu", () => {
    expect(validateMenu(sampleMenu())).toMatchObject({ ok: true });
  });
  it("rejects the old v1.0 menu_notes field and wrong version", () => {
    const m = { ...sampleMenu(), menu_notes: [] } as unknown;
    expect(validateMenu(m).ok).toBe(false);
    expect(validateMenu({ ...sampleMenu(), schema_version: "1.0" }).ok).toBe(false);
  });
  it("requires menu_allergen_notices", () => {
    const { menu_allergen_notices: _n, ...m } = sampleMenu();
    expect(validateMenu(m).ok).toBe(false);
  });
  it("rejects non-empty sections when status is not ok", () => {
    expect(validateMenu({ ...sampleMenu(), status: "needs_retake" }).ok).toBe(false);
    expect(validateMenu({ ...sampleMenu(), status: "not_a_menu", status_reason: "receipt", sections: [] }).ok).toBe(true);
  });
  it("rejects duplicate, malformed or misplaced IDs", () => {
    const dup = sampleMenu();
    dup.sections[1]!.dishes[1]!.id = "s2-d1";
    expect(validateMenu(dup).ok).toBe(false);
    const bad = sampleMenu();
    bad.sections[0]!.dishes[0]!.id = "dish1";
    expect(validateMenu(bad).ok).toBe(false);
    const misplaced = sampleMenu();
    misplaced.sections[0]!.dishes[0]!.id = "s2-d9";
    expect(validateMenu(misplaced).ok).toBe(false);
  });
  it("a [?] name cannot be legibility clear", () => {
    const m = sampleMenu();
    m.sections[0]!.dishes[0]!.name_original = "Spring R[?]lls";
    expect(validateMenu(m).ok).toBe(false);
  });
});

describe("Stage B wire allergens", () => {
  it("accepts a complete 15-key dish", () => {
    expect(validateEnrichResponse(resp([padThaiWire()]))).toMatchObject({ ok: true });
  });
  it.each(ALLERGEN_KEYS.map((k) => [k]))("fails when key %s is missing", (key) => {
    const w = padThaiWire();
    delete (w.allergens as Record<string, unknown>)[key];
    const r = validateEnrichResponse(resp([w]));
    expect(r.ok).toBe(false);
  });
  it("fails on an unknown allergen key", () => {
    const w = padThaiWire();
    (w.allergens as Record<string, unknown>)["shellfish"] = { level: "likely", evidence: "x" };
    expect(validateEnrichResponse(resp([w])).ok).toBe(false);
  });
  it("fails on an unknown level", () => {
    const w = padThaiWire();
    (w.allergens.milk as { level: string }).level = "none";
    expect(validateEnrichResponse(resp([w])).ok).toBe(false);
  });
  it.each(["stated", "likely", "possible", "ask"] as const)("fails when %s has null or blank evidence", (level) => {
    for (const evidence of [null, "", "   "]) {
      const w = padThaiWire();
      w.allergens.sesame = { level, evidence };
      expect(validateEnrichResponse(resp([w])).ok).toBe(false);
    }
  });
  it("ask with evidence passes; not_expected may have null evidence", () => {
    const w = padThaiWire();
    w.allergens.sesame = { level: "ask", evidence: "name gives no recipe clue" };
    w.allergens.milk = { level: "not_expected", evidence: null };
    expect(validateEnrichResponse(resp([w])).ok).toBe(true);
  });
  it("evidence over 120 characters fails", () => {
    const w = padThaiWire();
    w.allergens.egg = { level: "likely", evidence: "x".repeat(121) };
    expect(validateEnrichResponse(resp([w])).ok).toBe(false);
    w.allergens.egg = { level: "likely", evidence: "x".repeat(120) };
    expect(validateEnrichResponse(resp([w])).ok).toBe(true);
  });
  it("requires the v1.1 fields deep_fried and menu_claims", () => {
    const { deep_fried: _d, ...noFried } = padThaiWire();
    expect(validateEnrichResponse(resp([noFried])).ok).toBe(false);
    const { menu_claims: _c, ...noClaims } = padThaiWire();
    expect(validateEnrichResponse(resp([noClaims])).ok).toBe(false);
    expect(validateEnrichResponse(resp([{ ...padThaiWire(), deep_fried: "maybe" }])).ok).toBe(false);
  });
  it("rejects calories with min > max, and extra fields", () => {
    expect(validateEnrichResponse(resp([{ ...padThaiWire(), calories: { min: 900, max: 600, basis: "estimate" } }])).ok).toBe(false);
    expect(validateEnrichResponse(resp([{ ...padThaiWire(), analysis_failed: true }])).ok).toBe(false);
  });
  it("checks batch IDs exactly when expected IDs are given (C-1)", () => {
    expect(validateEnrichResponse(resp([padThaiWire()]), ["s2-d4"]).ok).toBe(true);
    expect(validateEnrichResponse(resp([padThaiWire()]), ["s2-d4", "s2-d5"]).ok).toBe(false);
    expect(validateEnrichResponse(resp([padThaiWire(), padThaiWire()]), ["s2-d4"]).ok).toBe(false);
    expect(validateEnrichResponse(resp([padThaiWire()]), ["s1-d1"]).ok).toBe(false);
  });
});

describe("Canonical EnrichedDish", () => {
  it("fails when a canonical flag is missing, duplicated or unknown", () => {
    const e = mergeEnriched(padThaiDish, padThaiWire());
    expect(validateEnrichedDish(e).ok).toBe(true);
    expect(validateEnrichedDish({ ...e, allergens: e.allergens.slice(1) }).ok).toBe(false);
    expect(validateEnrichedDish({ ...e, allergens: [...e.allergens.slice(1), e.allergens[1]] }).ok).toBe(false);
    expect(validateEnrichedDish({ ...e, allergens: [...e.allergens, { allergen: "shellfish", level: "ask", evidence: "x" }] }).ok).toBe(false);
  });
  it("fails when a canonical ask flag has no evidence", () => {
    const e = mergeEnriched(padThaiDish, padThaiWire());
    const allergens = e.allergens.map((f) => (f.allergen === "molluscs" ? { ...f, evidence: null } : f));
    expect(validateEnrichedDish({ ...e, allergens }).ok).toBe(false);
  });
  it("allows analysis_failed (stage C only)", () => {
    const e = mergeEnriched(padThaiDish, padThaiWire());
    expect(validateEnrichedDish({ ...e, analysis_failed: true }).ok).toBe(true);
  });
});

describe("Profile", () => {
  it("accepts a valid profile and rejects unknown or duplicate allergens", () => {
    expect(validateProfile(sampleProfile()).ok).toBe(true);
    expect(validateProfile({ ...sampleProfile(), allergens: ["peanut"] }).ok).toBe(false);
    expect(validateProfile({ ...sampleProfile(), allergens: ["peanuts", "peanuts"] }).ok).toBe(false);
  });
});
