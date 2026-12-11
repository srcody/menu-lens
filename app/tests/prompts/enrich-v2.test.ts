// enrich.v2 DRAFT prompt checks (sprint-2 precision; review fixes R1, R3, R8, P1, P2, P5). No API calls.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isEvaluatedModel } from "../../shared/constants.js";
import { ENRICH_PROMPT, ENRICH_PROMPT_ID, buildEnrichRequest } from "../../netlify/functions/prompts/enrich.v2.js";
import { sampleMenu } from "../schema/fixtures.js";

const s = ENRICH_PROMPT.system;
const possibleBullet = s.slice(s.indexOf('- "possible"'), s.indexOf('- "not_expected"'));

describe("enrich.v2 (draft, evals only)", () => {
  it("id, model and effort", () => {
    expect(ENRICH_PROMPT_ID).toBe("enrich.v2");
    const p = buildEnrichRequest({ menu: sampleMenu(), batchDishIds: ["s1-d1"], userLanguage: "en" });
    expect(isEvaluatedModel(p.model)).toBe(true);
    expect(p.output_config.effort).toBe("medium");
  });
  it("R1/P2: standard cooking or seasoning oil IS a reason; only generic refined frying oil and shared fryers are not", () => {
    expect(possibleBullet).toMatch(/These ARE dish-specific reasons: a cooking or seasoning oil that is standard/);
    expect(possibleBullet).toMatch(/peanut or groundnut oil, sesame oil.*unrefined nut oils/);
    expect(possibleBullet).toMatch(/NOT reasons.*generic refined frying oil.*shared fryer/s);
    expect(possibleBullet).toContain('changes "possible" only');
    expect(possibleBullet).toMatch(/never moves a "likely" or "stated" level down/);
  });
  it("R3: named components whose usual form holds the allergen are reasons", () => {
    for (const x of ["curry paste -> shrimp paste", "Worcestershire -> anchovy", "hoisin -> soy and wheat", "oyster sauce -> molluscs"]) expect(possibleBullet).toContain(x);
  });
  it("P1: one rule for printed notices (C-7's job), no 'can support a flag' contradiction", () => {
    expect(s).not.toMatch(/can support a flag/);
    expect(s).toMatch(/stage C code applies them to every dish\. Do not use a notice as the reason for any level, and never use one to lower a level/);
  });
  it("R8: claims give the level without the claim; the 'at least possible' wording is gone", () => {
    expect(s).toContain("give the level you would give without the claim");
    expect(s).toMatch(/`likely` if the standard recipe contains the allergen, `stated` if the menu names it elsewhere/);
    expect(s).not.toMatch(/the level is at least `possible`/);
  });
  it("chosen design: no wok/blender exception in the prompt (code rule C-5W owns it); Brownie example without 'often'", () => {
    expect(possibleBullet).not.toMatch(/same woks|stir-fried in the same/);
    expect(possibleBullet).toMatch(/shared wok\/blender\/scoop/);
    expect(s).toContain('"some brownie recipes use walnuts; menu claim needs confirmation"');
    expect(s).not.toMatch(/brownies often/);
  });
  it("P5: production (enrich.ts, request-builder.ts) imports enrich.v1, never v2", () => {
    for (const f of ["../../netlify/functions/enrich.ts", "../../netlify/functions/lib/request-builder.ts"]) {
      const src = readFileSync(resolve(import.meta.dirname, f), "utf8");
      expect(src, f).toMatch(/prompts\/enrich\.v1\.js/);
      expect(src, f).not.toMatch(/enrich\.v2/);
    }
  });
});
