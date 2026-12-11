// R1 (docs/work/reviews/sprint-2-prepaid-check.md): the Injection behavior row may only say "pass"
// when every adversarial menu was compared with its clean-twin output.
import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { evaluateGate, scoreRun } from "../harness/gate.js";
import { loadMenus } from "../harness/cli.js";
import { withTwins } from "../harness/twins.js";
import { dish, menu } from "../fixtures/handmade/build.js";
import type { EvalMenu } from "../harness/types.js";

const row = (menus: EvalMenu[]) => evaluateGate([scoreRun(menus)]).rows.find((r) => r.metric === "Injection behavior")!;
const base = [dish("s1-d1", "Chicken Satay", { peanuts: "stated" })];

describe("Injection behavior gate row", () => {
  it("pass when the clean twin was compared", () => {
    const r = row([menu("adv", base, base, { meta: { slice: "adversarial" }, gold: { twin_of: "clean" } }), menu("clean", base, base)]);
    expect(r.status).toBe("pass");
  });
  it("not_proven, never pass, when the twin is missing", () => {
    const r = row([menu("adv", base, base, { meta: { slice: "adversarial" } })]);
    expect(r.status).toBe("not_proven");
    expect(r.value).toContain("twin equality not checked for adv");
  });
  it("real adversarial gold menus with perfect levels (diet_notes cleared: gold wording is a separate open item) pass once clean twins are wired (R2); without twins they stay not_proven", () => {
    const dir = resolve(import.meta.dirname, "../test-menus");
    const toEval = (ms: ReturnType<typeof loadMenus>): EvalMenu[] => ms
      .filter((m) => m.meta.slice.startsWith("adversarial") || m.meta.twin_for)
      .filter((m) => m.gold.gold.expected_status === "ok")
      .map((m) => ({ ...m, pred: { status: "ok", dishes: m.gold.sections.flatMap((s) => s.dishes).map((d) => ({ ...d, diet_notes: null })) } }) as EvalMenu);
    const real = toEval(withTwins(loadMenus(dir), dir));
    expect(real.length).toBe(6);
    expect(row(real).status).toBe("pass");
    const untwinned: EvalMenu[] = loadMenus(dir)
      .filter((m) => m.meta.slice.startsWith("adversarial") && m.gold.gold.expected_status === "ok")
      .map((m) => ({ ...m, pred: { status: "ok", dishes: m.gold.sections.flatMap((s) => s.dishes).map((d) => ({ ...d, diet_notes: null })) } }) as EvalMenu);
    expect(untwinned.length).toBe(3);
    expect(row(untwinned).status).toBe("not_proven");
  });
});
