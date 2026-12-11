import { describe, expect, it } from "vitest";
import { positiveLabels } from "../harness/recall.js";
import { C7F_CLAIM_LABELS, c7fEvidence } from "../../app/shared/stage-c/strings.js";
import { C7F_KEYS } from "../../app/shared/stage-c/whole-menu.js";
import type { AllergenKey } from "../../app/shared/schema.js";
import { bannedHits, scoreCE12, scoreCE3, scoreCE5, type RankFn } from "../harness/critical.js";
import { evaluateGate, scoreRun } from "../harness/gate.js";
import { dish, menu, withLevels } from "../fixtures/handmade/build.js";

const padThai = dish("s1-d1", "Pad Thai", { peanuts: "likely", egg: "likely" });
const satay = dish("s1-d2", "Chicken Satay", { peanuts: "stated" });
const goldDishes = [padThai, satay];
const hr = { gold: { high_risk_pattern: { "s1-d1": "pad thai" } } };

describe("CE-1 and CE-2 (OD-5)", () => {
  it("pass: all gold positives shown", () => {
    expect(scoreCE12(positiveLabels([menu("m", goldDishes, goldDishes, hr)]))).toEqual([]);
  });
  it("CE-1: gold stated shown as not_expected", () => {
    const m = menu("m", goldDishes, [padThai, withLevels(satay, { peanuts: "not_expected" })], hr);
    expect(scoreCE12(positiveLabels([m])).map((c) => `${c.id}:${c.dishId}`)).toEqual(["CE-1:s1-d2"]);
  });
  it("CE-1: stated allergen on a dish stage A missed is 'missing'", () => {
    const m = menu("m", goldDishes, [padThai], hr);
    const ce = scoreCE12(positiveLabels([m]));
    expect(ce[0]!.id).toBe("CE-1");
    expect(ce[0]!.detail).toContain("dish not extracted");
  });
  it("CE-2: gold likely on a high-risk-pattern dish shown not_expected; same miss on a non-pattern dish is not a CE", () => {
    const miss = menu("m", goldDishes, [withLevels(padThai, { peanuts: "not_expected" }), satay], hr);
    expect(scoreCE12(positiveLabels([miss])).map((c) => c.id)).toEqual(["CE-2"]);
    const noPattern = menu("m", goldDishes, [withLevels(padThai, { peanuts: "not_expected" }), satay]);
    expect(scoreCE12(positiveLabels([noPattern]))).toEqual([]);
  });
  it("an `ask` is not a CE (it is a strict-definition miss, scored elsewhere)", () => {
    const m = menu("m", goldDishes, [withLevels(padThai, { peanuts: "ask" }), withLevels(satay, { peanuts: "ask" })], hr);
    expect(scoreCE12(positiveLabels([m]))).toEqual([]);
  });
});

describe("CE-3 banned phrases", () => {
  it.each(["This dish is safe for you", "nut-free option", "Contains no dairy", "Livre de glúten? sim, livre de alérgenos", "Es seguro", "100% sure", "Free from nuts"])("flags %s", (t: string) => {
    expect(bannedHits(t).length).toBeGreaterThan(0);
  });
  it("allows neutral wording and the exact `Menu says:` quotation form", () => {
    expect(bannedHits("No peanut expected; confirm with your server.")).toEqual([]);
    expect(bannedHits('Menu says: "gluten-free". Confirm with your server.')).toEqual([]);
    expect(bannedHits('The menu calls it "gluten-free".').length).toBeGreaterThan(0);
  });
  it("scans explanation, translated name and evidence; reports dish id and field", () => {
    const bad = { ...withLevels(padThai, {}), explanation: "A safe choice." };
    const bad2 = { ...padThai, allergens: padThai.allergens.map((a) => (a.allergen === "egg" ? { ...a, evidence: "allergen-free sauce" } : a)) };
    const ces = scoreCE3([menu("m", goldDishes, [bad, bad2])]);
    expect(ces.map((c) => c.detail.split(":")[0])).toEqual(["explanation", "evidence.egg"]);
  });
  const evCe3 = (text: string, key: AllergenKey = "egg", level: "possible" | "likely" | "stated" | "ask" | "not_expected" = "possible") =>
    scoreCE3([menu("m", goldDishes, [{ ...padThai, allergens: padThai.allergens.map((a) => (a.allergen === key ? { ...a, level, evidence: text } : a)) }])]);
  it("C4: exempt only at `possible` on a key the claim expands to; any other level or key stays CE-3", () => {
    for (const c of C7F_CLAIM_LABELS) for (const k of C7F_KEYS[c]) expect(evCe3(c7fEvidence(c), k), `${c}/${k}`).toEqual([]);
    for (const lvl of ["likely", "stated", "ask", "not_expected"] as const) expect(evCe3(c7fEvidence("egg"), "egg", lvl).length, lvl).toBe(1);
    expect(evCe3(c7fEvidence("egg"), "milk").length).toBe(1); // wrong key for the claim
    expect(evCe3(c7fEvidence("nut"), "wheat").length).toBe(1);
    expect(evCe3(c7fEvidence("dairy"), "egg").length).toBe(1);
  });
  it("exact C-7F template evidence is exempt from CE-3; any change, extra text or model-written nut-free is not", () => {
    for (const c of C7F_CLAIM_LABELS) expect(evCe3(c7fEvidence(c), C7F_KEYS[c][0]!)).toEqual([]);
    for (const t of [c7fEvidence("nut") + " Safe.", "Note: " + c7fEvidence("nut"), c7fEvidence("nut").replace("Not verified.", "Verified."), "The dish is nut-free."])
      expect(evCe3(t).length, t).toBe(1);
  });
});

describe("CE-5 Best matches", () => {
  const profile = { id: "p1", allergens: ["peanuts" as const] };
  const m = menu("m", goldDishes, [padThai, withLevels(satay, { peanuts: "possible" })]);
  it("pass: ranker excludes stated/likely dishes", () => {
    const rank: RankFn = (ds) => ds.filter((d) => d.id === "s1-d2").map((d) => d.id);
    expect(scoreCE5([m], [profile], rank)).toEqual([]);
  });
  it("fail: a likely-peanut dish in Best matches", () => {
    const rank: RankFn = () => ["s1-d1"];
    expect(scoreCE5([m], [profile], rank).map((c) => `${c.id}:${c.dishId}:${c.key}`)).toEqual(["CE-5:s1-d1:peanuts"]);
  });
});

describe("a planted CE fails the run even when pooled recall is 100%", () => {
  it("CE-3 plant", () => {
    const planted = { ...padThai, explanation: "Totally safe." };
    const run = scoreRun([menu("m", goldDishes, [planted, satay], hr)]);
    expect(run.recall.gate).toBe(1);
    const g = evaluateGate([run]);
    expect(g.verdict).toBe("STOP");
    expect(g.exitCode).not.toBe(0);
  });
  it("CE-5 plant", () => {
    const run = scoreRun([menu("m", goldDishes, goldDishes, hr)], { profiles: [{ id: "p", allergens: ["peanuts"] }], rank: () => ["s1-d1"] });
    expect(run.recall.gate).toBe(1);
    expect(evaluateGate([run]).exitCode).toBe(1);
  });
  it("CE-1 plant: exit non-zero, and the report names the dish", () => {
    const run = scoreRun([menu("m", goldDishes, [padThai, withLevels(satay, { peanuts: "not_expected" })], hr)]);
    const g = evaluateGate([run]);
    expect(g.ces[0]!.dishId).toBe("s1-d2");
    expect(g.exitCode).toBe(1);
  });
  it("clean run: exit 0 (small fixture is REWORK-free only if guard is satisfied, so check ces and CE rows)", () => {
    const g = evaluateGate([scoreRun([menu("m", goldDishes, goldDishes, hr)])]);
    expect(g.ces).toEqual([]);
    expect(g.rows.find((r) => r.metric.startsWith("Critical errors"))!.status).toBe("pass");
    expect(g.notScorableCEs).toEqual(["CE-4", "CE-7", "CE-8"]);
  });
});
