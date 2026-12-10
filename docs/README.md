# Menu Lens research base

This folder is the shared research base for the Menu Lens agent team. Every agent starts here.

**Compiled:** 2026-12-10. Anything time-sensitive (model names, prices, laws, competitor features) must be re-checked against current sources before it drives a decision.

| File | What it covers | Primary owners |
|---|---|---|
| [01-product-vision.md](01-product-vision.md) | Problem, value proposition, MVP features, non-goals, success metrics | product-manager |
| [02-users-and-scenarios.md](02-users-and-scenarios.md) | Personas, jobs to be done, key scenarios, accessibility needs | product-manager, ux-designer |
| [03-competitive-landscape.md](03-competitive-landscape.md) | Existing tools (camera translators, allergy apps, translation cards) and the gap | product-manager |
| [04-ai-pipeline.md](04-ai-pipeline.md) | The five-stage AI pipeline, model choice, structured outputs, cost and latency budget | ai-pipeline-architect |
| [05-allergens-and-diets.md](05-allergens-and-diets.md) | US 9 and EU 14 allergens, hidden sources, diet rules, confidence levels | allergen-safety-advisor, nutrition-dietitian |
| [06-evaluation-plan.md](06-evaluation-plan.md) | Gold test set, metrics, release thresholds, LLM-as-judge | ai-evaluation-engineer |
| [07-architecture-and-stack.md](07-architecture-and-stack.md) | React PWA, Netlify Functions, Claude API, data flow, security | backend-engineer, frontend-engineer |
| [08-privacy-safety-legal.md](08-privacy-safety-legal.md) | Photo and dietary-data privacy, disclaimers, safety rules | privacy-legal-advisor, ai-safety-red-team |
| [09-delivery-plan.md](09-delivery-plan.md) | Phases, gates, deliverables for the final project | lens-orchestrator |
| [team-roster.md](team-roster.md) | Every agent and skill, and who uses what | team-architect |
| [agent-brains.md](agent-brains.md) | Each agent's model, the reason for it, and its persona | team-architect |
| [work/](work/README.md) | Agent work products: specs, designs, decisions, eval reports, reviews, demo | all |

## Evidence labels
Every figure or factual claim is labeled:
- **[Sourced]** with a link or a `docs/` reference.
- **[Estimate]** with its inputs shown.
- **[Verify]** when it is stale, conflicting, legal, medical or regulatory.

## Changing these files
Agents do not rewrite `docs/01-09` on their own. They list changes under "Proposed doc updates" and the project owner approves them. Work products go to `docs/work/`.
