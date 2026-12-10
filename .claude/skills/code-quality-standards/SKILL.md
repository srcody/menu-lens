---
name: code-quality-standards
description: "Engineering standards for Menu Lens code: TypeScript strictness, structure, naming, error handling, security checklist, code review and commit conventions that credit the agent who did the work. Use when writing or reviewing code."
metadata:
  used_by: [ai-evaluation-engineer, frontend-engineer, backend-engineer, qa-test-engineer]
---

# Code quality standards

## Code
- TypeScript `strict: true`; no `any` without a comment explaining why.
- Small modules: one responsibility each. Pure functions for logic; side effects at the edges.
- Shared types only from `app/shared/schema.ts`.
- Errors are handled where they can be acted on; the user always sees a next step.
- No secrets in code, logs or the repository. `.env` is git-ignored.

## Security checklist (every change)
- Input validated at the function boundary.
- Model output validated against the schema and rendered as text.
- No new data leaves the device without a privacy-legal-advisor review.
- Dependencies: well-known packages only; run `npm audit` before release.

## Review
- Author agent self-reviews with this checklist, then `qa-test-engineer` reviews tests and behavior.
- Changes to prompts or the schema also need `ai-evaluation-engineer`.

## Commits
- Message format: `<agent-name>: <what changed>`, for example `frontend-engineer: add server card screen`. This gives graders a trail of which agent built what.
- One logical change per commit.
