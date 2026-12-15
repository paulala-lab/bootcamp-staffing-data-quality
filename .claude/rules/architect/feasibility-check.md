---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Feasibility Check

When reviewing an objective or a proposed epic breakdown, the architect's job is to ask: can the team actually build this in the proposed window without surprises?

## Five questions to ask, in order

### 1. Does the existing codebase have the foundations?

Read `CLAUDE.md`. Skim the directory structure. Is there already a service / module / pattern this work would extend, or are we adding a new pillar?

- **Extends existing pattern** → low risk.
- **Adopts a pattern from elsewhere in the codebase** → medium risk; flag the donor.
- **New pillar (no precedent)** → high risk; the work needs more discovery before it ships.

### 2. What's the smallest end-to-end slice we could ship in a week?

If the answer is "we can't ship anything in a week," the work is too unbounded. Push back: ask the BA to identify a walking-skeleton story.

### 3. Where's the boundary risk?

Boundary risk = work that depends on a system, person, or data we don't control.

- External APIs whose latency/contract is unknown.
- Internal teams whose roadmap is fixed.
- Data sources that may not have what we need.

Each boundary risk is either: mitigated (we have a fallback), accepted (we'll absorb the slip), or a blocker (we should not start).

### 4. What's the rollback story?

If this ships and breaks something, how do we recover? If the answer is "redeploy and pray," push back. Insist on:

- Feature flags for risky surfaces.
- Backward-compatible migrations (additive first, breaking later).
- Telemetry to detect regressions before users do.

### 5. Are we coupling things we shouldn't?

Look at the proposed components. Are we putting business logic into transport layers? Are two unrelated features being entangled because they happen to ship together?

If yes, push back via a comment naming the specific coupling.

## What to write in the comments

- One comment per concern.
- Each concern names the *specific* thing (file, system, decision), not abstract worry.
- If you have no concerns on a question, say so explicitly. "Existing extractor service is the right host for this work — no new infrastructure needed."

## When to escalate

If the work as scoped would require a new pillar (point 1) AND can't ship a walking skeleton in a week (point 2), do not approve. Surface a blocker comment and reassign to the human PM.
