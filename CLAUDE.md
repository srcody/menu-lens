# Menu Lens: AI menu reader, designed and built by an agent team

This repository holds a **team of AI agents** (Claude Code project subagents and skills) and the app they build: **Menu Lens**, an AI web app. You photograph any menu and it explains each dish in your language, flags allergens and diets with confidence levels, estimates calories, picks dishes for you and writes an allergy card for your server. It is a final project for an AI class.

| Path | What it is |
|---|---|
| `docs/` | Research base: product vision, users, competitors, AI pipeline, allergens and diets, eval plan, architecture, privacy, delivery plan. Start with `docs/README.md`. |
| `docs/team-roster.md` | Every agent and skill, and who uses what. |
| `docs/agent-brains.md` | Each agent's model, the reason for it, and its persona. |
| `docs/work/` | Agent work products: specs, designs, decisions, eval reports, reviews, demo. |
| `knowledge/` | One folder per agent, plus `shared/`, for project documents (the assignment brief, test notes). Agents read these before answering. |
| `.claude/agents/` | 16 agents. |
| `.claude/skills/` | 28 skills. Agents preload the skills in their `skills:` frontmatter. |
| `app/` | The Menu Lens app, built by the team (React PWA + Netlify Functions). |
| `evals/` | Gold test menus and the evaluation harness. |
| `.claude/scripts/validate-team.sh` | Checks agents, skills and their wiring. |

## How to use the team
### 1. Ask the team anything
```
/ask-team What should the MVP include, and what can we cut?
```
The `ask-team` skill routes the question, runs agents in parallel, red-teams big decisions and returns one decision memo.

### 2. Run a build sprint
```
/build-sprint 1
```
The `build-sprint` skill plans the sprint with the orchestrator, has each agent produce its deliverables, checks the gate and writes a sprint summary showing which agent did what.

### 3. Run as the orchestrator
```bash
claude --agent lens-orchestrator
```

### 4. Talk to one agent
For example: "Ask the **allergen-safety-advisor** whether mole should be flagged for peanuts," or "Have the **frontend-engineer** build the results screen."

### 5. Grow or fix the team
Use **team-architect**, for example "Use team-architect to add an analytics agent." It keeps the roster, brains table, routing table and this file in sync, and runs the validator.

## The team
| Area | Agents |
|---|---|
| Coordination | `lens-orchestrator` (front door, plan, combined answers), `product-manager` (scope and requirements), `ai-safety-red-team` (attacks and go/no-go), `team-architect` (maintains the team) |
| AI core | `ai-pipeline-architect`, `ai-evaluation-engineer`, `translation-localization-specialist` |
| Food expertise | `cuisine-culinary-expert`, `allergen-safety-advisor`, `nutrition-dietitian` |
| Build | `ux-designer`, `frontend-engineer`, `backend-engineer`, `qa-test-engineer` |
| Launch | `privacy-legal-advisor`, `demo-presentation-coach` |

Models: **opus** for the two safety gatekeepers (`allergen-safety-advisor`, `ai-safety-red-team`), **sonnet** for everyone else (13), **haiku** for fast drafting (1). Personas: Aria (orchestrator), Jordan (product), Viktor (red team), Wren (team architect), Kai (AI pipeline), Noor (evals), Mateo (translation), Rosa (cuisine), Helen (allergens), Leo (nutrition), Mika (UX), Sasha (frontend), Omar (backend), Tess (QA), Celeste (privacy), Pip (demo).

## Lean mode: keep usage down
The project has a weekly Claude usage budget. Every agent call starts fresh and re-reads files, so:
- **One agent per task.** Bring in reviewers only at sprint gates or for allergen and safety changes.
- **Do simple work directly** in the main session (small edits, running tests, git) instead of spawning an agent.
- **Short briefs, short answers.** Give agents only the files they need; agents return the response contract, not essays.
- **No duplicate work.** One labeler plus a spot-check, not two full independent passes.
- **Fresh session per sprint.** Run `/compact` when a session gets long. Use `/model sonnet` for routine coding.
- **Tests focus on safety paths and the main user flow.** Don't grow the suite for its own sake.

## Conventions every agent follows
- **Evidence labels:** every figure or claim is **[Sourced]**, **[Estimate]** (inputs shown) or **[Verify]**.
- **Shared baseline** (from `docs/`):
  - Pipeline: A extract → B enrich → C rank (code) → D ask → E server card.
  - The app's Claude calls use `claude-opus-5-5` unless the project owner approves a change backed by evals.
  - Gating metric: allergen recall ≥ 98% and zero critical errors.
  - Profile and history stay on the device; photos are never stored.
- **Safety rules:** never call a dish "safe"; allergen exclusions run in code; every result screen shows the disclaimer.
- **Response contract:** bottom line, analysis or work done, assumptions, risks, handoffs, proposed doc updates, sources and files.
- **Research files are protected:** agents propose changes to `docs/01-09`; the project owner approves them. Work goes to `docs/work/`, code to `app/` and `evals/`.
- **Commits credit the agent:** `<agent-name>: <change>`.
- **Paid API calls** (evals, live tests) need a cost estimate and the project owner's approval.
- **Never commit secrets.** `ANTHROPIC_API_KEY` lives only in Netlify environment variables or a git-ignored `.env`.

## Maintaining the team
After editing `.claude/agents/` or `.claude/skills/`, run:
```bash
bash .claude/scripts/validate-team.sh
```
Every agent needs a valid `model:`, a `## Persona` with a unique first name, a `knowledge/<name>/README.md`, a row in `docs/agent-brains.md`, and a route in `expert-team-routing`. Keep each skill's `metadata.used_by` exact. Keep the team between 10 and 50 agents.
