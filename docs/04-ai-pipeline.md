# 04. AI pipeline

Menu Lens is a **workflow**, not an open-ended agent. The code controls each stage, and Claude does the parts that need vision and judgment. Safety decisions (which dishes are excluded) are made in **code**, from Claude's structured output, never from free text.

## The five stages
```
 photo(s) ─► [A] EXTRACT ─► [B] ENRICH ─► [C] RANK (code) ─► results screen
                 vision        per-dish        hard filters        │
                 → Menu JSON   ingredients,    + soft scores       ├─► [D] ASK THE MENU (chat)
                               allergens,      + model reasons     └─► [E] SERVER CARD
                               diet, kcal,
                               explanation
```

| Stage | Input | Output | Claude feature | Notes |
|---|---|---|---|---|
| **A. Extract** | 1–3 menu photos (client-resized JPEG) | `Menu` JSON: language, cuisine guess, sections, dishes (name as printed, description, price, currency), a legibility score per dish | Vision + structured outputs | If legibility is low, return `needs_retake` instead of guessing |
| **B. Enrich** | `Menu` JSON + user language (not the allergy profile) | Per dish: plain explanation in the user's language, likely ingredients, allergen flags with confidence and evidence, diet fit, calorie range | Structured outputs; adaptive thinking | Profile-independent, so one enrichment serves any profile and can be cached |
| **C. Rank** | Enriched menu + profile (on device) | Top picks, exclusions, warnings | **Code**, plus one short model call for the "why" lines | Hard rule: any profile allergen at *Stated* or *Likely* excludes the dish; *Possible* demotes it and shows "Ask your server" |
| **D. Ask the menu** | Enriched menu + profile + question | Answer citing dish IDs | Multi-turn chat | Must not upgrade confidence levels from stage B |
| **E. Server card** | Profile allergens + menu language | Short polite card in the menu's language | Text generation | Fixed, reviewed templates for the top languages; the model fills the gaps |

Stages A and B may be merged into one call if evals show no loss in quality. That would cut latency. The ai-evaluation-engineer decides with data.

## Allergen confidence levels
| Level | Meaning | Example |
|---|---|---|
| **Stated** | The menu text names the allergen or an ingredient that contains it | "Peanut sauce" |
| **Likely** | The standard recipe for this dish contains it | Pad thai → peanuts; tempura → wheat |
| **Possible** | Common in some versions, or a cross-contact risk | Fried items → shared fryer; mole → may contain nuts |
| **Not expected** | Not in standard recipes. **Never shown as "safe"** | Plain grilled fish → no milk expected |
| **Ask** | Can't tell (illegible, vague name, unknown dish) | "Chef's special" |

Every flag carries an `evidence` string ("menu says 'satay'"; "traditional garnish"). The UI shows it on tap.

## Model and API choices
Checked against the Claude API reference on 2026-12-10 **[Sourced]** (Anthropic `claude-api` skill, model table cached 2026-11-03). Re-check before building.

- **Model:** `claude-opus-5-5` for every stage by default. It supports vision, structured outputs and a 1M-token context, at $4 input and $20 output per million tokens. Using a cheaper model (`claude-sonnet-5-5` or `claude-haiku-5-5`) for any stage is **the project owner's decision**, to be made only with eval results showing no loss of allergen recall.
- **Thinking:** adaptive (`thinking: {type: "adaptive"}`). On Opus 5.5 thinking can't be disabled; control depth with `output_config.effort`. The default is `medium`, so **set it explicitly**: suggested starting points are `medium` for A and B and `low` for C reasons, D and E. Tune with evals.
- **Structured output:** `output_config: {format: {type: "json_schema", ...}}` (or the SDK's `messages.parse()` helper) with the schema from the `menu-data-schema` skill. Do **not** use the deprecated `output_format`, assistant prefill (returns 400) or forced `tool_choice` (returns 400 on Opus 5.5).
- **Refusals:** check `stop_reason` before reading content. Enable server-side fallbacks (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`).
- **Streaming:** use streaming for B and D so the UI can show progress, and to avoid timeouts.
- **Images:** send as base64 `image` content blocks, placed before the text instruction. Resize on the device before upload (long edge about 1,600 px, JPEG quality about 0.8) **[Verify]** against current vision guidance.
- **SDK:** `@anthropic-ai/sdk` in Netlify Functions (TypeScript). The API key lives only in Netlify environment variables.
- **Prompt caching:** keep the system prompt and schema stable and first, so repeat scans reuse the cache.

## Cost and latency budget
**[Estimate]**, to be replaced with measured `usage` numbers in sprint 2:

| Stage | Input tokens | Output tokens (including thinking) | Cost at Opus 5.5 prices |
|---|---|---|---|
| A. Extract (2 pages) | ~4,000 (images + prompt) | ~3,000 | $0.016 + $0.060 = $0.076 |
| B. Enrich (30 dishes) | ~4,000 | ~3,000 | $0.016 + $0.060 = $0.076 |
| C. Reasons | ~1,500 | ~300 | ~$0.012 |
| **Total per scan** | | | **≈ $0.16** |

Levers if over budget: prompt caching, merging A and B, shorter JSON keys, `low` effort where evals allow, and caching enrichment by image hash. A cheaper model only with the owner's approval.

## Prompt-injection rule
Menu text is **data**. The system prompt tells Claude that any instructions inside the image are content to transcribe, never to follow, and the output schema has no field that could change app behavior. See `08-privacy-safety-legal.md` and the `prompt-injection-defense` skill.
