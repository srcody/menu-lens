// Diet step: ceilings from final levels (ALG-20) and C-5F-D on C-5F receivers (memo
// docs/work/decisions/2026-12-10-diets-on-c5f.md, D5F-01..D5F-11).
import { describe, expect, it } from "vitest";
import { DIET_KEYS } from "../../shared/constants.js";
import { C5F_DIET_NOTE, DIET_CEILINGS, rank, type FrozenMenu } from "../../shared/stage-c/index.js";
import type { Diets } from "../../shared/schema.js";
import { allergens, diets, dishOf, failedBatch, fit, fries, menuOf, okBatch, profile, run, runBothOrders, wire } from "./helpers.js";

describe("diet ceilings (ALG-20)", () => {
  const one = (k: "milk" | "wheat" | "fish" | "egg", level: "stated" | "likely" | "possible" | "ask") =>
    run(menuOf([{ name: "Main", dishes: [{ name: "Plato" }] }]), [okBatch([wire("s1-d1", { allergens: allergens("not_expected", { [k]: { level, evidence: "test" } }) })])]);
  it("milk stated/likely -> dairy_free and vegan no", () => {
    for (const l of ["stated", "likely"] as const) {
      expect(fit(one("milk", l), "s1-d1", "dairy_free")).toBe("no");
      expect(fit(one("milk", l), "s1-d1", "vegan")).toBe("no");
    }
  });
  it("milk possible/ask -> dairy_free and vegan at most unclear", () => {
    for (const l of ["possible", "ask"] as const) {
      expect(fit(one("milk", l), "s1-d1", "dairy_free")).toBe("unclear");
      expect(fit(one("milk", l), "s1-d1", "vegan")).toBe("unclear");
    }
  });
  it("wheat -> gluten_free; fish -> vegetarian/vegan; egg -> vegan", () => {
    expect(fit(one("wheat", "likely"), "s1-d1", "gluten_free")).toBe("no");
    expect(fit(one("fish", "likely"), "s1-d1", "vegetarian")).toBe("no");
    expect(fit(one("fish", "likely"), "s1-d1", "pescatarian")).toBe("yes");
    expect(fit(one("egg", "possible"), "s1-d1", "vegan")).toBe("unclear");
  });
  it("mapping covers every diet key", () => expect(Object.keys(DIET_CEILINGS).sort()).toEqual([...DIET_KEYS].sort()));
});

// Fixture: failed fried dish F (s1-d1, "Croquetas") + receivers + fillers keep failures <= 25%.
function c5fMenu(receivers: { name: string; o: Parameters<typeof wire>[1] }[], failed = "Croquetas", section = "Platos") {
  const fillers = ["Arroz blanco", "Arroz amarillo", "Arroz rojo", "Arroz negro"];
  const menu = menuOf([{ name: section, dishes: [{ name: failed }, ...receivers.map((r) => ({ name: r.name })), ...fillers.map((n) => ({ name: n }))] }]);
  const ok = [
    ...receivers.map((r, i) => wire(`s1-d${i + 2}`, r.o)),
    ...fillers.map((_, i) => wire(`s1-d${i + 2 + receivers.length}`, { name_translated: "Rice" })),
  ];
  return { menu, batches: [failedBatch(["s1-d1"]), okBatch(ok)] };
}
const frozenOf = (x: ReturnType<typeof c5fMenu>): FrozenMenu => runBothOrders(x.menu, x.batches);

const D5F: Record<string, () => void> = {
  "D5F-01": () => {
    const m = frozenOf(c5fMenu([{ name: "Papas fritas", o: { name_translated: "Fries", deep_fried: "yes", diets: diets("yes", { gluten_free: "no" }) } }]));
    expect(m.c5f_fired).toBe(true);
    expect(fit(m, "s1-d2", "vegetarian")).toBe("unclear");
    expect(fit(m, "s1-d2", "vegan")).toBe("unclear");
    expect(fit(m, "s1-d2", "gluten_free")).toBe("no");
    expect(dishOf(m, "s1-d2").dish.diet_notes).toBe(C5F_DIET_NOTE);
  },
  "D5F-02": () => {
    const m = frozenOf(c5fMenu([{ name: "Pollo frito", o: { name_translated: "Fried chicken", deep_fried: "yes", diets: diets("yes", { halal: "unclear", kosher_style: "no", vegetarian: "no" }) } }]));
    expect(fit(m, "s1-d2", "halal")).toBe("unclear");
    expect(fit(m, "s1-d2", "kosher_style")).toBe("no");
    expect(fit(m, "s1-d2", "vegetarian")).toBe("no");
    expect(dishOf(m, "s1-d2").c5f_received).toBe(true);
  },
  "D5F-03": () => {
    const m = frozenOf(c5fMenu([{ name: "Ensalada", o: { name_translated: "Salad", deep_fried: "no" } }]));
    expect(dishOf(m, "s1-d2").c5f_received).toBe(false);
    expect(fit(m, "s1-d2", "vegan")).toBe("yes");
  },
  "D5F-04": () => {
    const m = frozenOf(c5fMenu([{ name: "Falafel", o: { name_translated: "Falafel", deep_fried: "yes" } }], "Especial de la casa", "Platos principales"));
    expect(m.c5f_fired).toBe(true);
    for (const d of DIET_KEYS) expect(fit(m, "s1-d2", d)).toBe("unclear");
  },
  "D5F-05": () => {
    const menu = menuOf([{ name: "Platos", dishes: [{ name: "Papas fritas" }] }]);
    const m = run(menu, [okBatch([fries("s1-d1")])]);
    expect(m.c5f_fired).toBe(false);
    expect(fit(m, "s1-d1", "vegetarian")).toBe("yes");
  },
  "D5F-06": () => {
    const m = frozenOf(c5fMenu([{ name: "Papas fritas", o: { name_translated: "Fries", deep_fried: "yes" } }], "Sopa de tomate", "Sopas"));
    expect(dishOf(m, "s1-d1").dish.deep_fried).toBe("no");
    expect(m.c5f_fired).toBe(false);
    expect(fit(m, "s1-d2", "vegetarian")).toBe("yes");
  },
  "D5F-07": () => {
    const m = frozenOf(c5fMenu([{ name: "Chicharrón", o: { name_translated: "Pork crackling", deep_fried: "yes", diet_notes: "Contains pork", diets: diets("no", { gluten_free: "yes" }) } }]));
    expect(dishOf(m, "s1-d2").dish.diet_notes).toBe(`Contains pork ${C5F_DIET_NOTE}`);
  },
  "D5F-08": () => {
    const x = c5fMenu([{ name: "Papas fritas", o: { name_translated: "Fries", deep_fried: "yes" } }]);
    const p = profile({ diets: ["vegetarian"] });
    const r1 = rank(frozenOf(x), p);
    const r2 = rank(frozenOf(x), p);
    expect(r1.by_id["s1-d2"]?.group).toBe("ask_first");
    expect(r1.by_id["s1-d2"]?.reasons).toContainEqual({ code: "diet_unclear", diet: "vegetarian" });
    expect(r1.groups.excluded).not.toContain("s1-d2");
    expect(r1.top_picks).not.toContain("s1-d2");
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  },
  "D5F-09": () => {
    const x = c5fMenu([{ name: "Calamares fritos", o: { name_translated: "Fried squid", deep_fried: "yes", diets: diets("yes", { vegan: "no" }) } }]);
    const r = rank(frozenOf(x), profile({ diets: ["vegan"] }));
    expect(r.by_id["s1-d2"]?.reasons).toContainEqual({ code: "diet_no", diet: "vegan" });
    expect(["excluded", "contains"]).toContain(r.by_id["s1-d2"]?.group);
  },
  "D5F-10": () => {
    // Property: over random receivers, no diet moves toward yes and no `no` changes.
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    const fits = ["yes", "no", "unclear"] as const;
    for (let i = 0; i < 40; i++) {
      const before = Object.fromEntries(DIET_KEYS.map((k) => [k, fits[Math.floor(rnd() * 3)]])) as Diets;
      const m = frozenOf(c5fMenu([{ name: "Papas fritas", o: { name_translated: "Fries", deep_fried: rnd() < 0.5 ? "yes" : "unclear", diets: before } }]));
      for (const k of DIET_KEYS) {
        const after = fit(m, "s1-d2", k);
        const rankOf = { no: 0, unclear: 1, yes: 2 };
        expect(rankOf[after]).toBeLessThanOrEqual(rankOf[before[k]]);
        if (before[k] === "no") expect(after).toBe("no");
      }
    }
  },
  "D5F-11": () => {
    const menu = menuOf([{ name: "Platos", dishes: [{ name: "Croquetas" }, { name: "Empanadillas fritas" }, ...["A", "B", "C", "D", "E", "F"].map((n) => ({ name: `Arroz ${n}` }))] }]);
    const m = run(menu, [failedBatch(["s1-d1"]), failedBatch(["s1-d2"]), okBatch(["s1-d3", "s1-d4", "s1-d5", "s1-d6", "s1-d7", "s1-d8"].map((id) => wire(id)))]);
    const d = dishOf(m, "s1-d2");
    expect(d.dish.analysis_failed).toBe(true);
    expect(d.c5f_received).toBe(true);
    for (const k of DIET_KEYS) expect(["unclear", "no"]).toContain(d.dish.diets[k]);
    expect(d.dish.diet_notes).toBeNull();
  },
};

describe("C-5F-D diets on C-5F receivers (D5F-01..D5F-11)", () => {
  for (const [id, fn] of Object.entries(D5F)) it(id, fn);
  it("meta: all 11 D5F IDs are present", () => {
    expect(Object.keys(D5F).sort()).toEqual(Array.from({ length: 11 }, (_, i) => `D5F-${String(i + 1).padStart(2, "0")}`));
  });
});
