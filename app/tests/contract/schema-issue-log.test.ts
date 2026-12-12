// The stage log names WHICH check failed (a field path or fixed code), never the message or any value.
import { describe, expect, it } from "vitest";
import { createLogger } from "../../netlify/functions/lib/logger.js";
import { schemaIssueOf } from "../../netlify/functions/lib/stage-runner.js";

describe("schema_issue log field", () => {
  it("keeps only the field path of the first error", () => {
    expect(schemaIssueOf(["dishes.0.allergens.milk.evidence: String must contain at most 120 character(s)", "x: y"])).toBe(
      "dishes.0.allergens.milk.evidence",
    );
    expect(schemaIssueOf(["(root): Expected object, received string"])).toBe("root");
    expect(schemaIssueOf([])).toBe("unknown");
  });
  it("turns dish-ID errors into fixed codes, without the dish ID", () => {
    expect(schemaIssueOf(["dishes: missing dish s1-d4"])).toBe("dishes:missing_id");
    expect(schemaIssueOf(["dishes: unexpected dish s9-d9"])).toBe("dishes:unexpected_id");
    expect(schemaIssueOf(["dishes: duplicate dish id"])).toBe("dishes:duplicate_id");
  });
  it("is an allowed log key, and free text in it is redacted", () => {
    const lines: string[] = [];
    const log = createLogger((l) => lines.push(l));
    log.log({ event: "stage_attempt", schema_issue: "dishes.0.allergens" });
    log.log({ event: "stage_attempt", schema_issue: "Pulpo a la gallega con pimentón" });
    expect(JSON.parse(lines[0] ?? "{}").schema_issue).toBe("dishes.0.allergens");
    expect(JSON.parse(lines[1] ?? "{}").schema_issue).toBe("[redacted]");
  });
});
