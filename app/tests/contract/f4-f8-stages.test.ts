// PD §2.1 F-4, F-5, F-6 (stages A and B), F-8 with a scripted mock client. No network, no paid calls.
// F-6 for C'/D/E and F-7 (browser) are not testable here: see report ("not covered").
import Anthropic from "@anthropic-ai/sdk";
import { vi, afterEach, describe, expect, it } from "vitest";

// The app sends 1 dish per enrich call (shared/constants.ts). The request limit and prompt builders still support
// multi-dish batches (and the truncation split), so these tests pin the batch size at 3 to keep covering them.
vi.mock("../../shared/constants.js", async (orig) => ({ ...(await orig<typeof import("../../shared/constants.js")>()), ENRICH_BATCH_MAX_DISHES: 3 }));
import { createEnrichHandler } from "../../netlify/functions/enrich.js";
import { createExtractHandler } from "../../netlify/functions/extract.js";
import { ALLOWED_LOG_KEYS, createLogger } from "../../netlify/functions/lib/logger.js";
import { FAIL_REASONS } from "../../netlify/functions/lib/types.js";
import { OPUS, MockClient, captureLogs, deps, enrichBody, enrichReq, extractReq, firstDishId, imgEntry, makeJpeg, metaOf, okEnrich, okMenu, read, type Script } from "./helpers.js";

const FRIENDLY_A = "Menu Lens couldn't read this menu";
const FAILED_B = "Menu Lens couldn't check allergens for these dishes. Ask your server.";
const ext = (s: Script[], o = {}) => { const c = new MockClient(s); return { c, h: createExtractHandler(deps(c, o)) }; };
const enr = (s: Script[], o = {}) => { const c = new MockClient(s); return { c, h: createEnrichHandler(deps(c, o)) }; };
const typed = (status: number) => Anthropic.APIError.generate(status, { error: { message: "boom" } }, "boom", new Headers());

describe("F-4: model checked on message_start before any content is forwarded", () => {
  it("A: wrong model -> upstream aborted, zero model content reaches the client, 1 retry only", async () => {
    const { c, h } = ext([{ model: "claude-haiku-5-5", text: JSON.stringify({ SECRET_CONTENT: "LEAK" }), chunks: ['{"sections":"LEAK"}'] }]);
    const r = await read(await h(extractReq()));
    expect(c.callCount).toBe(2);
    expect(c.signals.every((s) => s.aborted)).toBe(true);
    expect(c.yielded.some((e) => e.type === "text")).toBe(false); // text never even consumed
    expect(r.text).not.toContain("LEAK");
    expect(r.lines.map((l) => l.type)).toEqual(["error", "meta"]);
    expect(metaOf(r)).toMatchObject({ status: "failed", fail_reason: "model_mismatch", model: "claude-haiku-5-5" });
  });
  it("B: missing or malformed message_start fails closed", async () => {
    for (const s of [{ noStart: true, text: "{}" }, { model: undefined, text: "{}" }, { model: "", text: "{}" }]) {
      const { h } = enr([s]);
      const r = await read(await h(enrichReq()));
      expect(r.lines.map((l) => l.type)).toEqual(["error", "meta"]);
      expect(metaOf(r).fail_reason).toBe("model_mismatch");
    }
  });
});

describe("F-5: meta envelope on every model response", () => {
  it("ok: model, prompt_id, schema_version, status, fail_reason", async () => {
    const a = await read(await ext([okMenu()]).h(extractReq()));
    expect(metaOf(a)).toEqual({ model: OPUS, prompt_id: "extract.v1", schema_version: "1.1", status: "ok", fail_reason: null });
    const b = await read(await enr([okEnrich()]).h(enrichReq()));
    expect(metaOf(b)).toEqual({ model: OPUS, prompt_id: "enrich.v1", schema_version: "1.1", status: "ok", fail_reason: null });
    expect(b.lines.filter((l) => l.type === "dish")).toHaveLength(1);
  });
  const cases: Record<string, Script> = {
    refusal: { model: OPUS, text: '{"dishes":[{"id":"LEAKED"}]}', stop: "refusal" },
    model_mismatch: { model: "claude-haiku-5-5", text: "LEAKED" },
    schema_invalid: { model: OPUS, text: '{"dishes":[{"id":"LEAKED"}]}' },
    truncation: { model: OPUS, text: '{"dishes":[{"id":"LEAKED"', stop: "max_tokens" },
    timeout: { hang: true },
    upstream_error: { throws: typed(500) },
  };
  it("covers every fail_reason", () => expect(Object.keys(cases).sort()).toEqual([...FAIL_REASONS].sort()));
  for (const [reason, script] of Object.entries(cases)) {
    it(`B ${reason}: status failed, no levels, no model text`, async () => {
      const { h } = enr([script], { deadlineMs: 60, idleMs: 60 });
      const r = await read(await h(enrichReq()));
      const m = metaOf(r);
      expect(Object.keys(m).sort()).toEqual(["fail_reason", "model", "prompt_id", "schema_version", "status"]);
      expect(m).toMatchObject({ status: "failed", fail_reason: reason });
      expect(r.text).not.toContain("LEAKED");
      expect(r.lines.some((l) => l.type === "dish")).toBe(false);
      expect(JSON.stringify(r.lines)).not.toMatch(/"level"/);
      expect(r.lines.find((l) => l.type === "error")?.message).toBe(FAILED_B);
    });
  }
});

describe("F-6 stage A: retry exactly once, then the friendly error (no later stage runs)", () => {
  for (const [name, s] of Object.entries({
    refusal: { model: OPUS, text: "x", stop: "refusal" } as Script,
    mismatch: { model: "other-model" } as Script,
    schema_invalid: { model: OPUS, text: '{"nope":1}' } as Script,
  })) {
    it(name, async () => {
      const { c, h } = ext([s]);
      const r = await read(await h(extractReq()));
      expect(c.callCount).toBe(2);
      expect(r.lines.find((l) => l.type === "error")?.message).toContain(FRIENDLY_A);
      expect(r.lines.some((l) => l.type === "menu")).toBe(false);
    });
  }
  it("retry can succeed", async () => {
    const { c, h } = ext([{ model: OPUS, text: "not json" }, okMenu()]);
    const r = await read(await h(extractReq()));
    expect(c.callCount).toBe(2);
    expect(metaOf(r).status).toBe("ok");
  });
  it("truncation: one retry with a higher max_tokens, then 'menu too long'", async () => {
    const { c, h } = ext([{ model: OPUS, text: "{", stop: "max_tokens" }]);
    const r = await read(await h(extractReq()));
    expect(c.callCount).toBe(2);
    expect(c.calls[1]!.max_tokens).toBeGreaterThan(c.calls[0]!.max_tokens);
    expect(r.lines.find((l) => l.type === "error")?.code).toBe("menu_too_long");
  });
  it("timeout is not retried", async () => {
    const { c, h } = ext([{ hang: true }], { deadlineMs: 50 });
    const res = await h(extractReq());
    expect(res.status).toBe(504);
    expect(c.callCount).toBe(1);
    expect(c.signals[0]!.aborted).toBe(true);
  });
});

describe("F-6 stage B: failed batch, one retry, truncation splits", () => {
  for (const [name, s] of Object.entries({
    refusal: { model: OPUS, text: "x", stop: "refusal" } as Script,
    mismatch: { model: "claude-haiku-5-5", text: JSON.stringify({ dishes: [] }) } as Script,
    schema_invalid: { model: OPUS, text: '{"dishes":[]}' } as Script, // wrong ids -> invalid
  })) {
    it(`${name}: 2 calls then failed`, async () => {
      const { c, h } = enr([s]);
      const r = await read(await h(enrichReq()));
      expect(c.callCount).toBe(2);
      expect(metaOf(r).status).toBe("failed");
    });
  }
  it("mismatching model with status ok upstream is never forwarded as ok (F-7 input)", async () => {
    const { h } = enr([{ model: "claude-haiku-5-5", text: JSON.stringify({ dishes: [] }) }]);
    const m = metaOf(await read(await h(enrichReq())));
    expect(m.status).toBe("failed");
    expect(m.model).toBe("claude-haiku-5-5");
  });
  it("truncation: split into two halves, merged when both succeed", async () => {
    const ids = ["s1-d1", "s2-d1"];
    const half = (id: string): Script => okEnrich(id);
    const { c, h } = enr([{ model: OPUS, text: "{", stop: "max_tokens" }, half("s1-d1"), half("s2-d1")]);
    const r = await read(await h(enrichReq(enrichBody({ batch_dish_ids: ids }))));
    expect(c.callCount).toBe(3);
    expect(r.lines.filter((l) => l.type === "dish").map((l) => l.dish.id)).toEqual(ids);
    expect(metaOf(r).status).toBe("ok");
  });
  it("truncation: a failed half fails the whole batch (closed)", async () => {
    const { c, h } = enr([{ model: OPUS, text: "{", stop: "max_tokens" }, okEnrich("s1-d1"), { model: OPUS, text: "{", stop: "max_tokens" }]);
    const r = await read(await h(enrichReq(enrichBody({ batch_dish_ids: ["s1-d1", "s2-d1"] }))));
    expect(c.callCount).toBe(3);
    expect(metaOf(r).status).toBe("failed");
    expect(r.lines.some((l) => l.type === "dish")).toBe(false);
  });
  it("a single-dish truncation is not split", async () => {
    const { c, h } = enr([{ model: OPUS, text: "{", stop: "max_tokens" }]);
    await h(enrichReq());
    expect(c.callCount).toBe(1);
  });
});

describe("F-8: log shape", () => {
  let cap: ReturnType<typeof captureLogs>;
  afterEach(() => cap?.restore());
  it("logs only allowed keys; never image bytes, menu text, profile or the API key", async () => {
    cap = captureLogs();
    const KEY = "sk-ant-SENTINEL-KEY-123456";
    const prev = process.env["ANTHROPIC_API_KEY"];
    process.env["ANTHROPIC_API_KEY"] = KEY;
    const IMG = "IMGSENTINEL-aGVsbG8gd29ybGQ-xyz";
    const jpeg = makeJpeg({ scan: IMG });
    const entry = imgEntry(jpeg);
    const body = { images: [entry], user_language: "en" };
    const menuBody = enrichBody();
    menuBody.menu.sections[0]!.dishes[0]!.name_original = "MENUSENTINEL-Paella";
    const responses: string[] = [];
    const authErr = Anthropic.APIError.generate(401, { error: { message: `invalid x-api-key ${KEY}` } }, `401 ${KEY}`, new Headers({ "x-api-key": KEY }));
    const scripts: Script[] = [okMenu(), { model: OPUS, text: "x", stop: "refusal" }, { model: "claude-haiku-5-5" }, { model: OPUS, text: "bad" }, { model: OPUS, text: "{", stop: "max_tokens" }, { hang: true }, { throws: authErr }];
    for (const s of scripts) {
      const a = ext([s], { deadlineMs: 50, idleMs: 50, logger: createLogger() });
      responses.push((await a.h(extractReq(body))).status.toString(), await (await createExtractHandler(deps(new MockClient([s]), { deadlineMs: 50, logger: createLogger() }))(extractReq(body))).text());
      const b = enr([s], { deadlineMs: 50, logger: createLogger() });
      responses.push(await (await b.h(enrichReq(menuBody))).text());
    }
    // rejected input paths: profile sentinel, bad image
    responses.push(await (await enr([okEnrich()], { logger: createLogger() }).h(enrichReq({ ...menuBody, profile: { allergens: ["PROFILESENTINEL"] } }))).text());
    responses.push(await (await ext([okMenu()], { logger: createLogger() }).h(extractReq({ images: [{ media_type: "image/jpeg", data: entry.data + "!" }], user_language: "en" }))).text());
    // missing key
    delete process.env["ANTHROPIC_API_KEY"];
    responses.push(await (await createExtractHandler({ limiter: deps(new MockClient([])).limiter, logger: createLogger() })(extractReq(body))).text());
    if (prev !== undefined) process.env["ANTHROPIC_API_KEY"] = prev;

    expect(cap.out.length).toBeGreaterThan(5);
    const hex = Buffer.from(IMG).toString("hex");
    for (const line of cap.out) {
      const o = JSON.parse(line) as Record<string, unknown>;
      for (const k of Object.keys(o)) expect(ALLOWED_LOG_KEYS as readonly string[]).toContain(k);
    }
    const everything = cap.out.join("\n") + "\n" + responses.join("\n");
    for (const needle of [IMG, entry.data.slice(0, 32), hex, "MENUSENTINEL", "PROFILESENTINEL", KEY, "sk-ant"]) expect(everything).not.toContain(needle);
    expect(responses.join("\n")).not.toContain("ANTHROPIC_API_KEY");
    const attempts = cap.out.map((l) => JSON.parse(l)).filter((o) => o.event === "stage_attempt");
    expect(attempts[0]).toMatchObject({ stage: "A", model: OPUS, fail_reason: null, stop_reason: "end_turn", prompt_id: "extract.v1" });
    expect(attempts[0].usage.input_tokens).toBe(1200);
    expect(typeof attempts[0].latency_ms).toBe("number");
    expect(typeof attempts[0].request_id).toBe("string");
  });
});
