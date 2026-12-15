---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Objective Shaping

An objective is the unit of value commitment. It must be small enough to ship in one increment and big enough to matter.

## A well-shaped objective

- **Names a user outcome**, not a deliverable. "Sales reps can answer RFP questions without leaving the chat" beats "Build the orchestration layer."
- **Has a clear time window** (start–end), and that window is measured in weeks, not months. If you need months, split it.
- **Has measurable success criteria** that someone other than you can verify. Numbers > adjectives.
- **Has a single owner** accountable for delivery. Multiple owners means no owner.
- **Names the affected user segment.** Not "everyone" — a specific role or product surface.

## Anti-patterns

- **The kitchen-sink objective.** "Improve the sales workspace." Too vague to commit to, too vague to celebrate.
- **The deliverable-as-outcome.** "Ship v2 of the dashboard." V2 is a means, not an end.
- **The compound objective.** "Release X and start research on Y." Two objectives in a trench coat. Split.
- **The aspiration objective.** "Become the best in class." Not an objective; a vision. Vision belongs in `architecture.md`.

## Splitting heuristics

When an objective feels too big to ship in one window, split along one of these axes — in order of preference:

1. **By user segment.** Ship for one segment first, expand later.
2. **By scenario.** Ship the most common path; defer edge cases.
3. **By depth.** Ship the read path now, the write path next quarter.
4. **By integration boundary.** Ship the standalone version; integrate next.

Avoid splitting **by layer** ("ship the backend first, frontend next") — that produces objectives no user can experience.

## Activities vs. features

- **Features** are user-facing capabilities the objective delivers ("Project management", "Upload documents", "Role-based access").
- **Activities** are the internal work to get there ("Discuss the RFP business object with the platform team", "Find golden datasets for DOCX").

Both belong in the planning doc, in separate lists. Don't conflate.

## Inheriting context

When detailing an objective, you have:

- **The initiative** the objective belongs to. Read its `PLAN.md` for vision, milestones, and adjacent objectives.
- **The team** (stream tag) that owns it. Coordinate with their other in-flight work.
- **The milestones** (rollout cadence, release windows). Make sure the objective's timing fits.

Read these BEFORE detailing — not after.
