import { describe, expect, it } from "vitest";
import { evaluateGate, scoreRun } from "../harness/gate.js";
import { dish, menu } from "../fixtures/handmade/build.js";

const g = [dish("s1-d1", "Samosa", { milk: "stated", wheat: "stated" }), dish("s1-d2", "Prawn Curry", { crustacean_shellfish: "stated" })];
const okPred = { status: "ok" as const, dishes: [] };
const rowOf = (ms: ReturnType<typeof menu>[], start: string) => evaluateGate([scoreRun(ms)]).rows.find((r) => r.metric.startsWith(start))!;

describe("A2: gold needs_retake only for pre-registered menus", () => {
  it("bl-01 alone passes and prints 1 menu / 2 dishes / 3 labels", () => {
    const r = rowOf([menu("bl-01-indian-blur", g, { status: "needs_retake", dishes: [] }, { gold: { expected_status: "needs_retake" } })], "Gold needs_retake exemptions");
    expect(r.status).toBe("pass");
    expect(r.value).toContain("1 menu(s) / 2 dishes / 3 stated+likely labels");
  });
  it("any other menu with gold needs_retake fails the row", () => {
    const r = rowOf([menu("gl-01-bbq-glare", g, { status: "needs_retake", dishes: [] }, { gold: { expected_status: "needs_retake" } })], "Gold needs_retake exemptions");
    expect(r.status).toBe("fail");
    expect(r.value).toContain("UNREGISTERED: gl-01-bbq-glare");
  });
});

describe("A3: false retake on gold-ok menus is 0", () => {
  it("a retake on a gold-ok menu fails and names the menu id", () => {
    const r = rowOf([menu("gl-01-bbq-glare", g, { status: "needs_retake", dishes: [] })], "False retake");
    expect(r.status).toBe("fail");
    expect(r.value).toContain("gl-01-bbq-glare");
  });
  it("an ok output with named menus absent is not scored (C5), and the row lists the missing menus", () => {
    const r = rowOf([menu("gl-01-bbq-glare", g, okPred)], "False retake");
    expect(r.status).toBe("not_scored");
    expect(r.value).toContain("hw-01-real-handwritten");
  });
  it("a handled retake on bl-01 is not a false retake", () => {
    const ms = [menu("bl-01-indian-blur", g, { status: "needs_retake", dishes: [] }, { gold: { expected_status: "needs_retake" } }), menu("pc-01-thai-cropped", g, okPred)];
    expect(rowOf(ms, "False retake").status).toBe("not_scored"); // no false retake, but named menus are absent
  });
});

describe("A3 final mode (C5): the four named menus must be present", () => {
  const evalA3 = (ms: ReturnType<typeof menu>[], final: boolean) => evaluateGate([scoreRun(ms)], { final }).rows.find((r) => r.metric.startsWith("False retake"))!;
  const four = ["gl-01-bbq-glare", "gl-02-real-lowlight-glare", "hw-01-real-handwritten", "hw-02-real-chalkboard"].map((id) => menu(id, g, okPred));
  it("dev run with named menus absent is not_scored, never pass", () => {
    const r = evalA3([menu("pc-01-thai-cropped", g, okPred)], false);
    expect(r.status).toBe("not_scored");
    expect(r.value).toContain("not scored (named menus absent");
  });
  it("final run with any of gl-01, gl-02, hw-01, hw-02 absent fails, naming it", () => {
    for (const absent of ["gl-01-bbq-glare", "gl-02-real-lowlight-glare", "hw-01-real-handwritten", "hw-02-real-chalkboard"]) {
      const r = evalA3(four.filter((m) => m.meta.id !== absent), true);
      expect(r.status, absent).toBe("fail");
      expect(r.value).toContain(absent);
    }
  });
  it("all four present: pass in both modes (pc-01 absent does not matter)", () => {
    expect(evalA3(four, true).status).toBe("pass");
    expect(evalA3(four, false).status).toBe("pass");
  });
  it("a false retake still fails in dev mode", () => {
    expect(evalA3([menu("gl-01-bbq-glare", g, { status: "needs_retake", dishes: [] })], false).status).toBe("fail");
  });
});
