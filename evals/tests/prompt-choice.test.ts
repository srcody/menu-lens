// Stage B prompt choice for evals (red-team P5): default enrich.v2, --prompt enrich.v1 selects the shipped prompt. No API calls.
import { afterEach, describe, expect, it } from "vitest";
import { parseArgs } from "../harness/cli.js";
import { DEFAULT_ENRICH_PROMPT_ID, enrichParams, getEnrichPromptId, setEnrichPrompt } from "../harness/pipeline.js";
import { ENRICH_SYSTEM as V1 } from "../../app/netlify/functions/prompts/enrich.v1.js";
import type { Menu } from "../../app/shared/schema.js";

afterEach(() => setEnrichPrompt(DEFAULT_ENRICH_PROMPT_ID));
const menu: Menu = {
  schema_version: "1.1", status: "ok", status_reason: null, menu_language: "en", cuisine_guess: [], currency: "USD", menu_allergen_notices: [],
  sections: [{ id: "s1", name_original: "Mains", dishes: [{ id: "s1-d1", name_original: "Pad Thai", description_original: null, price: 9, price_text: "$9", legibility: "clear" }] }],
};
const sys = (): string => JSON.stringify(enrichParams(menu, ["s1-d1"], "claude-opus-5-5").system);

describe("harness stage B prompt choice", () => {
  it("defaults to enrich.v2 and builds the v2 system prompt", () => {
    expect(parseArgs([]).prompt).toBe("enrich.v2");
    expect(getEnrichPromptId()).toBe("enrich.v2");
    expect(sys()).toBe(JSON.stringify(enrichParams(menu, ["s1-d1"], "claude-opus-5-5").system));
    expect(sys()).toContain("These ARE dish-specific reasons");
    expect(V1).not.toContain("These ARE dish-specific reasons");
  });
  it("--prompt enrich.v1 selects v1; unknown ids are refused", () => {
    const a = parseArgs(["--prompt", "enrich.v1"]);
    expect(a.prompt).toBe("enrich.v1");
    setEnrichPrompt(a.prompt);
    expect(getEnrichPromptId()).toBe("enrich.v1");
    expect(sys()).not.toContain("These ARE dish-specific reasons");
    expect(sys()).toContain("some common versions contain it, or cross-contact is typical");
    expect(parseArgs(["--prompt", "enrich.v9"]).errors.length).toBe(1);
  });
});
