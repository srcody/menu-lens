---
name: project-docs-retrieval
description: "Load and cite the Menu Lens research base in docs/ (vision, users, competitors, AI pipeline, allergens, evals, architecture, privacy, delivery plan) and propose updates when facts change. Use at the start of every task."
metadata:
  used_by: [lens-orchestrator, product-manager, ai-safety-red-team, team-architect, ai-pipeline-architect, ai-evaluation-engineer, translation-localization-specialist, cuisine-culinary-expert, allergen-safety-advisor, nutrition-dietitian, ux-designer, frontend-engineer, backend-engineer, qa-test-engineer, privacy-legal-advisor, demo-presentation-coach]
---

# Project docs retrieval

## Procedure
1. Read `docs/README.md` for the map of files and owners.
2. Read the files your agent prompt lists under "Starting context", then any others the question touches.
3. Read your knowledge folder and `knowledge/shared/` (your agent prompt says how).
4. Check `docs/work/` for earlier decisions on the same topic (`decisions/`, `spec/`, `evals/`). Don't contradict a final decision without saying so.
5. Cite what you use as `docs/<file>.md` or `docs/work/<path>`.

## Shared baseline (from the docs)
- Product: Menu Lens, an AI PWA that reads menu photos and flags allergens, diets, calories and picks (`docs/01`).
- Pipeline: A extract → B enrich → C rank (code) → D ask → E server card (`docs/04`).
- Model: `claude-opus-5-5` for every stage unless the project owner approves another (`docs/04`).
- Gating metric: allergen recall ≥ 98% and zero critical errors (`docs/06`).
- Safety: never say "safe"; safety exclusions run in code (`docs/08`).
State any deviation from this baseline.

## Proposing doc updates
Don't edit `docs/01-09` yourself. Under "Proposed doc updates" give: file, section, current text, proposed text, and evidence.
