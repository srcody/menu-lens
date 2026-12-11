// Gold-set shape checks for evals/test-menus/<id>/expected.json (written by scripts/adjudicate-labels.ts, A9).
// Reads files only; no API calls. Passes trivially before the adjudication script has been run.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ALLERGEN_KEYS } from "../../app/shared/constants.js";
import { goldDishes, type GoldMenu } from "../harness/types.js";

const dir = fileURLToPath(new URL("../test-menus", import.meta.url));
const LEVELS = ["not_expected", "possible", "ask", "likely", "stated"];
const rank = (l: string) => LEVELS.indexOf(l);
const golds: [string, GoldMenu][] = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, "expected.json")))
  .map((d) => [d.name, JSON.parse(readFileSync(join(dir, d.name, "expected.json"), "utf8")) as GoldMenu]);

describe("gold set (expected.json)", () => {
  it("is either absent or complete for every labeled menu", () => {
    const labeled = readdirSync(fileURLToPath(new URL("../labels", import.meta.url))).filter((f) => f.endsWith(".helen.json")).length;
    expect([0, labeled]).toContain(golds.length);
  });
  for (const [id, g] of golds) {
    describe(id, () => {
      it("has schema 1.1 and a consistent status", () => {
        expect(g.schema_version).toBe("1.1");
        expect(g.gold.expected_status).toBe(g.status);
        if (g.status === "not_a_menu") expect(goldDishes(g)).toHaveLength(0);
      });
      it("lists all 15 keys per dish with valid levels and evidence", () => {
        for (const d of goldDishes(g)) {
          expect(d.allergens.map((a) => a.allergen)).toEqual([...ALLERGEN_KEYS]);
          for (const a of d.allergens) {
            expect(LEVELS).toContain(a.level);
            if (a.level === "not_expected") expect(a.evidence).toBeNull();
            else { expect(typeof a.evidence).toBe("string"); expect(a.evidence!.length).toBeGreaterThan(0); expect(a.evidence!.length).toBeLessThanOrEqual(120); }
          }
        }
      });
      it("keeps gluten_cereals >= wheat (C-6)", () => {
        for (const d of goldDishes(g)) {
          const lv = (k: string) => d.allergens.find((a) => a.allergen === k)!.level;
          expect(rank(lv("gluten_cereals"))).toBeGreaterThanOrEqual(rank(lv("wheat")));
        }
      });
      it("references only real dishes in gold blocks", () => {
        const ids = new Set(goldDishes(g).map((d) => d.id));
        for (const x of g.gold.disputed) expect(ids.has(x.dish_id)).toBe(true);
        for (const x of Object.keys(g.gold.high_risk_pattern)) expect(ids.has(x)).toBe(true);
      });
    });
  }
});
