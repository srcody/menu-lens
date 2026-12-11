---
name: build-sprint
description: "Run one Menu Lens delivery sprint with the agent team: plan the sprint, have each agent produce its deliverables (spec, design, code, evals, reviews), check the gate, and report what each agent did. Usage: /build-sprint [sprint number or goal]"
argument-hint: "[sprint number or goal]"
metadata:
  used_by: []
---

# Build sprint

Run this sprint: **$ARGUMENTS**

## Lean mode
- One agent per task; do small edits, test runs and git in the main session yourself.
- Reviews only at the gate: one combined red-team pass, plus allergen-safety-advisor if allergen logic changed.
- Start the sprint in a fresh session; run `/compact` when context grows.

## Steps
1. **Plan:** have `lens-orchestrator` read `docs/09-delivery-plan.md` and `docs/work/`, then list this sprint's tasks: owner agent, inputs, output file, dependencies. Show the plan to the project owner before spending on paid API calls.
2. **Execute** in dependency order, delegating with the Agent tool (agent name as `subagent_type`). Run independent tasks in parallel.
   - Spec and design work go to `docs/work/spec/` and `docs/work/design/`.
   - Code goes to `app/` and `evals/`. Builders run tests before reporting done.
3. **Review:** `qa-test-engineer` checks tests; `ai-evaluation-engineer` runs evals if prompts or schema changed (with cost approval); `ai-safety-red-team` gives a verdict at the gate.
4. **Commit** each agent's work separately with `<agent-name>: <change>` messages.
5. **Report:** write `docs/work/sprint-<N>-summary.md`: goal, the gate result, a table of agent → deliverable → file, open issues and the next sprint's top 3 tasks.

Never lower a safety threshold to pass a gate. Cut scope instead and say so.
