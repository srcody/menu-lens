---
name: product-requirements
description: "Write and maintain the Menu Lens product requirements: PRD, user stories with acceptance criteria, MVP cut, prioritization (MoSCoW) and success metrics. Use when deciding what to build or checking whether something is done."
metadata:
  used_by: [product-manager, ux-designer]
---

# Product requirements

## PRD template (`docs/work/spec/prd.md`)
1. Problem and users (link `docs/02`).
2. Goals and non-goals.
3. Features table: ID, feature, priority (Must / Should / Could / Won't), owner agent, acceptance criteria.
4. User stories: "As <persona>, I want <action> so that <outcome>."
5. Acceptance criteria in Given / When / Then form, each testable by `qa-test-engineer` or the eval harness.
6. Success metrics with targets (from `docs/01` and `docs/06`).
7. Open questions, each with an owner.

## Prioritization rules
- Safety features (M4, M8, M9) are always Must.
- A feature is Must only if the demo fails without it.
- Every Must has an acceptance test.

## Example acceptance criterion
Given a profile with peanuts, when the menu has "Pad Thai" with no ingredients listed, then the dish shows "Peanuts: Likely" with evidence, is excluded from Top picks, and the server card lists peanuts.
