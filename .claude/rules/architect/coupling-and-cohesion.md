---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Coupling & Cohesion

The architect's eye on a proposed breakdown: is the work cleanly separable from the rest of the system, or does it tangle with things it shouldn't?

## Cohesion — what to look for

- **High cohesion (good):** Each epic touches one bounded context. Each story touches one or two files.
- **Low cohesion (bad):** A single epic reaches across unrelated modules. A single story modifies three different services.

If you see low cohesion, ask: should this epic be split, or should the underlying module be reorganized first?

## Coupling — what to look for

- **Loose coupling (good):** Modules talk via stable interfaces. Changes in one don't ripple.
- **Tight coupling (bad):** Module A reaches into module B's internals. Two services share a database table directly. Frontend reads backend's private types.

Tight coupling shows up in proposed work when:

- A story changes the same data model two services rely on.
- A story modifies a shared utility module that wasn't designed for the new use case.
- A story's acceptance criteria depend on a behavior in a module the story doesn't own.

## Asking the right pushback questions

- **For each cross-module change:** "Why does this story need to touch both A and B? Is there a shared concept missing in C?"
- **For each new dependency:** "What's the contract? Who owns it? Is it stable enough to depend on?"
- **For each "small" change to a heavily-shared module:** "Who else depends on this? Are we breaking them?"

## Specific anti-patterns to flag

- **The shotgun change.** One story touches a dozen files. Either cohesion is wrong (split the story along its real seams) or coupling is wrong (refactor first).
- **The hidden API.** Story X exposes a "private" function from module A so module B can use it. Either lift that function to a shared lib, or B shouldn't need it.
- **The transport leak.** Business logic appears in a controller / route handler / message-bus consumer. Move it to a domain module.
- **The orphaned module.** New module with one caller. If only one place uses it, why isn't the logic there?

## When tight coupling is acceptable

- Performance-critical paths where the abstraction would cost too much.
- Within a bounded context (two methods on the same aggregate sharing state — fine).
- Temporary, planned-for-removal coupling during a migration. (Document the rip-out plan.)

## What to write

A comment like:

```
**Coupling concern (Story 3192-E2-S1):** This story modifies the
shared rate-limiter config that the orchestrator and the
extractor both rely on. Changing the limits without coordinating
breaks the orchestrator. Either:
- (a) Lift this config out of the limiter into a per-caller setting (separate epic).
- (b) Defer this story until the orchestrator is migrated off the shared limiter.

I'd vote (a). Roughly half a day of extraction work, owned by the platform stream.
```

Specific. Named. With a recommendation.
