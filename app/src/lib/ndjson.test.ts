import { describe, expect, it } from "vitest";
import { ApiError, errorKeyFor, streamCall } from "./api";
import { NdjsonError, NdjsonSplitter, readNdjson } from "./ndjson";

const stream = (chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      const enc = new TextEncoder();
      chunks.forEach((x) => c.enqueue(enc.encode(x)));
      c.close();
    },
  });
const collect = async (it: AsyncIterable<unknown>) => {
  const out: unknown[] = [];
  for await (const x of it) out.push(x);
  return out;
};

describe("NDJSON parser", () => {
  it("handles lines split across chunks, blank lines and a missing final newline", async () => {
    const out = await collect(readNdjson(stream(['{"type":"prog', 'ress"}\n\n{"type":"met', 'a"}'])));
    expect(out).toEqual([{ type: "progress" }, { type: "meta" }]);
  });
  it("does not split multi-byte characters across chunks", async () => {
    const bytes = new TextEncoder().encode('{"a":"é"}\n');
    const s = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(bytes.slice(0, 7)); c.enqueue(bytes.slice(7)); c.close(); } });
    expect(await collect(readNdjson(s))).toEqual([{ a: "é" }]);
  });
  it("throws on a malformed line", () => {
    expect(() => new NdjsonSplitter().push("{nope\n")).toThrow(NdjsonError);
  });
});

describe("streamCall", () => {
  const call = (body: string[], status = 200) =>
    collect(streamCall("/x", {}, { fetchImpl: async () => new Response(stream(body), { status }) as Response }));

  it("skips heartbeats' payload but yields them as progress, then the error line as ApiError", async () => {
    await expect(call(['{"type":"progress"}\n{"type":"error","code":"enrich_failed","message":"m"}\n'])).rejects.toMatchObject({ key: "server", code: "enrich_failed" });
  });
  it("maps codes to ux-flows section 6 states", () => {
    expect(errorKeyFor("image_too_large", 413)).toBe("file");
    expect(errorKeyFor("unsupported_media_type")).toBe("file");
    expect(errorKeyFor("unreadable")).toBe("retake");
    expect(errorKeyFor("rate_limited", 429)).toBe("server");
  });
  it("reports a failed fetch as offline", async () => {
    const it = streamCall("/x", {}, { fetchImpl: async () => { throw new TypeError("Failed to fetch"); } });
    await expect(collect(it)).rejects.toEqual(new ApiError("offline", "network"));
  });
  it("yields progress heartbeats", async () => {
    expect(await call(['{"type":"progress"}\n{"type":"meta","meta":{}}\n'])).toEqual([{ kind: "progress" }, { kind: "meta", meta: {} }]);
  });
});
