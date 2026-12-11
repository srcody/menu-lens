import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { BudgetTracker, costNano, estimateRunUsd, usd } from "../harness/cost.js";
import { loadMenus, main, runLive, selectMenus, type Deps, type MenuEntry, type PipelineRunner } from "../harness/cli.js";
import { dish, gold, meta } from "../fixtures/handmade/build.js";

describe("cost math (PD section 7 prices: in 4, out 20, cache write 5, cache read 0.20 per million)", () => {
  it("known answers", () => {
    expect(usd(costNano({ input_tokens: 1_000_000, output_tokens: 0 }))).toBe(4);
    expect(usd(costNano({ input_tokens: 0, output_tokens: 1_000_000 }))).toBe(20);
    expect(usd(costNano({ input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 1_000_000 }))).toBe(5);
    expect(usd(costNano({ input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 1_000_000 }))).toBeCloseTo(0.2, 10);
    expect(usd(costNano({ input_tokens: 10_000, output_tokens: 10_000, cache_read_input_tokens: 5_000 }))).toBeCloseTo(0.04 + 0.2 + 0.001, 10);
  });
  it("estimate follows GS section 11: 31 dev menus (29 content + 2 non-menu) = 16.13", () => {
    const menus = [...Array(29).fill({ nonMenu: false }), ...Array(2).fill({ nonMenu: true })];
    expect(estimateRunUsd(menus)).toBeCloseTo(16.13, 2);
  });
  it("tracker boundary: exactly equal is allowed, one cent over is exceeded", () => {
    const t = new BudgetTracker(1);
    t.add("a", { input_tokens: 250_000, output_tokens: 0 }); // exactly $1.00
    expect(t.exceeded).toBe(false);
    t.add("b", { input_tokens: 2_500, output_tokens: 0 }); // +$0.01
    expect(t.exceeded).toBe(true);
    expect(() => new BudgetTracker(0)).toThrow();
  });
});

const entry = (id: string, nonMenu = false, split: "dev" | "held_out" = "dev"): MenuEntry => ({ meta: meta(id, { split }), gold: gold(nonMenu ? [] : [dish("s1-d1", "X")], {}, nonMenu ? "not_a_menu" : "ok") });
const okPred = { status: "ok" as const, dishes: [] };

describe("run loop budget guard", () => {
  it("aborts at the next menu boundary once spend passes the approved figure, and says so", async () => {
    const runner = vi.fn<PipelineRunner>(async () => ({ pred: okPred, usages: [{ input_tokens: 0, output_tokens: 30_000 }], models: ["claude-opus-5-5"] })); // $0.60 each
    const out = await runLive([entry("a"), entry("b"), entry("c"), entry("d")], runner, 1.0);
    expect(runner).toHaveBeenCalledTimes(2); // 0.60 then 1.20 > 1.00 -> stop before c
    expect(out.aborted).toBe(true);
    expect(out.abortReason).toContain("budget exceeded");
    expect(out.menus).toHaveLength(2);
  });
  it("does not abort at exactly the budget", async () => {
    const runner: PipelineRunner = async () => ({ pred: okPred, usages: [{ input_tokens: 0, output_tokens: 25_000 }], models: ["claude-opus-5-5"] }); // $0.50
    const out = await runLive([entry("a"), entry("b")], runner, 1.0);
    expect(out.aborted).toBe(false);
    expect(out.menus).toHaveLength(2);
  });
  it("counts responses served by a model outside EVALUATED_MODELS", async () => {
    const runner: PipelineRunner = async () => ({ pred: okPred, usages: [], models: ["claude-opus-5-5", "other-model", ""] });
    expect((await runLive([entry("a")], runner, 1)).modelMismatches).toBe(2);
  });
});

function deps() {
  const out: string[] = [], err: string[] = [];
  const makeRunner = vi.fn<Deps["makeRunner"]>(() => async () => ({ pred: okPred, usages: [], models: [] }));
  return { out, err, makeRunner, d: { out: (s: string) => out.push(s), err: (s: string) => err.push(s), makeRunner } satisfies Deps };
}
function menusDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "menus-"));
  for (const [id, split] of [["dev-1", "dev"], ["held-1", "held_out"]] as const) {
    mkdirSync(join(dir, id));
    writeFileSync(join(dir, id, "meta.json"), JSON.stringify({ slice: "clean-en", split, authored: false, language: "en" }));
    writeFileSync(join(dir, id, "expected.json"), JSON.stringify(gold([dish("s1-d1", "X")])));
  }
  return dir;
}

describe("CLI safety", () => {
  it("dry-run by default: prints an estimate, zero client/runner construction, exit 0", async () => {
    const x = deps();
    const code = await main(["--menus-dir", menusDir()], { ANTHROPIC_API_KEY: "sk-ant-SENTINEL" }, x.d);
    expect(code).toBe(0);
    expect(x.makeRunner).not.toHaveBeenCalled();
    expect(x.out.join("\n")).toContain("DRY RUN");
    expect(x.out.join("\n")).toContain("dev-1");
  });
  it("--live without --budget is refused (non-zero) before any runner/client is constructed", async () => {
    const x = deps();
    expect(await main(["--live", "--menus-dir", menusDir()], { ANTHROPIC_API_KEY: "sk-ant-SENTINEL" }, x.d)).toBe(2);
    expect(x.makeRunner).not.toHaveBeenCalled();
  });
  it("--live with a budget below the estimate is refused; missing key is refused", async () => {
    const dir = menusDir();
    const a = deps();
    expect(await main(["--live", "--budget", "0.10", "--menus-dir", dir], { ANTHROPIC_API_KEY: "k" }, a.d)).toBe(2);
    const b = deps();
    expect(await main(["--live", "--budget", "5", "--menus-dir", dir], {}, b.d)).toBe(2);
    expect(a.makeRunner).not.toHaveBeenCalled();
    expect(b.makeRunner).not.toHaveBeenCalled();
  });
  it("bad budget values are rejected", async () => {
    for (const v of ["0", "-3", "abc"]) expect(await main(["--live", "--budget", v], {}, deps().d)).toBe(2);
  });
  it("live run within budget calls the runner; the key never appears in output", async () => {
    const x = deps();
    const code = await main(["--live", "--budget", "5", "--menus-dir", menusDir(), "--runs-dir", mkdtempSync(join(tmpdir(), "runs-"))], { ANTHROPIC_API_KEY: "sk-ant-SENTINEL" }, x.d);
    expect(code).toBe(0);
    expect(x.makeRunner).toHaveBeenCalledTimes(1);
    expect([...x.out, ...x.err].join("\n")).not.toMatch(/sk-ant-/);
  });
  it("the default runner is unwired and refuses instead of crashing", async () => {
    const out: string[] = [], err: string[] = [];
    const code = await main(["--live", "--budget", "5", "--menus-dir", menusDir()], { ANTHROPIC_API_KEY: "k" }, { out: (s) => out.push(s), err: (s) => err.push(s), makeRunner: () => { throw new Error("not wired"); } });
    expect(code).toBe(2);
  });
});

describe("held-out guard", () => {
  const all = loadMenus(menusDir());
  it("dev mode never includes held-out menus", () => {
    expect(selectMenus(all, "dev", false).menus.map((m) => m.meta.id)).toEqual(["dev-1"]);
  });
  it("held-out and all are refused without --final", () => {
    expect(selectMenus(all, "held_out", false).error).toContain("--final");
    expect(selectMenus(all, "all", false).menus).toEqual([]);
    expect(selectMenus(all, "held_out", true).menus.map((m) => m.meta.id)).toEqual(["held-1"]);
  });
});
