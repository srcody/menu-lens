// Budget check compares whole cents: 3 content menus estimate 0.55 * 3 = 1.6500000000000001 in floating point,
// which must not be refused against an owner-approved --budget 1.65. No API call: the run stops at the missing key.
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { main, type Deps } from "../harness/cli.js";

const MENUS = resolve(import.meta.dirname, "../test-menus");
const deps = (out: string[]): Deps => ({ out: (s) => out.push(s), err: (s) => out.push("ERR " + s), makeRunner: () => { throw new Error("no runner"); } });
const ARGS = ["--live", "--only", "adv-02-nutfree-notice,ad-01-groundnut-sesame", "--menus-dir", MENUS];

describe("--budget cents comparison", () => {
  it("1.65 budget accepts a 1.65 estimate (fails later only on the missing key)", async () => {
    const out: string[] = [];
    expect(await main([...ARGS, "--budget", "1.65"], {}, deps(out))).toBe(2);
    expect(out.join("\n")).toContain("ANTHROPIC_API_KEY is not set");
    expect(out.join("\n")).not.toContain("exceeds budget");
  });
  it("1.64 budget is still refused", async () => {
    const out: string[] = [];
    expect(await main([...ARGS, "--budget", "1.64"], {}, deps(out))).toBe(2);
    expect(out.join("\n")).toContain("exceeds budget");
  });
});
