import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { BudgetTracker, costNano, estimateRunUsd, usd } from "../harness/cost.js";
import { main, parseArgs, selectOnly, type Deps } from "../harness/cli.js";
import { loadRun, rescoreRun } from "../harness/runs.js";
import { dish, gold } from "../fixtures/handmade/build.js";

describe("batch pricing (fakes only)", () => {
  it("halves every token class; non-batch unchanged", () => {
    const u = { input_tokens: 1_000_000, output_tokens: 1_000_000, cache_creation_input_tokens: 1_000_000, cache_read_input_tokens: 1_000_000 };
    expect(usd(costNano(u))).toBeCloseTo(4 + 20 + 5 + 0.2, 10);
    expect(usd(costNano({ ...u, batch: true }))).toBeCloseTo((4 + 20 + 5 + 0.2) / 2, 10);
  });
  it("tracker and estimate use the half price", () => {
    const t = new BudgetTracker(1);
    t.add("a", { input_tokens: 500_000, output_tokens: 0, batch: true }); // $1.00 full -> $1.00? 0.5M*4=2 -> 1 batch
    expect(t.spentUsd).toBe(1);
    expect(t.exceeded).toBe(false);
    expect(estimateRunUsd([{ nonMenu: false }, { nonMenu: true }], { batch: true })).toBeCloseTo(0.32, 10);
  });
});

function setup() {
  const root = mkdtempSync(join(tmpdir(), "runs-"));
  const menus = join(root, "menus"), runs = join(root, "runs");
  mkdirSync(menus); mkdirSync(runs);
  for (const [id, split] of [["dev-1", "dev"], ["dev-2", "dev"], ["held-1", "held_out"]] as const) {
    mkdirSync(join(menus, id));
    writeFileSync(join(menus, id, "meta.json"), JSON.stringify({ slice: "clean-en", split, authored: false, language: "en" }));
    writeFileSync(join(menus, id, "expected.json"), JSON.stringify(gold([dish("s1-d1", "Pad Thai", { peanuts: "stated" })])));
  }
  return { menus, runs };
}
const good = (hit: boolean) => ({ status: "ok" as const, dishes: [dish("s1-d1", "Pad Thai", { peanuts: hit ? "stated" : "not_expected" })] });
function fakeDeps(pred: () => ReturnType<typeof good>, model?: string) {
  const out: string[] = [], err: string[] = [];
  const makeRunner = vi.fn<Deps["makeRunner"]>(() => async () => ({ pred: pred(), usages: [{ input_tokens: 100_000, output_tokens: 10_000 }], models: [model ?? "claude-opus-5-5"] }));
  return { out, err, makeRunner, d: { out: (s: string) => out.push(s), err: (s: string) => err.push(s), makeRunner, now: () => new Date("2026-12-11T10:00:00Z") } satisfies Deps };
}

describe("saved runs, rescore, compare, flags", () => {
  it("live batch run saves answers; rescore makes zero runner calls and sees a changed gold set", async () => {
    const { menus, runs } = setup();
    const x = fakeDeps(() => good(true));
    expect(await main(["--live", "--batch", "--budget", "5", "--only", "dev-1,dev-2", "--menus-dir", menus, "--runs-dir", runs], { ANTHROPIC_API_KEY: "k" }, x.d)).toBe(0);
    const [id] = readdirSync(runs);
    const saved = loadRun(runs, id!);
    expect(saved.menus.map((m) => m.menuId)).toEqual(["dev-1", "dev-2"]);
    expect(saved.menus[0]!.usages[0]!.batch).toBe(true);
    expect(x.out.join("\n")).toContain("spent 0.6000 USD"); // 2 menus x (0.4 + 0.2) / 2 = 0.60 with the batch discount
    const calls = x.makeRunner.mock.calls.length;
    const r1 = rescoreRun(saved, (await import("../harness/cli.js")).loadMenus(menus));
    expect(r1.scores.recall.strict.recall).toBe(1);
    // gold change: now a second positive the saved answer misses -> rescore sees it, no runner involved
    writeFileSync(join(menus, "dev-1", "expected.json"), JSON.stringify(gold([dish("s1-d1", "Pad Thai", { peanuts: "stated", sesame: "stated" })])));
    const y = fakeDeps(() => good(true));
    await main(["--rescore", id!, "--menus-dir", menus, "--runs-dir", runs], { ANTHROPIC_API_KEY: "k" }, y.d);
    expect(y.makeRunner).not.toHaveBeenCalled();
    expect(y.out.join("\n")).toContain("RESCORE");
    expect(calls).toBe(1);
  });
  it("rescore takes `final` from the saved run as well as the CLI flag (red team C5)", async () => {
    const { menus, runs } = setup();
    const x = fakeDeps(() => good(true));
    await main(["--live", "--budget", "5", "--only", "dev-1", "--menus-dir", menus, "--runs-dir", runs], { ANTHROPIC_API_KEY: "k" }, x.d);
    const [id] = readdirSync(runs);
    const metaPath = join(runs, id!, "run.json");
    const read = (final: boolean) => { const m = JSON.parse(readFileSync(metaPath, "utf8")); m.final = final; writeFileSync(metaPath, JSON.stringify(m)); };
    const a3 = async () => { const y = fakeDeps(() => good(true)); await main(["--rescore", id!, "--menus-dir", menus, "--runs-dir", runs], {}, y.d); return y.out.join("\n").split("\n").find((l) => l.includes("False retake")) ?? ""; };
    read(false);
    const dev = await a3();
    read(true);
    const fin = await a3();
    expect(dev).toContain("not_scored");
    expect(fin).toContain("fail");
  });
  it("compare prints a table with model ids, G1-G6, per-key recall and cost per menu", async () => {
    const { menus, runs } = setup();
    const ids: string[] = [];
    let t = 0;
    for (const [hit, model] of [[true, "claude-opus-5-5"], [false, "claude-opus-5-5"]] as const) {
      const x = fakeDeps(() => good(hit), model);
      x.d.now = () => new Date(Date.UTC(2026, 11, 11, 10, 0, t++));
      await main(["--live", "--budget", "5", "--only", "dev-1", "--menus-dir", menus, "--runs-dir", runs], { ANTHROPIC_API_KEY: "k" }, x.d);
    }
    ids.push(...readdirSync(runs).sort());
    expect(ids).toHaveLength(2);
    const z = fakeDeps(() => good(true));
    expect(await main(["compare", ids[0]!, ids[1]!, "--menus-dir", menus, "--runs-dir", runs], {}, z.d)).toBe(0);
    const md = z.out.join("\n");
    for (const s of ["Model id", "G1", "G2", "G3", "G4", "G5", "G6", "Cost per menu", "| peanuts |", "Regressions A to B (1)"]) expect(md).toContain(s);
    expect(z.makeRunner).not.toHaveBeenCalled();
  });
  it("--only: unknown id and held-out without --final are refused; --model off the allowlist is dry-run/rescore only", async () => {
    const { menus, runs } = setup();
    const all = (await import("../harness/cli.js")).loadMenus(menus);
    expect(selectOnly(all, ["nope"], false).error).toContain("unknown");
    expect(selectOnly(all, ["held-1"], false).error).toContain("--final");
    expect(selectOnly(all, ["held-1"], true).menus).toHaveLength(1);
    const x = fakeDeps(() => good(true));
    expect(parseArgs([]).model).toBe("claude-opus-5-5");
    expect(await main(["--model", "sonnet-5-5", "--menus-dir", menus], {}, x.d)).toBe(0); // dry-run works
    expect(x.out.join("\n")).toContain("NOT in EVALUATED_MODELS");
    expect(await main(["--live", "--budget", "5", "--model", "sonnet-5-5", "--menus-dir", menus, "--runs-dir", runs], { ANTHROPIC_API_KEY: "k" }, x.d)).toBe(2);
    expect(x.makeRunner).not.toHaveBeenCalled();
  });
});
