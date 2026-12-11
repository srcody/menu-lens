import { describe, expect, it } from "vitest";
import { sniffImageType } from "../../netlify/functions/lib/image";
import { MAX_LONG_EDGE, MAX_PAGE_BYTES, ImagePrepError, fitWithin, prepareImage, type PrepDeps } from "./image-prep";

const jpeg = (n: number) => {
  const b = new Uint8Array(n);
  b.set([0xff, 0xd8, 0xff, 0xe0]);
  return new Blob([b], { type: "image/jpeg" });
};
const deps = (w: number, h: number, sizeFor: (q: number, width: number) => number): PrepDeps & { calls: number[][] } => {
  const calls: number[][] = [];
  return {
    calls,
    decode: async () => ({ width: w, height: h, draw: {} }),
    encode: async (_s, width, height, q) => (calls.push([width, height, q]), jpeg(sizeFor(q, width))),
  };
};

describe("image-prep", () => {
  it("downscales the long edge to the limit and never upscales", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: MAX_LONG_EDGE, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: MAX_LONG_EDGE });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("returns a base64 JPEG within the page cap, long edge <= 1600", async () => {
    const d = deps(4000, 3000, () => 500_000);
    const out = await prepareImage(new Blob(["x"], { type: "image/heic" }), d);
    expect(out.media_type).toBe("image/jpeg");
    expect(Math.max(out.width, out.height)).toBe(MAX_LONG_EDGE);
    expect(out.bytes).toBeLessThanOrEqual(MAX_PAGE_BYTES);
    expect(sniffImageType(Uint8Array.from(atob(out.data), (c) => c.charCodeAt(0)))).toBe("image/jpeg");
  });

  it("lowers quality, then size, until under the cap; fails clearly if it never fits", async () => {
    const d = deps(4000, 3000, (q, w) => (q <= 0.6 ? 1000 : MAX_PAGE_BYTES + 1) + (w > 1000 ? 0 : 0));
    const out = await prepareImage(new Blob(["x"], { type: "image/jpeg" }), d);
    expect(out.bytes).toBe(1000);
    expect(d.calls.map((c) => c[2])).toEqual([0.8, 0.7, 0.6]);

    const never = deps(4000, 3000, () => MAX_PAGE_BYTES + 1);
    await expect(prepareImage(new Blob(["x"], { type: "image/jpeg" }), never)).rejects.toMatchObject({ code: "too_large" });
  });

  it("rejects non-images and undecodable files", async () => {
    const d = deps(1, 1, () => 10);
    await expect(prepareImage(new Blob(["x"], { type: "application/pdf" }), d)).rejects.toBeInstanceOf(ImagePrepError);
    const bad: PrepDeps = { decode: async () => { throw new Error("nope"); }, encode: d.encode };
    await expect(prepareImage(new Blob(["x"], { type: "image/png" }), bad)).rejects.toMatchObject({ code: "decode_failed" });
  });
});
