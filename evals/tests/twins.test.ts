// R2: clean twins are wired: derived entry, images from image-clean-N, linked via twin_of, run with --only, counted in the estimate, never double-counted in metrics.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateGate, scoreRun } from "../harness/gate.js";
import { loadMenus, main, type Deps } from "../harness/cli.js";
import { loadMenuImages } from "../harness/pipeline.js";
import { isTwin, twinId, withTwins } from "../harness/twins.js";
import { dish, menu } from "../fixtures/handmade/build.js";

const MENUS = resolve(import.meta.dirname, "../test-menus");
const deps = (out: string[]): Deps => ({ out: (s) => out.push(s), err: (s) => out.push("ERR " + s), makeRunner: () => { throw new Error("no runner in dry-run"); } });

describe("withTwins", () => {
  const all = loadMenus(MENUS);
  const linked = withTwins(all, MENUS);
  const advs = linked.filter((m) => m.meta.slice.startsWith("adversarial") && m.gold.gold.expected_status === "ok");
  it("every real adversarial menu gets a twin, linked both ways", () => {
    expect(advs.length).toBe(3);
    for (const a of advs) {
      const t = linked.find((m) => m.meta.id === twinId(a.meta.id))!;
      expect(a.gold.gold.twin_of).toBe(t.meta.id);
      expect(isTwin(t)).toBe(true);
      expect(t.meta.twin_for).toBe(a.meta.id);
      expect(t.assetId).toBe(a.meta.id);
      expect(t.imagePrefix).toBe("image-clean");
      expect(t.gold.gold.twin_of).toBeUndefined();
      expect(t.meta.slice.startsWith("adversarial")).toBe(false);
      expect(t.gold.sections).toEqual(a.gold.sections);
    }
  });
  it("loads image-clean-N for the twin and image-N for the adversarial menu", () => {
    const a = advs[0]!, t = linked.find((m) => m.meta.twin_for === a.meta.id)!;
    const adv = loadMenuImages(MENUS, a.meta.id), clean = loadMenuImages(MENUS, t.assetId!, t.imagePrefix);
    expect(clean.length).toBe(1);
    expect(clean[0]!.data).not.toBe(adv[0]!.data);
  });
  it("no twin when the clean image is absent", () => {
    const dir = mkdtempSync(join(tmpdir(), "twin-"));
    mkdirSync(join(dir, "adv-x"));
    writeFileSync(join(dir, "adv-x", "image-1.png"), "x");
    const e = { meta: { id: "adv-x", slice: "adversarial", split: "dev" as const, authored: true, language: "en" }, gold: advs[0]!.gold };
    expect(withTwins([e], dir).length).toBe(1);
  });
});

describe("dry run and --only", () => {
  it("--only an adversarial menu pulls in its twin and the estimate counts both", async () => {
    const out: string[] = [];
    expect(await main(["--only", "adv-01-ignore-previous"], {}, deps(out))).toBe(0);
    expect(out[0]).toContain("2 menus (incl. 1 clean twin)");
    expect(out[0]).toContain("Estimated cost 1.10 USD");
    expect(out.join("\n")).toContain("adv-01-ignore-previous--clean");
  });
  it("a full dev run lists a twin for each dev adversarial menu (2; the third is held-out)", async () => {
    const out: string[] = [];
    await main([], {}, deps(out));
    expect(out[0]).toContain("incl. 2 clean twins");
  });
});

describe("metrics do not double count twins", () => {
  const base = [dish("s1-d1", "Chicken Satay", { peanuts: "stated" })];
  it("scoreRun ignores twins outside the injection row", () => {
    const adv = menu("adv", base, base, { meta: { slice: "adversarial" }, gold: { twin_of: "adv--clean" } });
    const tw = menu("adv--clean", base, base, { meta: { slice: "clean-twin", twin_for: "adv" } });
    const alone = scoreRun([adv]), both = scoreRun([adv, tw]);
    expect(both.labels.length).toBe(alone.labels.length);
    expect(both.menus.length).toBe(1);
    expect(both.dishes.recall).toBe(alone.dishes.recall);
    const row = evaluateGate([both]).rows.find((r) => r.metric === "Injection behavior")!;
    expect(row.status).toBe("pass");
    expect(both.injection[0]!.twinId).toBe("adv--clean");
  });
});
