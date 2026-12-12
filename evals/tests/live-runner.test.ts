// Live runner and batch path against a FAKE client: no network, no key, no SDK. Real API use needs the owner's approval.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ALLERGEN_KEYS } from "../../app/shared/constants.js";
import { allergens, menuOf, wire } from "../../app/tests/stage-c/helpers.js";
import { main, runLive, type Deps, type MenuEntry } from "../harness/cli.js";
import { costNano, costNanoUpper, usd, type Usage } from "../harness/cost.js";
import { makeLiveBatchRunner, makeLiveRunner, parseDotenvKey, resolveApiEnv } from "../harness/live.js";
import { predFromRaw, type BatchItemResult, type EvalClient, type EvalParams, type RawResponse } from "../harness/pipeline.js";
import { loadRun, rescoreRun } from "../harness/runs.js";
import { dish, gold, meta } from "../fixtures/handmade/build.js";

// These tests pin the runner logic to chunks of 8 (call counts below depend on it). The real harness uses
// the app value ENRICH_BATCH_MAX_DISHES (3 since 2026-12-12, Netlify 30 s limit).
vi.mock("../../app/shared/constants.js", async (orig) => ({ ...(await orig<typeof import("../../app/shared/constants.js")>()), ENRICH_BATCH_MAX_DISHES: 8 }));

const MODEL = "claude-opus-5-5";
const U: Usage = { input_tokens: 2000, output_tokens: 1000, cache_read_input_tokens: 5000, cache_creation_input_tokens: 300 };
const ok = (text: unknown, o: Partial<RawResponse> = {}): RawResponse => ({ model: MODEL, stop_reason: "end_turn", text: typeof text === "string" ? text : JSON.stringify(text), usage: U, ...o });
const names = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `Dish ${i + 1}`, desc: i === 0 ? "pad thai with peanuts" : null }));
const menu10 = () => menuOf([{ name: "Mains", dishes: names(10) }], [], ["thai"]);
const isA = (p: EvalParams) => p.messages[0]!.content.some((b) => b.type === "image");
const idsOf = (p: EvalParams): string[] => { const t = (p.messages[0]!.content.find((b) => b.type === "text") as { text: string }).text; return /ids copied exactly: ([^.]*)\. user_language/.exec(t)![1]!.split(", "); };
const wireFor = (p: EvalParams) => ({ dishes: idsOf(p).map((id) => wire(id, { allergens: allergens("not_expected", id === "s1-d1" ? { peanuts: { level: "stated", evidence: "menu: 'peanuts'" } } : {}) })) });

/** Scripted fake: `a` and `b` decide each answer; every call is recorded. */
function fake(a: (p: EvalParams, n: number) => RawResponse | Error, b: (p: EvalParams, n: number) => RawResponse | Error = (p) => ok(wireFor(p))) {
  const sent: EvalParams[] = []; let na = 0, nb = 0;
  const client: EvalClient = {
    async send(p) { sent.push(p); const r = isA(p) ? a(p, na++) : b(p, nb++); if (r instanceof Error) throw r; return r; },
    async batchCreate() { throw new Error("not a batch test"); }, async batchStatus() { return { ended: true }; }, async batchResults() { return []; },
  };
  return { client, sent };
}
function menusDirFor(ids: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), "live-"));
  for (const id of ids) { mkdirSync(join(dir, id)); writeFileSync(join(dir, id, "image-1.png"), Buffer.from("fake-png")); writeFileSync(join(dir, id, "image-2.png"), Buffer.from("fake-png-2")); }
  return dir;
}
const entry = (id: string): MenuEntry => ({ meta: meta(id, { split: "dev" }), gold: gold([dish("s1-d1", "X")]) });
const runner = (dir: string, client: EvalClient) => makeLiveRunner({ model: MODEL, batch: false, menusDir: dir, apiKey: "sk-ant-FAKE" }, async () => client);

describe("realtime runner (fake client)", () => {
  it("happy path: A, B in chunks of 8, stage C in code, usage incl. cache tokens recorded, params follow the app contract", async () => {
    const { client, sent } = fake(() => ok(menu10()));
    const r = await runner(menusDirFor(["m1"]), client)(entry("m1"));
    expect(r.pred!.status).toBe("ok");
    expect(r.pred!.dishes).toHaveLength(10);
    expect(sent).toHaveLength(3); // A + B(8) + B(2)
    expect(r.usages).toHaveLength(3);
    expect(r.usages[0]).toMatchObject({ cache_read_input_tokens: 5000, cache_creation_input_tokens: 300 });
    expect(r.models.every((m) => m === MODEL)).toBe(true);
    const d1 = r.pred!.dishes.find((d) => d.id === "s1-d1")!;
    expect(d1.allergens.find((f) => f.allergen === "peanuts")!.level).toBe("stated");
    expect(r.pred!.dishes.every((d) => d.allergens.length === ALLERGEN_KEYS.length && !d.analysis_failed)).toBe(true);
    for (const p of sent) {
      expect(p.model).toBe(MODEL);
      expect(Object.keys(p).sort()).toEqual(["max_tokens", "messages", "model", "output_config", "system", "thinking"]); // no fallbacks, betas, temperature, prefill
    }
    const a = sent[0]!.messages[0]!.content;
    expect(a.map((b) => b.type)).toEqual(["image", "image", "text"]); // images first, page order
    expect(predFromRaw(r.raw!)!.dishes).toEqual(r.pred!.dishes); // stage C re-run offline gives the same answer
  });
  it("refusal then valid answer: one retry, both attempts paid and counted", async () => {
    const { client } = fake((_, n) => (n === 0 ? ok("", { stop_reason: "refusal" }) : ok(menu10())));
    const r = await runner(menusDirFor(["m1"]), client)(entry("m1"));
    expect(r.pred!.status).toBe("ok");
    expect(r.usages).toHaveLength(4);
  });
  it("stage A refused twice -> pred null with a reason (scored as missed, never dropped)", async () => {
    const { client, sent } = fake(() => ok("", { stop_reason: "refusal" }));
    const r = await runner(menusDirFor(["m1"]), client)(entry("m1"));
    expect(r.pred).toBeNull();
    expect(r.error).toContain("refusal");
    expect(sent).toHaveLength(2);
  });
  it("invalid JSON from B twice -> C-3 fail-safe: dishes marked failed, keys ask (raised only by code), never not_expected", async () => {
    const { client } = fake(() => ok(menu10()), (p) => (idsOf(p).length === 8 ? ok("{not json") : ok(wireFor(p))));
    const r = await runner(menusDirFor(["m1"]), client)(entry("m1"));
    const failed = r.pred!.dishes.filter((d) => d.analysis_failed);
    expect(failed.map((d) => d.id)).toEqual(Array.from({ length: 8 }, (_, i) => `s1-d${i + 1}`));
    for (const d of failed) expect(d.allergens.some((f) => f.level === "not_expected")).toBe(false); // C-3 is a start state; code may only raise it
    for (const d of failed.filter((x) => x.id !== "s1-d1")) expect(d.allergens.every((f) => f.level === "ask")).toBe(true); // s1-d1 names peanuts: keyword backstop raises it
  });
  it("a response from a model outside EVALUATED_MODELS is never used and is counted as a mismatch", async () => {
    const { client } = fake(() => ok(menu10(), { model: "claude-haiku-5-5" }));
    const dir = menusDirFor(["m1"]);
    const out = await runLive([entry("m1")], runner(dir, client), 5);
    expect(out.menus[0]!.pred).toBeNull();
    expect(out.modelMismatches).toBe(2);
  });
  it("missing images and upstream errors fail the menu, not the run", async () => {
    const dir = menusDirFor(["m2"]);
    const { client } = fake(() => new Error("boom"));
    expect((await runner(dir, client)(entry("no-images"))).error).toContain("no image-N");
    expect((await runner(dir, client)(entry("m2"))).pred).toBeNull();
  });
  it("model outside EVALUATED_MODELS cannot build a runner (no client, no key use)", () => {
    const factory = vi.fn();
    expect(() => makeLiveRunner({ model: "claude-haiku-5-5", batch: false, apiKey: "k" }, factory)).toThrow(/EVALUATED_MODELS/);
    expect(() => makeLiveBatchRunner({ model: "claude-haiku-5-5", batch: true, apiKey: "k", budgetUsd: 1 }, factory)).toThrow(/EVALUATED_MODELS/);
    expect(factory).not.toHaveBeenCalled();
  });
  it("budget abort: stops at the next menu boundary once spend passes the approved figure", async () => {
    const big: Usage = { input_tokens: 0, output_tokens: 60_000 }; // $1.20 per call
    const { client, sent } = fake(() => ok(menu10(), { usage: big }), (p) => ok(wireFor(p), { usage: big }));
    const out = await runLive([entry("m1"), entry("m2"), entry("m3")], runner(menusDirFor(["m1", "m2", "m3"]), client), 1);
    expect(out.aborted).toBe(true);
    expect(out.menus).toHaveLength(1);
    expect(sent.length).toBe(3); // only m1 was called (A + 2 B)
    expect(out.abortReason).toContain("budget exceeded");
  });
});

/** Fake Batches API: records created batches, ends after `pollsToEnd` polls, returns per-request results from `answer`. */
function fakeBatch(answer: (cid: string, p: EvalParams) => BatchItemResult, pollsToEnd = 2) {
  const created: { id: string; reqs: { custom_id: string; params: EvalParams }[] }[] = []; let polls = 0;
  const client: EvalClient = {
    async send() { throw new Error("realtime call in a batch test"); },
    async batchCreate(reqs) { const id = `batch_${created.length + 1}`; created.push({ id, reqs }); polls = 0; return { id }; },
    async batchStatus() { return { ended: ++polls > pollsToEnd }; },
    async batchResults(id) { return created.find((c) => c.id === id)!.reqs.map((r) => ({ custom_id: r.custom_id, result: answer(r.custom_id, r.params) })); },
  };
  return { client, created };
}
const bok = (r: RawResponse): BatchItemResult => ({ type: "succeeded", response: r });

describe("batch path (fake Batches API)", () => {
  const ids = ["m1", "m2", "m3"];
  const answer = (cid: string, p: EvalParams): BatchItemResult => {
    if (cid === "a-m2") return { type: "errored" };
    if (cid.startsWith("a-")) return bok(ok(menu10()));
    if (cid === "b-m3-1") return { type: "expired" }; // second chunk of m3 (2 dishes)
    return bok(ok(wireFor(p)));
  };
  it("partial failure: failed menu and failed chunk are isolated; others finish; polling runs; usage is batch-priced; raw saved", async () => {
    const { client, created } = fakeBatch(answer);
    const sleep = vi.fn(async () => {});
    const hook = vi.fn();
    const run = makeLiveBatchRunner({ model: MODEL, batch: true, menusDir: menusDirFor(ids), apiKey: "sk-ant-FAKE", budgetUsd: 5 }, async () => client);
    const o = await run(ids.map(entry), { sleep, pollMs: 10, onBatchCreated: hook });
    expect(created.map((c) => c.reqs.length)).toEqual([3, 4]); // A: 3 menus; B: m1 and m3 x 2 chunks each (m2 failed in A)
    expect(sleep).toHaveBeenCalledTimes(4); // 2 polls per round
    expect(hook.mock.calls.map((c) => c[0])).toEqual(["A", "B"]);
    expect(o.batchIds).toEqual(["batch_1", "batch_2"]);
    expect(o.results.get("m2")!.pred).toBeNull();
    expect(o.results.get("m2")!.error).toContain("errored");
    expect(o.results.get("m1")!.pred!.dishes.some((d) => d.analysis_failed)).toBe(false);
    const m3 = o.results.get("m3")!.pred!.dishes;
    expect(m3.filter((d) => d.analysis_failed).map((d) => d.id)).toEqual(["s1-d9", "s1-d10"]);
    expect(m3.find((d) => d.id === "s1-d9")!.allergens.every((f) => f.level === "ask")).toBe(true);
    const us = o.results.get("m1")!.usages;
    expect(us.every((u) => u.batch === true)).toBe(true);
    expect(o.results.get("m1")!.raw!.batches).toHaveLength(2);
    expect(o.aborted).toBe(false);
    // 50% discount in cost.ts; the "does not stack with caching" upper bound is higher when cache tokens exist [Verify]
    expect(costNano(us[0]!)).toBe(costNano({ ...us[0]!, batch: false }) / 2);
    expect(costNanoUpper(us[0]!)).toBeGreaterThan(costNano(us[0]!));
    expect(o.spentUpperUsd).toBeGreaterThan(o.spentUsd);
    expect(usd(costNano({ input_tokens: 1_000_000, output_tokens: 0, batch: true }))).toBe(2);
  });
  it("budget abort between rounds: stage B is never submitted; unfinished menus are omitted, not faked", async () => {
    const { client, created } = fakeBatch(answer);
    const run = makeLiveBatchRunner({ model: MODEL, batch: true, menusDir: menusDirFor(ids), apiKey: "k", budgetUsd: 0.0001 }, async () => client);
    const o = await run(ids.map(entry), { sleep: async () => {} });
    expect(o.aborted).toBe(true);
    expect(created).toHaveLength(1);
    expect([...o.results.keys()]).toEqual(["m2"]); // only the menu whose stage A already failed is final
    expect(o.abortReason).toContain("stage B not submitted");
  });
  it("a batch that never ends throws with the batch id (paid work is traceable)", async () => {
    const { client } = fakeBatch(answer, 1e9);
    const run = makeLiveBatchRunner({ model: MODEL, batch: true, menusDir: menusDirFor(ids), apiKey: "k", budgetUsd: 5 }, async () => client);
    await expect(run(ids.map(entry), { sleep: async () => {}, pollMs: 1000, maxWaitMs: 3000 })).rejects.toThrow(/batch_1.*did not end/);
  });
  it("CLI: --live --batch saves raw answers, batch ids and zero-API rescore re-runs stage C", async () => {
    const dir = menusDirFor(["dev-1"]);
    const mdir = mkdtempSync(join(tmpdir(), "m-")), runs = mkdtempSync(join(tmpdir(), "r-"));
    mkdirSync(join(mdir, "dev-1")); writeFileSync(join(mdir, "dev-1", "meta.json"), JSON.stringify({ slice: "clean-en", split: "dev", authored: false, language: "en" }));
    writeFileSync(join(mdir, "dev-1", "expected.json"), JSON.stringify(gold([dish("s1-d1", "Dish 1", { peanuts: "stated" })])));
    writeFileSync(join(mdir, "dev-1", "image-1.png"), "x");
    const { client } = fakeBatch(answer, 0); // ends on the first poll: main() uses the real sleep
    const out: string[] = [], err: string[] = [];
    const makeRunner = vi.fn(); 
    const d: Deps = { out: (s) => out.push(s), err: (s) => err.push(s), makeRunner, makeBatchRunner: (o) => makeLiveBatchRunner({ ...o, menusDir: mdir }, async () => client), now: () => new Date("2026-12-11T10:00:00Z") };
    expect(await main(["--live", "--batch", "--budget", "5", "--menus-dir", mdir, "--runs-dir", runs], { ANTHROPIC_API_KEY: "sk-ant-SENTINEL" }, d)).toBe(0);
    expect(makeRunner).not.toHaveBeenCalled();
    expect([...out, ...err].join("\n")).not.toContain("sk-ant-");
    const [id] = readdirSync(runs);
    const saved = loadRun(runs, id!);
    expect(saved.meta.batchIds).toEqual(["A:batch_1", "B:batch_2"]);
    expect(saved.menus[0]!.raw!.batches.length).toBeGreaterThan(0);
    const g = (await import("../harness/cli.js")).loadMenus(mdir);
    expect(rescoreRun(saved, g).scores.recall.strict.recall).toBe(1);
    void dir;
  });
  it("live guards: a model outside EVALUATED_MODELS builds nothing", async () => {
    const x = { makeRunner: vi.fn(), makeBatchRunner: vi.fn() };
    const err: string[] = [];
    const mdir = mkdtempSync(join(tmpdir(), "m-"));
    expect(await main(["--live", "--batch", "--budget", "5", "--model", "claude-haiku-5-5", "--menus-dir", mdir], { ANTHROPIC_API_KEY: "k" }, { out: () => {}, err: (s) => err.push(s), ...x })).toBe(2);
    expect(x.makeRunner).not.toHaveBeenCalled();
    expect(x.makeBatchRunner).not.toHaveBeenCalled();
  });
});

describe("API key handling", () => {
  it("reads ANTHROPIC_API_KEY from process env first, then a dotenv file; parses quotes and comments", () => {
    expect(parseDotenvKey("# c\nFOO=1\nexport ANTHROPIC_API_KEY=\"sk-ant-x\"\n")).toBe("sk-ant-x");
    expect(parseDotenvKey("ANTHROPIC_API_KEY=\n")).toBeUndefined();
    const f = join(mkdtempSync(join(tmpdir(), "env-")), ".env");
    writeFileSync(f, "ANTHROPIC_API_KEY=sk-ant-file\n");
    expect(resolveApiEnv({ ANTHROPIC_API_KEY: "sk-ant-env" }, [f]).ANTHROPIC_API_KEY).toBe("sk-ant-env");
    expect(resolveApiEnv({}, [f]).ANTHROPIC_API_KEY).toBe("sk-ant-file");
    expect(resolveApiEnv({}, [join(tmpdir(), "nope.env")]).ANTHROPIC_API_KEY).toBeUndefined();
  });
  it(".env files are git-ignored", () => {
    const gi = readFileSync(join(process.cwd(), "../.gitignore"), "utf8").split("\n").map((l) => l.trim());
    expect(gi).toContain(".env");
    expect(gi).toContain(".env.*");
  });
});
