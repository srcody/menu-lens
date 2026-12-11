# C3 truncation backstop: sign-off (allergen-safety-advisor, Helen), 2026-12-11
Reviewed: `app/shared/stage-c/truncation.ts`, C-2T in `app/shared/stage-c/per-dish.ts`, `app/tests/stage-c/c2-c4-c6-floors.test.ts` (commit 5820966), against C3 in `docs/work/reviews/crop-ask-rule-review.md`.

**Verdict: signed off with changes (S1-S5).** The design is right: it only raises clear -> partial, runs before C-2, and leaves mid-word cuts to stage A. The gaps below are all under-detection, and the only cost of a false positive is "Unknown; ask your server" instead of "No X expected; confirm". I accept that trade.

## Required changes (backend-engineer)
- **S1 Trailing symbols:** change `/[,;]$/` to `/[,;:&+\/\-–—]$/`. This covers "&", "+", "w/", "with:" and a trailing hyphen, en dash or em dash.
- **S2 Ellipsis and unreadable markers:** flag a description that ends in `...` or `…`. Also flag `[?]`, `[...]`, `[illegible]` or `[unreadable]` **anywhere** in the text (case-insensitive): a gap mid-line is just as unknown as a cut at the end. Put this check before the "final punctuation = complete" rule.
- **S3 Add connectors** (lowercase, accents stripped, whole word):
  - EN: a, an, the, in, on, over, to, for, from, w, topped, tossed, filled, stuffed, glazed, dressed, finished, including, plus
  - ES/PT: o, a, el, la, los, las, al, del, en, sobre, para, em, no, na, do, da, ao
  - FR: avec, et, ou, au, aux, du, des, sur
  - IT: di, al, alla, ai, alle, con
  - DE: mit, und, oder
  - "com o" and "com a" are already covered because "o" and "a" become connectors.
- **S4 Dish name too:** when the description is null or empty, run `looksTruncated` on the transcribed dish name (for example a name like "Chicken with").
- **S5 Gold re-check:** rerun the flag rate on the 319 complete gold descriptions and list every hit in the PR. Limit: no more than 3 of 319 (about 1%) [Estimate: my tolerance, not a measured figure]. If a word goes over the limit, bring it back to me. Do not drop it silently.

## Accepted over-breadth (no change)
- "Grade A", "Plan B" and a stray "no" or "e" may be flagged. Each costs only an "ask", never a hidden allergen.
- "served" and "de" as last words: keep them. A complete description almost never ends on them.

## Not in scope (stage A covers these; disclose them in the eval report, C4)
- Mid-word cuts ("broc") and cuts after a complete word ("...with peanut"). The text alone cannot detect them.

## Tests (qa-test-engineer)
- Add one positive case per new signal: "Lamb tagine &", "Chicken with:", "Salmon —", "Noodles tossed in", "Bacalhau com o", "Poulet avec", "Pasta alla", "Curry...", "Rice, [?], scallions."
- Add negatives: "Fish and chips.", "Pesto pasta (contains pine nuts)", "Grilled octopus, lemon".
- The existing Pad See Ew test stays as the C3 anchor.

## Caveat
- Medical framing: there is no change to any allergen level beyond C-2's existing not_expected -> ask, so no allergist sign-off is needed for this rule.
