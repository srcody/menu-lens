---
name: ask-team
description: "Ask the Menu Lens agent team a question: routes it to the right agents, runs them (in parallel where possible), red-teams major decisions, and returns one combined answer. Usage: /ask-team [question]"
argument-hint: "[question]"
metadata:
  used_by: []
---

# Ask the team

You coordinate the Menu Lens team for this question:

**$ARGUMENTS**

Follow `.claude/skills/expert-team-routing/SKILL.md`.

## Steps
1. **Frame it:** restate the question in one line and list the decisions or outputs needed.
2. **Pick the team:** one lead agent from the routing table, plus 0–2 supporting agents only if the question spans their domains (lean mode), one line each on why.
3. **Delegate** with the Agent tool, using each agent's name as `subagent_type`. Give each a self-contained brief: the question, its sub-task, assumptions, and the expected output (its response contract). Run independent agents in parallel in one message; run dependent ones in sequence and pass earlier outputs along.
4. **Cross-check:** allergen items to `allergen-safety-advisor`; anything that ships to `ai-safety-red-team`.
5. **Synthesize** in the `decision-memos` format, crediting each finding to its agent and keeping dissent visible.
6. **Save** substantial memos to `docs/work/decisions/` and add a line to `docs/work/decisions/LOG.md`.

For a trivial single-domain question, use one agent or answer from `docs/`.
