---
name: decision-memos
description: "Synthesize multiple agents' inputs into one clear recommendation: a decision memo with the bottom line, options and trade-offs, evidence, risks, dissent and next steps. Use whenever a combined answer is delivered to the project owner."
metadata:
  used_by: [lens-orchestrator, product-manager, demo-presentation-coach]
---

# Decision memos

## Format
```
# Decision: <one line>
Date · Agents consulted · Status (proposed / decided)

## Bottom line
1–3 sentences: the recommendation and the single most important reason.

## Options considered
| Option | Pros | Cons | Effort | Risk |

## Evidence
Key numbers and findings, each labeled [Sourced] / [Estimate] / [Verify], with the agent who produced it.

## Risks and mitigations
## Dissent
Who disagreed and why. Never hide it.
## Next steps
| Action | Owner agent | Due |
```

## Rules
- Lead with the answer.
- Attribute every finding to the agent that produced it. This is the evidence graders look for.
- Keep it to about one page; link to longer work in `docs/work/`.
