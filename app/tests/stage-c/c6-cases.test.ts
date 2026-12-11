// C6-01..C6-15 (PD §4.B.2). Every multi-batch case runs in both arrival orders (runBothOrders).
import { describe, expect, it } from "vitest";
import { ALLERGEN_KEYS } from "../../shared/constants.js";
import {
  BANNER_FAILED_MANY,
  BANNER_FAILED_ONE,
  BANNER_FRYER_ONE,
  C5F_EVIDENCE,
  CHECK_FAILED,
  StageCSession,
  checkC8,
  computeBanner,
  rank,
  ACTIVE_LEXICON,
} from "../../shared/stage-c/index.js";
import {
  allergens,
  atLeast,
  dishOf,
  ev,
  expectAllAtLeast,
  failedBatch,
  fries,
  lvl,
  menuOf,
  okBatch,
  profile,
  run,
  runBothOrders,
  wire,
} from "./helpers.js";

const FILLERS = [
  { name: "Arroz blanco" },
  { name: "Arroz con verduras" },
];
const filler = (id: string) => wire(id, { name_translated: "White rice" });

/** Tempura (s1-d1, failed) + fries (s1-d2) + 2 non-fried fillers (s1-d3, s1-d4): 1 of 4 failed. */
const tempuraMenu = () => menuOf([{ name: "Platos", dishes: [{ name: "Tempura de camarón" }, { name: "Papas fritas" }, ...FILLERS] }]);
const tempuraFailed = failedBatch(["s1-d1"]);

const EXPECTED_IDS = Array.from({ length: 15 }, (_, i) => `C6-${String(i + 1).padStart(2, "0")}`);

const cases: Record<string, () => void> = {
  "C6-01": () => {
    const m = runBothOrders(tempuraMenu(), [tempuraFailed, okBatch([fries("s1-d2"), filler("s1-d3"), filler("s1-d4")])]);
    // Failed tempura: C-4 floors still run on a C-3 dish (C6a).
    expect(dishOf(m, "s1-d1").dish.analysis_failed).toBe(true);
    expect(lvl(m, "s1-d1", "crustacean_shellfish")).toBe("stated");
    expect(atLeast(lvl(m, "s1-d1", "wheat"), "likely")).toBe(true);
    expect(atLeast(lvl(m, "s1-d1", "egg"), "likely")).toBe(true);
    expectAllAtLeast(m, "s1-d1", "ask");
    expect(dishOf(m, "s1-d1").dish.deep_fried).toBe("yes");
    // Fries: all >= ask; crustacean = possible via C-5 (not replaced by C-5F's equal-severity ask).
    expectAllAtLeast(m, "s1-d2", "ask");
    expect(lvl(m, "s1-d2", "crustacean_shellfish")).toBe("possible");
    expect(ev(m, "s1-d2", "crustacean_shellfish")).toBe("may share a fryer with Tempura de camarón");
    const r = rank(m, profile({ allergens: ["crustacean_shellfish"] }));
    expect(r.by_id["s1-d2"]?.group).toBe("ask_first");
    expect(r.top_picks).not.toContain("s1-d2");
    expect(r.top_picks).not.toContain("s1-d1");
  },
  "C6-02": () => {
    const menu = menuOf([{ name: "Fritos", dishes: [{ name: "Especial de la casa" }, { name: "Papas fritas" }] }, { name: "Arroces", dishes: FILLERS }]);
    const m = runBothOrders(menu, [failedBatch(["s1-d1"]), okBatch([fries("s1-d2")]), okBatch([filler("s2-d1"), filler("s2-d2")])]);
    expect(dishOf(m, "s1-d1").dish.deep_fried).toBe("unclear");
    expect(m.c5f_fired).toBe(true);
    expectAllAtLeast(m, "s1-d2", "ask");
    for (const k of ALLERGEN_KEYS) expect(ev(m, "s1-d2", k)).toBe(C5F_EVIDENCE);
  },
  "C6-03": () => {
    const menu = menuOf([{ name: "Ensaladas", dishes: [{ name: "Ensalada verde" }] }, { name: "Platos", dishes: [{ name: "Papas fritas" }, ...FILLERS] }]);
    const m = runBothOrders(menu, [failedBatch(["s1-d1"]), okBatch([fries("s2-d1"), filler("s2-d2"), filler("s2-d3")])]);
    expect(dishOf(m, "s1-d1").dish.deep_fried).toBe("no");
    expect(m.c5f_fired).toBe(false);
    for (const k of ALLERGEN_KEYS) expect(lvl(m, "s2-d1", k)).toBe("not_expected");
    expect(m.banner).toMatchObject({ kind: "banner", text: BANNER_FAILED_ONE, fryer_text: null });
  },
  "C6-04": () => {
    const m = runBothOrders(tempuraMenu(), [tempuraFailed, okBatch([fries("s1-d2"), filler("s1-d3"), filler("s1-d4")])]);
    for (const k of ALLERGEN_KEYS) expect(lvl(m, "s1-d3", k)).toBe("not_expected");
    expect(dishOf(m, "s1-d3").c5f_received).toBe(false);
  },
  "C6-05": () => {
    const m = runBothOrders(tempuraMenu(), [
      tempuraFailed,
      okBatch([fries("s1-d2"), wire("s1-d3", { name_translated: "White rice", deep_fried: "unclear" }), filler("s1-d4")]),
    ]);
    expect(dishOf(m, "s1-d3").c5f_received).toBe(true);
    expectAllAtLeast(m, "s1-d3", "ask");
  },
  "C6-06": () => {
    const f = fries("s1-d2", { allergens: allergens("not_expected", { peanuts: { level: "stated", evidence: "menu: 'mani'" } }) });
    const m = runBothOrders(tempuraMenu(), [tempuraFailed, okBatch([f, filler("s1-d3"), filler("s1-d4")])]);
    expect(lvl(m, "s1-d2", "peanuts")).toBe("stated");
    expect(ev(m, "s1-d2", "peanuts")).toBe("menu: 'mani'");
    expect(lvl(m, "s1-d2", "sesame")).toBe("ask");
    expect(ev(m, "s1-d2", "sesame")).toBe(C5F_EVIDENCE);
  },
  "C6-07": () => {
    const f = fries("s1-d2", { deep_fried: "no", name_translated: "Potatoes" });
    const m = runBothOrders(tempuraMenu(), [tempuraFailed, okBatch([f, filler("s1-d3"), filler("s1-d4")])]);
    expect(dishOf(m, "s1-d2").dish.deep_fried).toBe("yes");
    expect(dishOf(m, "s1-d2").c5f_received).toBe(true);
    expectAllAtLeast(m, "s1-d2", "ask");
  },
  "C6-08": () => {
    const menu = menuOf([{ name: "Platos", dishes: [{ name: "Tempura de camarón" }, { name: "Calamares fritos" }] }]);
    const m = runBothOrders(menu, [failedBatch(["s1-d1"]), failedBatch(["s1-d2"])]);
    expectAllAtLeast(m, "s1-d1", "ask");
    expectAllAtLeast(m, "s1-d2", "ask");
    expect(lvl(m, "s1-d1", "crustacean_shellfish")).toBe("stated");
    expect(atLeast(lvl(m, "s1-d2", "molluscs"), "likely")).toBe(true);
    expect(m.banner.kind).toBe("error_e6"); // 2 of 2 failed
  },
  "C6-09": () => {
    const s = new StageCSession(tempuraMenu());
    s.addBatch(okBatch([fries("s1-d2"), filler("s1-d3"), filler("s1-d4")]));
    const before = s.preview().find((d) => d.id === "s1-d2");
    for (const k of ALLERGEN_KEYS) expect(before?.levels[k]).toBe("checking");
    s.addBatch(tempuraFailed); // failure arrives last
    const still = s.preview().find((d) => d.id === "s1-d2");
    for (const k of ALLERGEN_KEYS) expect(still?.levels[k]).not.toBe("not_expected");
    const m = s.freeze();
    expectAllAtLeast(m, "s1-d2", "ask");
    expect(rank(m, profile({ allergens: ["milk"] })).top_picks).not.toContain("s1-d2");
  },
  "C6-10": () => {
    const mismatch = { ids: ["s1-d1"], meta: { model: "claude-sonnet-5-5", status: "ok" }, body: { dishes: [wire("s1-d1", { name_translated: "Shrimp tempura" })] } };
    const rest = okBatch([fries("s1-d2"), filler("s1-d3"), filler("s1-d4")]);
    const m = runBothOrders(tempuraMenu(), [mismatch, rest]);
    const ref = run(tempuraMenu(), [tempuraFailed, rest]);
    expect(dishOf(m, "s1-d1").dish.analysis_failed).toBe(true);
    expect(m.diagnostics.fail_reasons["s1-d1"]).toBe("model_mismatch");
    expect(JSON.stringify(m.dishes)).toBe(JSON.stringify(ref.dishes));
  },
  "C6-11": () => {
    // lexicon v1 puts "pan" (es) at wheat `likely`; the C-6 invariant is gluten_cereals >= wheat.
    const menu = menuOf([{ name: "Entradas", dishes: [{ name: "Pan de ajo" }, { name: "Pan casero", desc: "harina de trigo y mantequilla" }, ...FILLERS, ...FILLERS] }]);
    const m = runBothOrders(menu, [failedBatch(["s1-d1"]), failedBatch(["s1-d2"]), okBatch(["s1-d3", "s1-d4", "s1-d5", "s1-d6"].map(filler))]);
    expect(dishOf(m, "s1-d1").dish.analysis_failed).toBe(true);
    expect(lvl(m, "s1-d1", "gluten_cereals")).toBe(lvl(m, "s1-d1", "wheat"));
    expect(atLeast(lvl(m, "s1-d1", "wheat"), "likely")).toBe(true);
    expect(lvl(m, "s1-d2", "wheat")).toBe("stated");
    expect(lvl(m, "s1-d2", "gluten_cereals")).toBe("stated");
  },
  "C6-12": () => {
    expect(computeBanner(0, 8, false)).toEqual({ kind: "none" });
    expect(computeBanner(1, 8, false)).toMatchObject({ kind: "banner", key: "banner.failed.one", text: "Menu Lens couldn't check allergens for 1 dish. Ask your server about it." });
    expect(computeBanner(2, 20, false)).toMatchObject({ kind: "banner", key: "banner.failed.many", text: "Menu Lens couldn't check allergens for 2 dishes. Ask your server about them." });
    expect(computeBanner(2, 8, false).kind).toBe("banner"); // exactly 25%
    expect(computeBanner(1, 4, false).kind).toBe("banner"); // exactly 25%
    expect(computeBanner(13, 50, false).kind).toBe("error_e6"); // 26%
    expect(computeBanner(3, 8, false).kind).toBe("error_e6");
    // End to end: 1 of 4 failed (25%) -> banner; 2 of 4 -> E6.
    const m25 = run(tempuraMenu(), [tempuraFailed, okBatch([fries("s1-d2"), filler("s1-d3"), filler("s1-d4")])]);
    expect(m25.banner.kind).toBe("banner");
    const m50 = run(tempuraMenu(), [tempuraFailed, failedBatch(["s1-d3"]), okBatch([fries("s1-d2"), filler("s1-d4")])]);
    expect(m50.banner.kind).toBe("error_e6");
    expect(BANNER_FAILED_MANY).toBe("Menu Lens couldn't check allergens for {n} dishes. Ask your server about them.");
  },
  "C6-13": () => {
    expect(C5F_EVIDENCE.length).toBeLessThanOrEqual(120);
    expect(C5F_EVIDENCE.length).toBe(54);
    for (const s of [C5F_EVIDENCE, CHECK_FAILED, BANNER_FAILED_ONE, BANNER_FAILED_MANY.replace("{n}", "4"), BANNER_FRYER_ONE]) {
      expect(checkC8(s, ACTIVE_LEXICON), s).toEqual({ ok: true, rule: null });
    }
  },
  "C6-14": () => {
    const okRest = okBatch([fries("s1-d2"), filler("s1-d3"), filler("s1-d4")]);
    const live = run(tempuraMenu(), [tempuraFailed, okRest]);
    const reload = run(tempuraMenu(), [okRest]); // no raw output was cached for the failed batch
    expect(JSON.stringify(reload.dishes)).toBe(JSON.stringify(live.dishes));
    expect(reload.banner).toEqual(live.banner);
    expect(reload.c5f_fired).toBe(live.c5f_fired);
  },
  "C6-15": () => {
    const menu = menuOf([{ name: "Platos principales", dishes: [{ name: "Especial de la casa" }, { name: "Papas fritas" }, ...FILLERS] }]);
    const m = runBothOrders(menu, [failedBatch(["s1-d1"]), okBatch([fries("s1-d2"), filler("s1-d3"), filler("s1-d4")])]);
    expect(dishOf(m, "s1-d1").dish.deep_fried).toBe("unclear");
    expect(m.c5f_fired).toBe(true);
    expectAllAtLeast(m, "s1-d2", "ask");
    for (const k of ALLERGEN_KEYS) expect(ev(m, "s1-d2", k)).toBe(C5F_EVIDENCE);
    expect(m.banner).toMatchObject({ kind: "banner", text: BANNER_FAILED_ONE, fryer_text: BANNER_FRYER_ONE });
  },
};

describe("C6 unit-test cases (PD §4.B.2)", () => {
  for (const [id, fn] of Object.entries(cases)) it(`${id}`, fn);

  it("meta: all 15 C6 IDs are present", () => {
    expect(Object.keys(cases).sort()).toEqual(EXPECTED_IDS);
  });
});
