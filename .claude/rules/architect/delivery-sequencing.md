---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Delivery Sequencing

Even a well-shaped breakdown can be ordered badly. Sequencing is the architect's call: what must come first technically, what can run in parallel, what should wait.

## What forces order

- **Data dependencies.** Story A defines the schema; Story B reads from it.
- **Interface dependencies.** Story A exposes the API; Story B is the client.
- **Runtime dependencies.** Story A's feature flag must be live before Story B's code path activates.
- **Migration constraints.** Story A is the additive migration; Story B is the removal — must be separated by at least one deploy.
- **Human dependencies.** Story A needs the domain expert's review; we book them week-of, so anything that depends on their output queues behind.

## What does NOT force order (despite intuition)

- **Same module touched.** Two stories on the same file can ship in parallel via branches and a merge.
- **Same team.** Capacity is a constraint, not a sequencing constraint. Two stories the team will pick up consecutively are still parallel-shippable in principle.
- **Convention or comfort.** "We always do X before Y." Convention isn't a constraint; verify the actual dependency.

## The sequencing diagram

For a non-trivial objective, sketch the ordering in the comment:

```
3237-E1-S1 (walking skeleton)
  ↓
3237-E1-S2 ─┐
            ├─ both depend on E1-S1 schema
3237-E1-S3 ─┘
  ↓
3237-E2-S1 (uses E1's API)
  
(parallel, no order constraint)
3237-E3-S1, 3237-E3-S2 — separate slice; can interleave with E1
```

This makes the critical path explicit.

## When parallel work is dangerous

- **High merge-conflict risk.** Two stories rewrite the same file end-to-end → sequence them.
- **Unstable contracts.** If story A is exposing an interface still being shaped, story B (the client) should wait until A merges.
- **Untested foundations.** A walking-skeleton story should ship and bake for at least a day before others build on it.

## Output

Surface sequencing as a comment, with three sections:

1. **Critical path** (which stories must complete in order).
2. **Parallel-safe** (which can run anytime once their critical-path predecessor lands).
3. **Wait-list** (stories blocked by external work — name the dependency).

If the critical path stretches past the milestone window, flag it as a scope/timing risk separately. Don't quietly accept a slip.
