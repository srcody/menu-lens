# 09. Delivery plan

The class gave no fixed specifics, so this plan uses **four sprints of about one week each** **[Estimate]**. The lens-orchestrator adjusts dates once the project owner sets the deadline.

| Sprint | Goal | Lead agents | Deliverables (in `docs/work/`) | Gate to pass |
|---|---|---|---|---|
| **0. Team** | The agent team exists and validates | team-architect | This repository, `validate-team.sh` passing | Validator passes |
| **1. Spec** | Decide exactly what to build | product-manager, ai-pipeline-architect, allergen-safety-advisor, ux-designer | `spec/prd.md`, `spec/ai-pipeline-design.md`, `design/ux-flows.md`, `evals/gold-set-plan.md` | Red-team review of the spec: Proceed or Proceed with conditions |
| **2. Core AI** | Extraction and enrichment working against the gold set | ai-pipeline-architect, backend-engineer, ai-evaluation-engineer, cuisine-culinary-expert | Working `/extract` and `/enrich`, the eval harness, `evals/report-v1.md` | Allergen recall ≥ 98%, zero critical errors |
| **3. App** | A usable PWA end to end | frontend-engineer, ux-designer, translation-localization-specialist, nutrition-dietitian | Camera to results to picks to server card; English, Spanish and Portuguese | Playwright end-to-end tests pass; 3 usability tests |
| **4. Harden and present** | Safe, deployed and demo-ready | qa-test-engineer, ai-safety-red-team, privacy-legal-advisor, demo-presentation-coach | Red-team report, privacy review, deployed URL, slides, demo script, final README | Go verdict from the red team; demo rehearsed |

## Final-project evidence
Graders should be able to see that **agents designed and built the app**:
- Every decision has a memo in `docs/work/decisions/` naming the agents involved.
- Every sprint ends with an orchestrator summary in `docs/work/` listing which agent produced what.
- Commits made after an agent's work name that agent in the message, for example `frontend-engineer: build results screen`.
- `docs/work/demo/` holds the presentation and a "how the team worked" section.
