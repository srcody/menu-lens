import { describe, it, expect } from "vitest";
import { ALLERGEN_KEYS } from "../../shared/constants.js";
import { flagsToWire, mergeEnriched, toDish, toWire, wireToFlags, WireConversionError } from "../../shared/wire.js";
import type { WireAllergens } from "../../shared/schema.js";
import { padThaiAllergens, padThaiDish, padThaiWire } from "./fixtures.js";

describe("wire converter", () => {
  it("wire -> flags gives all 15 keys in canonical order", () => {
    const flags = wireToFlags(padThaiAllergens());
    expect(flags.map((f) => f.allergen)).toEqual([...ALLERGEN_KEYS]);
    expect(flags.find((f) => f.allergen === "peanuts")).toEqual({ allergen: "peanuts", level: "stated", evidence: "menu: 'crushed peanuts'" });
  });
  it("round-trips wire -> flags -> wire", () => {
    const w = padThaiAllergens();
    expect(flagsToWire(wireToFlags(w))).toEqual(w);
  });
  it("round-trips flags -> wire -> flags in any input order", () => {
    const flags = wireToFlags(padThaiAllergens());
    const shuffled = [...flags].reverse();
    expect(wireToFlags(flagsToWire(shuffled))).toEqual(flags);
  });
  it("round-trips a dish: A dish + B wire -> EnrichedDish -> (Dish, wire)", () => {
    const e = mergeEnriched(padThaiDish, padThaiWire());
    expect(toDish(e)).toEqual(padThaiDish);
    expect(toWire(e)).toEqual(padThaiWire());
    expect(mergeEnriched(toDish(e), toWire(e))).toEqual(e);
  });
  it("round-trips through JSON serialization", () => {
    const e = mergeEnriched(padThaiDish, padThaiWire());
    expect(JSON.parse(JSON.stringify(e))).toEqual(e);
  });
  it("toWire drops analysis_failed (stage C state)", () => {
    const e = { ...mergeEnriched(padThaiDish, padThaiWire()), analysis_failed: true };
    expect("analysis_failed" in toWire(e)).toBe(false);
  });
  it("throws (never coerces) on a missing wire key", () => {
    const w = padThaiAllergens() as Partial<WireAllergens>;
    delete w.lupin;
    expect(() => wireToFlags(w as WireAllergens)).toThrow(WireConversionError);
  });
  it("throws on missing canonical flags", () => {
    expect(() => flagsToWire(wireToFlags(padThaiAllergens()).slice(0, 14))).toThrow(WireConversionError);
  });
  it("throws on a dish ID mismatch between stages", () => {
    expect(() => mergeEnriched({ ...padThaiDish, id: "s2-d5" }, padThaiWire())).toThrow(/id mismatch/);
  });
  it("throws on ask without evidence when merging", () => {
    const w = padThaiWire();
    w.allergens.celery = { level: "ask", evidence: null };
    expect(() => mergeEnriched(padThaiDish, w)).toThrow(WireConversionError);
  });
});
