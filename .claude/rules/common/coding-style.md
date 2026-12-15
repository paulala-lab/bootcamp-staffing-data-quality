# Coding Style

## Immutability (CRITICAL)

ALWAYS create new objects, NEVER mutate existing ones:

```
// Pseudocode
WRONG:  modify(original, field, value) → changes original in-place
CORRECT: update(original, field, value) → returns new copy with change
```

Rationale: Immutable data prevents hidden side effects, makes debugging easier, and enables safe concurrency.

## File Organization

**Single Responsibility rules over file size.** A 600-line module that does one thing well is fine. A 200-line module that mixes state, business logic, data, and unrelated UI is not — split it regardless of line count. Never split a cohesive file just to hit a size target, and never leave a multi-concern file intact just because it's still "under the limit".

File size is a warning signal, not a hard rule:
- **Under ~400 lines** — usually fine; still audit for mixed concerns
- **400–800 lines** — you must be able to describe "the one thing this file does" in one sentence; if you can't, split
- **Over 800 lines** — hard ceiling, split immediately

Splitting heuristics (language-agnostic):
- One exported unit of meaning per file where the language allows it — one class, one top-level function, one component. Co-locate only trivial private helpers used solely by that unit.
- Extract state machines, timers, scheduled side effects, and subscription logic into their own modules/hooks — these are the most common sources of bloat.
- Move pure business logic out of UI or transport layers into a domain layer where it's independently testable.
- Data tables, constants, SVG/icon maps, fixtures, and type-only modules get their own files, never inlined in the component that happens to use them first.

File organisation principles:
- High cohesion, low coupling
- Organise by feature/domain, not by file type
- Each file answers one question; the filename should telegraph it
- If two files keep importing from each other, the boundary is in the wrong place — move the shared concern into a third file, don't create a cycle

## Joining an existing codebase

When adding code to a project you didn't start, the "organise by feature/domain" principle above still applies — do not silently inherit a structure that contradicts it.

1. **Read the existing structure first.** Look at the top-level folders of the package you're editing. Note the organisation axis: is it by feature/domain (`auth/`, `projects/`, `audit/`) or by technology (`components/`, `hooks/`, `lib/`, `routes/`, `schemas/`)? Technology-axis layouts become junk drawers as the codebase grows.
2. **Compare against the principle.** If the existing structure is technology-axis, surface the inconsistency to the user *before* adding new code. Describe what you observe, what the principle recommends, and the cost of each path (match the existing convention vs. reorganise).
3. **Avoid silent divergence.** Never create a new top-level folder (`src/`, `lib/`, `utils/`, `shared/`) next to existing ones without flagging it. Two parallel homes for the same concept — e.g., `app/hooks/` alongside `src/hooks/` — is a red flag. Raise it before you add the second folder, not after the codebase has grown to four parallel trees.
4. **Default-to-local-convention is a trap.** Matching existing style is usually correct, but not when the existing style contradicts a principle stated in these rules. When the concrete example in a file conflicts with the abstract rule, the rule wins — and you should flag the mismatch so the example gets fixed.
5. **Naming carries implementation bias.** A folder named `infra/` that holds only local-dev Docker compose files is misleading (real infra is usually IaC). A package named `xyz_api` leaks the transport layer into the domain name. Flag misleading names on arrival even if the contents haven't moved.

## Error Handling

ALWAYS handle errors comprehensively:
- Handle errors explicitly at every level
- Provide user-friendly error messages in UI-facing code
- Log detailed error context on the server side
- Never silently swallow errors

## Input Validation

ALWAYS validate at system boundaries:
- Validate all user input before processing
- Use schema-based validation where available
- Fail fast with clear error messages
- Never trust external data (API responses, user input, file content)

## Code Quality Checklist

Before marking work complete, run the canonical checklist in [code-review.md](./code-review.md) § Review Checklist.
