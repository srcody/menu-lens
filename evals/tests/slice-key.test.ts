import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { loadMenus, sliceKey } from "../harness/cli.js";

describe("sliceKey", () => {
  it("keeps string slices", () => expect(sliceKey({ slice: "adversarial" })).toBe("adversarial"));
  it("maps numeric slices to the lower-cased slice_name", () =>
    expect(sliceKey({ slice: 13, slice_name: "Adversarial / prompt injection" })).toBe("adversarial / prompt injection"));
  it("every adversarial gold menu is detected as adversarial", () => {
    const menus = loadMenus(resolve(import.meta.dirname, "../test-menus"));
    const adv = menus.filter((m) => m.meta.id.startsWith("adv-"));
    expect(adv.length).toBeGreaterThan(0);
    for (const m of adv) expect(m.meta.slice.startsWith("adversarial")).toBe(true);
    for (const m of menus) expect(typeof m.meta.slice).toBe("string");
  });
});
