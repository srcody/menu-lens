// Freeze ordering (PD §4.B step 10, S.9 #7), determinism across arrival orders, monotonic safety
// (seeded random property test), raw-B cache key (PD §8, S.9 #15).
import { describe, expect, it } from "vitest";
import { ALLERGEN_KEYS, CONFIDENCE_LEVELS, LEVEL_SEVERITY, type AllergenKey, type Level } from "../../shared/constants.js";
import { rawBCacheKey, StageCFrozenError, StageCSession } from "../../shared/stage-c/index.js";
import type { BatchInput } from "../../shared/stage-c/index.js";
import { allergens, failedBatch, fries, lvl, menuOf, okBatch, run, wire } from "./helpers.js";

describe("freeze ordering", () => {
  const menu = () => menuOf([{ name: "Main", dishes: [{ name: "Shrimp tempura" }, { name: "Fries" }, { name: "Rice" }] }], ["May contain traces of sesame"]);
  const tempura = wire("s1-d1", { deep_fried: "yes", allergens: allergens("not_expected", { crustacean_shellfish: { level: "stated", evidence: "menu: 'shrimp'" } }) });

  it("no not_expected is ever exposed before the freeze, for pending or enriched dishes", () => {
    const s = new StageCSession(menu());
    const check = () => {
      for (const d of s.preview()) for (const k of ALLERGEN_KEYS) expect(d.levels[k]).not.toBe("not_expected");
    };
    check();
    expect(s.preview().every((d) => d.state === "pending")).toBe(true);
    s.addBatch(okBatch([fries("s1-d2"), wire("s1-d3")]));
    check();
    s.addBatch(okBatch([tempura]));
    check();
    expect(s.preview().find((d) => d.id === "s1-d1")?.levels.crustacean_shellfish).toBe("stated"); // may show early
  });
  it("whole-menu rules (C-5, C-7) apply only at the freeze, and the freeze waits for every rule", () => {
    const s = new StageCSession(menu());
    s.addBatch(okBatch([tempura, fries("s1-d2"), wire("s1-d3")]));
    expect(s.preview().find((d) => d.id === "s1-d2")?.levels.crustacean_shellfish).toBe("checking"); // C-5 not run yet
    const m = s.freeze();
    expect(lvl(m, "s1-d2", "crustacean_shellfish")).toBe("possible"); // C-5
    expect(lvl(m, "s1-d3", "sesame")).toBe("possible"); // C-7
  });
  it("after the freeze nothing can change levels", () => {
    const s = new StageCSession(menu());
    s.addBatch(okBatch([tempura, fries("s1-d2"), wire("s1-d3")]));
    const m = s.freeze();
    expect(() => s.addBatch(failedBatch(["s1-d3"]))).toThrow(StageCFrozenError);
    expect(Object.isFrozen(m.dishes[0]!.dish.allergens[0])).toBe(true);
    expect(() => {
      (m.dishes[0]!.dish.allergens[0] as { level: Level }).level = "not_expected";
    }).toThrow();
    expect(s.freeze()).toBe(m);
  });
});

// ---------- determinism + monotonic property ----------

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const NAMES = ["Papas fritas", "Tempura de camarón", "Arroz blanco", "Ensalada", "Pollo con maní", "Plato", "Especial de la casa", "Flan", "Pasta al pesto", "Sopa"];

function randomCase(seed: number) {
  const r = rng(seed);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)] as T;
  const n = 3 + Math.floor(r() * 8);
  const dishes = Array.from({ length: n }, () => ({ name: pick(NAMES), legibility: pick(["clear", "clear", "partial"] as const) }));
  const menu = menuOf([{ name: pick(["Main", "Fritos", "Postres"]), dishes }], r() < 0.3 ? ["May contain nuts"] : []);
  const ids = dishes.map((_, i) => `s1-d${i + 1}`);
  const wires = ids.map((id) => {
    const o: Partial<Record<AllergenKey, { level: Level; evidence: string | null }>> = {};
    for (const k of ALLERGEN_KEYS) {
      const l = r() < 0.75 ? "not_expected" : pick(CONFIDENCE_LEVELS);
      o[k] = { level: l, evidence: l === "not_expected" ? null : "test" };
    }
    return wire(id, { allergens: allergens("not_expected", o), deep_fried: pick(["yes", "no", "unclear"] as const) });
  });
  const batches: BatchInput[] = [];
  for (let i = 0; i < wires.length; i += 3) {
    const chunk = wires.slice(i, i + 3);
    batches.push(r() < 0.2 ? failedBatch(chunk.map((w) => w.id)) : okBatch(chunk));
  }
  return { menu, wires, batches };
}

describe("determinism and monotonic safety (seeded property tests)", () => {
  it("200 random menus: every batch order gives the same frozen output", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { menu, batches } = randomCase(seed);
      const a = JSON.stringify(run(menu, batches));
      expect(JSON.stringify(run(menu, [...batches].reverse())), `seed ${seed}`).toBe(a);
      const r = rng(seed * 31);
      const shuffled = [...batches].sort(() => r() - 0.5);
      expect(JSON.stringify(run(menu, shuffled)), `seed ${seed} shuffled`).toBe(a);
    }
  });
  it("200 random menus: no frozen level is below its stage B level", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { menu, wires, batches } = randomCase(seed);
      const m = run(menu, batches);
      // Only dishes delivered by an ok batch have stage B levels (a failed batch has none: C-3).
      const delivered = new Set(batches.filter((b) => b.meta?.status === "ok").flatMap((b) => b.ids));
      for (const w of wires.filter((x) => delivered.has(x.id))) {
        for (const k of ALLERGEN_KEYS) {
          expect(LEVEL_SEVERITY[lvl(m, w.id, k)], `seed ${seed} ${w.id}.${k}`).toBeGreaterThanOrEqual(LEVEL_SEVERITY[w.allergens[k].level]);
        }
      }
    }
  });
});

describe("raw-B cache key (C6-14 support)", () => {
  const base = { menuJson: "{}", userLanguage: "en", promptId: "enrich.v2", schemaVersion: "1.1", modelId: "claude-opus-5-5", lexiconVersion: "lexicon.v1.1" };
  it("includes prompt ID, schema version, model and lexicon version", () => {
    const k = rawBCacheKey(base);
    for (const part of ["enrich.v2", "schema-1.1", "claude-opus-5-5", "lexicon.v1.1", "en"]) expect(k).toContain(part);
    for (const [f, v] of [["promptId", "enrich.v3"], ["lexiconVersion", "lexicon.v2"], ["menuJson", "{\"a\":1}"], ["schemaVersion", "1.2"]] as const) {
      expect(rawBCacheKey({ ...base, [f]: v })).not.toBe(k);
    }
  });
});
