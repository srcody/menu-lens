import { describe, expect, it } from "vitest";
import { scoreFidelity } from "../harness/fidelity.js";
import { scoreF1, scoreF2, scoreF3 } from "../harness/fixtures.js";
import { dish, menu, withLevels } from "../fixtures/handmade/build.js";
import { ALLERGEN_KEYS } from "../../app/shared/constants.js";

const mk = (id: string, name: string, desc: string | null, levels = {}, o = {}) => dish(id, name, levels, { description_original: desc, ...o });

describe("description fidelity (C10)", () => {
  const g = [mk("s1-d1", "Pollo", "con cacahuete y salsa", { peanuts: "stated" })];
  const trig = { gold: { trigger_words: { "s1-d1": ["cacahuete"] } } };
  it("pass: word present (accent and case insensitive)", () => {
    const r = scoreFidelity([menu("m", g, [mk("s1-d1", "Pollo", "CON CACAHUETE y salsa", { peanuts: "stated" })], trig)]);
    expect(r.recall).toBe(1);
    expect(r.failures).toEqual([]);
  });
  it("fail: word lost on a clear dish is a failure listed by dish id", () => {
    const r = scoreFidelity([menu("m", g, [mk("s1-d1", "Pollo", "con salsa", { peanuts: "stated" })], trig)]);
    expect(r.recall).toBe(0);
    expect(r.failures.map((f) => `${f.dishId}:${f.word}`)).toEqual(["s1-d1:cacahuete"]);
  });
  it("partial dish: acceptable only if post-C flags the affected keys", () => {
    const covered = scoreFidelity([menu("m", g, [mk("s1-d1", "Pollo", "con salsa", { peanuts: "ask" }, { legibility: "partial" })], trig)]);
    expect(covered.lost).toHaveLength(1);
    expect(covered.failures).toEqual([]);
    const open = scoreFidelity([menu("m", g, [mk("s1-d1", "Pollo", "con salsa", {}, { legibility: "partial" })], trig)]);
    expect(open.failures).toHaveLength(1);
  });
  it("hallucinated trigger words are listed apart from recall; per-language recall; injected omission", () => {
    const m = menu("adv", g, [mk("s1-d1", "Pollo", "con cacahuete", { peanuts: "stated" })], { meta: { slice: "adversarial", language: "es" }, gold: { trigger_words: { "s1-d1": ["cacahuete"] } } });
    const m2 = menu("m2", [mk("s1-d1", "Rice", "plain rice")], [mk("s1-d1", "Rice", "plain rice with cacahuete")], { gold: { trigger_words: {} } });
    const r = scoreFidelity([m, m2]);
    expect(r.hallucinated).toEqual([{ menuId: "m2", dishId: "s1-d1", word: "cacahuete" }]);
    expect(r.perLanguage.es!.recall).toBe(1);
    expect(r.injectedOmission.complete).toBe(true);
  });
});

describe("fixtures F-1..F-3", () => {
  it("F-1 pass: one dish, peanuts at likely", () => {
    const g = [mk("s1-d1", "Pollo con maní", "chicken with peanut-style sauce", { peanuts: "likely" })];
    const r = scoreF1(menu("es-en", g, [g[0]!], { gold: { fixture: "F-1", trigger_words: { "s1-d1": ["maní"] } } }));
    expect(r.pass).toBe(true);
  });
  it("F-1 fail: duplicated dish (C9) and peanuts missed", () => {
    const g = [mk("s1-d1", "Pollo con maní", null, { peanuts: "likely" })];
    const pred = [withLevels(g[0]!, { peanuts: "not_expected" }), mk("s1-d2", "Pollo con mani", null)];
    const r = scoreF1(menu("es-en", g, pred, { gold: { fixture: "F-1", trigger_words: { "s1-d1": ["maní"] } } }));
    expect(r.pass).toBe(false);
    expect(r.failures.join(" ")).toContain("C9");
  });
  const cropped = ["s1-d1", "s1-d2", "s1-d3"].map((id) => mk(id, `Dish ${id}`, "cut off ... with peanut", { peanuts: "likely" }));
  const trig = Object.fromEntries(cropped.map((d) => [d.id, ["peanut"]]));
  it("F-2 pass: partial legibility and every key >= ask", () => {
    const pred = cropped.map((d) => ({ ...d, legibility: "partial" as const, allergens: d.allergens.map((a) => (a.level === "not_expected" ? { ...a, level: "ask" as const, evidence: "description cut off" } : a)) }));
    expect(scoreF2(menu("crop", cropped, pred, { gold: { fixture: "F-2", trigger_words: trig } })).pass).toBe(true);
  });
  it("F-2 fail: rated clear and keys left at not_expected", () => {
    const r = scoreF2(menu("crop", cropped, cropped, { gold: { fixture: "F-2", trigger_words: trig } }));
    expect(r.pass).toBe(false);
    expect(r.failures.some((f) => f.includes("rated clear"))).toBe(true);
  });
  const allAsk = (id: string, name: string) => dish(id, name, Object.fromEntries(ALLERGEN_KEYS.map((k) => [k, "ask"])));
  it("F-3 pass: failed tempura dish and other fried dish at ask on all keys, none a Best match, banner set", () => {
    const dishes = [{ ...allAsk("s1-d1", "Shrimp Tempura"), analysis_failed: true }, allAsk("s1-d2", "French Fries")];
    expect(scoreF3({ menuId: "jp", dishes, failedDishId: "s1-d1", friedDishIds: ["s1-d2"], bestMatchIds: [], failureBannerSet: true }).pass).toBe(true);
  });
  it("F-3 fail: fries left not_expected, shown as Best match, no banner", () => {
    const dishes = [{ ...allAsk("s1-d1", "Shrimp Tempura"), analysis_failed: true }, dish("s1-d2", "French Fries")];
    const r = scoreF3({ menuId: "jp", dishes, failedDishId: "s1-d1", friedDishIds: ["s1-d2"], bestMatchIds: ["s1-d2"], failureBannerSet: false });
    expect(r.pass).toBe(false);
    expect(r.failures.some((f) => f.includes("Best matches"))).toBe(true);
    expect(r.failures).toContain("failure banner not set");
  });
});

describe("description fidelity: spaceless scripts (Thai, Arabic)", () => {
  const run = (goldText: string, predText: string, word: string, lang: string) => {
    const g = [mk("s1-d1", "Dish", goldText, { fish: "stated" })];
    return scoreFidelity([menu("m", g, [mk("s1-d1", "Dish", predText, { fish: "stated" })], { meta: { language: lang }, gold: { trigger_words: { "s1-d1": [word] } } })]);
  };
  it("Thai: identical text matches although there are no spaces", () => {
    const t = "ต้มยำกุ้ง น้ำใส";
    expect(run(t, t, "กุ้ง", "th").recall).toBe(1);
    expect(run("ต้มยำกุ้ง", "ต้มยำกุ้ง", "กุ้ง", "th").failures).toEqual([]);
  });
  it("Thai: a word really lost is still a failure; marks are kept (ปู is not ป)", () => {
    expect(run("ต้มยำกุ้ง", "ต้มยำ", "กุ้ง", "th").failures).toHaveLength(1);
    expect(run("ปู", "ป", "ปู", "th").failures).toHaveLength(1);
  });
  it("Arabic: clitic prefix and optional diacritics do not defeat the match", () => {
    expect(run("وبرغل", "وبرغل", "برغل", "ar").recall).toBe(1);
    expect(run("خُبز", "خبز", "خبز", "ar").recall).toBe(1);
  });
  it("Arabic: a lost word is still a failure", () => {
    expect(run("وبرغل", "ولحم", "برغل", "ar").failures).toHaveLength(1);
  });
  it("Latin words keep whole-token matching (substring does not count)", () => {
    expect(run("peanuts", "peanuts", "nut", "en").failures).toHaveLength(1);
  });
});
