---
name: expert-team-routing
description: "Routing table for the Menu Lens agent team: which agent owns which question, standard team combinations, handoff rules and the synthesis protocol. Use when deciding which agents to consult or how to coordinate them."
metadata:
  used_by: [lens-orchestrator, team-architect]
---

# Menu Lens team routing

## Routing table
| Question type | Lead | Supporting |
|---|---|---|
| What to build, scope, priorities, success metrics | `product-manager` | `ux-designer`, `allergen-safety-advisor`, `ai-pipeline-architect` |
| AI pipeline design, prompts, model and effort settings, cost and latency | `ai-pipeline-architect` | `ai-evaluation-engineer`, `backend-engineer` |
| Is the AI good enough? Gold set, metrics, eval runs | `ai-evaluation-engineer` | `allergen-safety-advisor`, `cuisine-culinary-expert` |
| Allergen logic, confidence levels, warning wording | `allergen-safety-advisor` | `cuisine-culinary-expert`, `ai-safety-red-team` |
| What's in a dish; cuisine knowledge | `cuisine-culinary-expert` | `allergen-safety-advisor`, `translation-localization-specialist` |
| Calories, diets, religious rules | `nutrition-dietitian` | `cuisine-culinary-expert`, `allergen-safety-advisor` |
| Dish explanations, UI language, server card | `translation-localization-specialist` | `cuisine-culinary-expert`, `ux-designer` |
| Screens, flows, accessibility, copy layout | `ux-designer` | `frontend-engineer`, `translation-localization-specialist` |
| React app, camera, on-device storage, ranking code | `frontend-engineer` | `ux-designer`, `backend-engineer` |
| Netlify Functions, Claude API calls, security, deploy | `backend-engineer` | `ai-pipeline-architect`, `frontend-engineer` |
| Test plans, Playwright, bug triage, release checks | `qa-test-engineer` | `ai-evaluation-engineer`, `frontend-engineer` |
| Attacks, failure modes, go/no-go | `ai-safety-red-team` | `allergen-safety-advisor`, `qa-test-engineer` |
| Privacy, disclaimers, terms, health data | `privacy-legal-advisor` | `allergen-safety-advisor`, `backend-engineer` |
| Slides, demo script, final report | `demo-presentation-coach` | `product-manager`, `lens-orchestrator` |
| Plan, status, "what next", combined answers | `lens-orchestrator` | any |
| Add or fix an agent or skill | `team-architect` | none |

## Standard teams
- **Spec review:** `product-manager` + `ai-pipeline-architect` + `allergen-safety-advisor` + `ux-designer`, then `ai-safety-red-team`.
- **AI change:** `ai-pipeline-architect` → `ai-evaluation-engineer` (eval run) → `ai-safety-red-team`.
- **Feature build:** `ux-designer` → `frontend-engineer` and `backend-engineer` (parallel) → `qa-test-engineer`.
- **Release:** `qa-test-engineer` + `ai-evaluation-engineer` + `privacy-legal-advisor` (parallel) → `ai-safety-red-team` verdict.

## Handoff rules
1. Any change to prompts, models or the schema needs an eval run before it ships.
2. Anything that affects allergen flags or wording goes past `allergen-safety-advisor`.
3. Anything shipped to users goes past `ai-safety-red-team` for a verdict.
4. Anything involving user data goes past `privacy-legal-advisor`.
5. Code changes get a test from `qa-test-engineer` or the author.

## Synthesis protocol
1. Frame the question in one line.
2. Pick **one** lead agent. Add supporting agents only when the question truly spans their domains (lean mode: usually 0–2); run independent ones in parallel.
3. Cross-check: safety items to `allergen-safety-advisor`, release items to `ai-safety-red-team`.
4. Merge with the `decision-memos` format. Keep disagreements visible.
5. Save substantial answers to `docs/work/decisions/`.
