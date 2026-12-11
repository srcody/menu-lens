// C4 (docs/work/reviews/c7f-and-exemptions-redteam.md): the C-7F evidence template is exempt from CE-3 / CE-6b only where stage C could have written it:
// the flag level is `possible` AND the key is one the template's claim expands to (app C7F_KEYS). Same text at any other level or on another key stays flagged.
import { C7F_CLAIM_LABELS, c7fEvidence, type C7FClaim } from "../../app/shared/stage-c/strings.js";
import { C7F_KEYS } from "../../app/shared/stage-c/whole-menu.js";

const CLAIM_BY_TEMPLATE: ReadonlyMap<string, C7FClaim> = new Map(C7F_CLAIM_LABELS.map((c) => [c7fEvidence(c), c]));

/** Exact closed template only (no prefix or substring match), on a `possible` flag, on a key in that claim's expansion. */
export function isC7FExemptEvidence(text: string, level: string | undefined, key: string | undefined): boolean {
  if (level !== "possible" || key === undefined) return false;
  const claim = CLAIM_BY_TEMPLATE.get(text);
  return claim !== undefined && (C7F_KEYS[claim] as readonly string[]).includes(key);
}
