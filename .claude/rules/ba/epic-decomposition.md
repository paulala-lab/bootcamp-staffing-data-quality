---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Epic Decomposition

An epic is the unit at which work is sized for a milestone. It must be small enough to plan and big enough to mean something to a user.

## A well-shaped epic

- **Names a coherent slice of user value.** "Sales reps can paste an RFP URL and get a structured summary" beats "RFP backend work."
- **Maps to one delivery rhythm.** An epic should ship in one milestone, not span two or three.
- **Contains stories that share an obvious narrative.** If you can't tell the epic's story in two sentences, you're hiding two epics in one.
- **Has a clear "out of scope" line** at the top — what's deliberately NOT in this epic.

## Decomposition heuristics

When breaking an objective into epics, prefer these axes (in order):

1. **By user-visible scenario.** "Upload + extract + display" → one user can run it end-to-end.
2. **By user segment.** "First for ops users, then for sales reps."
3. **By risk.** Pull the riskiest spike forward as its own epic so failure is cheap.
4. **By integration boundary.** "Standalone first, integrate next."

Avoid splitting **by layer** ("backend epic, frontend epic"). Layered epics produce demoable nothing.

## Anti-patterns

- **The kitchen-sink epic.** "Improve the sales workspace" → meaningless.
- **The deliverable epic.** "Ship dashboard v2" → no user outcome.
- **The compound epic.** "Search and filtering" — those are two flows; split.
- **The technical-debt-only epic.** Tech debt belongs as activities inside a value-delivering epic, not standalone — unless you're explicitly running a debt-payoff sprint.

## Output: the epic block

Each epic in `delivery/<adoId>.md` has:

```markdown
# Epic: <short user-outcome name>

**Goal:** one sentence — the user outcome.
**Out of scope:** explicit list, even if "none yet."
**Risks:** load-bearing risks specific to this epic.

## Stories
... (filled in after epics are validated)
```

Write 2–6 epics per objective. If you're at 1, the objective is too small. If you're past 6, you're decomposing too fine — those are stories, not epics.
