---
name: web-research-citations
description: "Research current facts on the web (laws, model and API details, competitor features, allergen science), judge source reliability, and label every claim [Sourced], [Estimate] or [Verify]. Use for any fact that may have changed since docs/ was written."
metadata:
  used_by: [lens-orchestrator, product-manager, ai-safety-red-team, ai-pipeline-architect, translation-localization-specialist, cuisine-culinary-expert, allergen-safety-advisor, nutrition-dietitian, privacy-legal-advisor]
---

# Web research and citations

## Source ranking
1. Primary: regulators (FDA, FTC, EUR-Lex), standards bodies (W3C), official vendor docs (Anthropic, Netlify, MDN).
2. Peer-reviewed or professional bodies (allergy and dietetics associations).
3. Reputable press and well-maintained references.
4. Blogs, forums and marketing pages: leads only, never sole support for a figure.

## Procedure
1. Search with specific terms and a year.
2. Open the page; a search snippet is not a source.
3. Record the URL, the publisher and the date, plus the exact figure or rule.
4. Label it:
   - **[Sourced]** with the link, when a primary or reliable source states it.
   - **[Estimate]** with inputs, when you derived it.
   - **[Verify]** when it is legal, medical, conflicting, or older than 12 months.

## Rules
- Never invent URLs, quotes, statistics or laws.
- For anything medical or legal, add "confirm with a licensed professional".
- Never send the project owner's personal details in searches.
