# Menu Lens

**Snap any menu. Know what's safe to ask about, what each dish is, and what to order.**

Menu Lens is an AI web app that reads a photo of any menu, in any language, and:
- explains every dish in your language (English, Spanish or Portuguese to start),
- flags allergens (US 9, optional EU 14) and diet fit, each with a confidence level and the reason,
- estimates calorie ranges,
- ranks the best dishes for your allergies, diet, budget and taste,
- writes a card in the restaurant's language to show your server.

It's built for an AI class, and it's **designed and built by a team of 16 Claude Code agents** that live in this repository.

> Menu Lens estimates ingredients from the menu and typical recipes. It is not medical advice. Always confirm allergens with restaurant staff.

## Status
| Sprint | Goal | Status |
|---|---|---|
| 0 | Build the agent team | Done: 16 agents, 28 skills, validator passing |
| 1 | Spec: PRD, AI pipeline design, UX flows, gold-set plan | Next |
| 2 | Core AI: extraction and enrichment, eval harness | |
| 3 | App: PWA end to end | |
| 4 | Harden, red-team, deploy, present | |

## The agent team
See [`CLAUDE.md`](CLAUDE.md) for how to use it, [`docs/team-roster.md`](docs/team-roster.md) for every agent and skill, and [`docs/agent-brains.md`](docs/agent-brains.md) for each agent's model and persona.

## How it works
See [`docs/04-ai-pipeline.md`](docs/04-ai-pipeline.md) (AI pipeline) and [`docs/07-architecture-and-stack.md`](docs/07-architecture-and-stack.md) (stack: React PWA, Netlify Functions, Claude API).

## Getting started with the team
Open this repository in Claude Code, then:
```
/build-sprint 1
```
