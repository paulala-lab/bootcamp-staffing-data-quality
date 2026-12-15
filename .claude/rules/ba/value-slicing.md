---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Value Slicing

Slice work by *value*, not by *layer*. Every story should produce something a user (or a stakeholder, or a metric) can notice.

## The vertical slice

A vertical slice cuts through every layer needed to deliver one thin scenario end-to-end. Frontend + backend + storage + telemetry — but only the slice that this story needs.

A horizontal slice (e.g., "build the API for everything", then "build the UI for everything") delays user value, hides risk, and creates a long unmergeable branch.

## Patterns that produce thin vertical slices

- **The walking skeleton.** End-to-end with one trivial scenario; flesh out later.
- **The happy-path-first.** Story A: works for the canonical input. Story B: handles the three most common error cases. Story C: handles the long tail.
- **The progressive disclosure.** Story A: reads. Story B: writes. Story C: deletes. Each shippable on its own.
- **The dummy-data slice.** Story A: end-to-end with a fixture. Story B: replaces the fixture with the real source.

## Patterns to avoid

- **Backend epic / frontend epic.** No user notices a backend ship.
- **The "infra" epic.** Ops/infra work is real, but if it doesn't enable a user-visible thing, it's overhead — not an epic.
- **Phase 1 / Phase 2 / Phase 3.** Phases are not epics. Phases are sequences of value deliveries; the deliveries are the epics.

## When to NOT slice further

A story is too thin if:

- It's smaller than a half-day of work.
- The value is only meaningful in combination with the next story (you can't demo it alone).
- The acceptance criteria can only be tested by mocking the surrounding context.

If you hit these, merge with the adjacent story.

## Sequencing inside an epic

Within an epic, prefer to deliver in this order:

1. **Highest-risk slice** first. Cheap to fail, expensive to discover late.
2. **Most-used path** next. Real users get value early.
3. **Edge cases** last. They're often quick once the spine is in place.
