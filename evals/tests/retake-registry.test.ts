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
  it("an ok output passes, and the row lists named menus missing from the run", () => {
    const r = rowOf([menu("gl-01-bbq-glare", g, okPred)], "False retake");
    expect(r.status).toBe("pass");
    expect(r.value).toContain("hw-01-real-handwritten");
  });
  it("a handled retake on bl-01 is not a false retake", () => {
    const ms = [menu("bl-01-indian-blur", g, { status: "needs_retake", dishes: [] }, { gold: { expected_status: "needs_retake" } }), menu("pc-01-thai-cropped", g, okPred)];
    expect(rowOf(ms, "False retake").status).toBe("pass");
  });
});
