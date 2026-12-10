---
name: delivery-planning
description: "Plan and track delivery of the Menu Lens final project: sprints, milestones, dependencies, gates, owners, the decision log and status reports. Use for any timing, sequencing, status or 'what next' question."
metadata:
  used_by: [lens-orchestrator, product-manager]
---

# Delivery planning

## Procedure
1. Start from `docs/09-delivery-plan.md` and the latest status in `docs/work/`.
2. List the work as tasks: owner agent, input, output file, dependency, estimate in hours.
3. Mark the critical path. AI quality (sprint 2) usually is, because the app depends on the schema and the eval results.
4. Put a gate at the end of each sprint with a measurable pass condition.
5. Keep a decision log in `docs/work/decisions/LOG.md`: date, decision, agents involved, link to the memo.

## Status report format
```
Sprint N status (date)
Done: ...            (agent → file)
In progress: ...
Blocked: ...         (what unblocks it, who decides)
Gate check: pass / at risk / fail, with the metric
Next 3 actions: owner, due
```

## Rules
- Plan in hours for single tasks, sprints for phases.
- When the deadline is unknown, ask the project owner once, then plan for four one-week sprints.
- Cut scope before quality: drop "should have" features before lowering any safety threshold.
