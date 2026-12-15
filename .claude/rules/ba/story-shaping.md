---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Story Shaping

A story is a vertical slice of value small enough to ship in days, not weeks. It is *not* a task list. It is *not* an implementation plan.

## INVEST

A story should be:

- **Independent** — no required ordering with siblings beyond the obvious. If story B can't start until A ships, they're one story split too early.
- **Negotiable** — the *what* is fixed; the *how* is open for the team.
- **Valuable** — a user (or ops, or future you) can name what's better when this is done.
- **Estimable** — the team can give a rough size. If they can't, the story is too vague.
- **Small** — fits in a few days of one engineer's work. Bigger means split.
- **Testable** — there's a verifiable acceptance criterion.

## Story title

`<Role> can <action> so that <outcome>` is one shape. Don't be a slave to it — but the elements (role, action, outcome) should be present somewhere.

Bad: "Add upload endpoint."
Good: "Sales rep can upload an RFP PDF and receive a confirmation that the file is being processed."

## What goes in the story body

- **Acceptance criteria.** Given/When/Then or bullet list. Each criterion testable.
- **Notes for delivery.** Anything load-bearing the team needs to know that didn't fit in the criteria.
- **Out of scope.** Explicit, brief.
- **Dependencies.** Other stories or external work needed first.

Do NOT include implementation steps. The team designs that.

## Sizing signals

- A story with 8+ acceptance criteria is two stories.
- A story with "and" in the title is two stories.
- A story that needs more than two engineering disciplines (e.g. backend + frontend + ops) might be one — but make sure the value is genuinely indivisible.

## Story id

Stable id per story. Format: `<adoId>-E<epicIdx>-S<storyIdx>` (e.g., `3237-E1-S2`). Once assigned, do not change — board state is keyed off it.
