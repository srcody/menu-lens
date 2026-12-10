---
name: agent-skill-authoring
description: "Create, review and improve Claude Code project subagents (.claude/agents/*.md) and skills (.claude/skills/<name>/SKILL.md) for the Menu Lens team, following official frontmatter rules, and keep the roster, routing table, brains table and CLAUDE.md in sync."
metadata:
  used_by: [team-architect]
---

# Agent and skill authoring

## Agent file rules
- Frontmatter: `name` (lowercase, hyphens), `description` (when to use it), `tools`, `model` (opus, sonnet or haiku), `skills` (list of skill folder names).
- Body sections in this order: role line, `## Persona` (**Name:**, **Voice:**, **Working style:**), knowledge-folder steps naming `knowledge/<name>/`, Mission, Starting context, Responsibilities, Handoffs, Response contract, Guardrails.
- Persona first names are unique across the team.
- Every agent has `knowledge/<name>/README.md` and a row in `docs/agent-brains.md`.

## Skill file rules
- `.claude/skills/<name>/SKILL.md`, frontmatter `name` equal to the folder, a `description` under 1,536 characters, and `metadata.used_by` listing exactly the agents that preload it.
- Body: procedure, formats and rules. Under 500 lines.

## Model choice
- **opus:** judgment where a mistake is costly (safety, privacy, product scope, AI design, orchestration, the team itself).
- **sonnet:** specialist building and analysis with clear methods.
- **haiku:** fast drafting against set rules.

## After any change
1. Update `metadata.used_by` in affected skills.
2. Update `docs/team-roster.md`, `docs/agent-brains.md`, the routing table in `expert-team-routing` and the team table in `CLAUDE.md`.
3. Run `bash .claude/scripts/validate-team.sh` and fix every error.
4. Keep the team between 10 and 50 agents. Merge agents that overlap; don't add one for a task a skill covers.
