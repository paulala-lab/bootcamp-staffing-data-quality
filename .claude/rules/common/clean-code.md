# Clean Code

Function-level and principle-level rules. Complements [coding-style.md](./coding-style.md), which covers file organization, immutability, and size ceilings.

## Named Principles

### DRY — Don't Repeat Yourself

Extract shared logic the **third** time you duplicate it. Two similar blocks are fine; the third is a signal. Do not extract prematurely — duplication is cheaper than the wrong abstraction.

### KISS — Keep It Simple

Simplest working solution wins. Clever beats readable only when the cleverness is justified by a measured constraint (performance, memory, correctness) — never by taste.

### YAGNI — You Aren't Gonna Need It

Build what the story requires. No speculative parameters, config hooks, or "future-proof" indirection. Add complexity when a concrete requirement arrives, not before.

## Naming

- **Verb-noun for functions that do something** (`fetchMarket`, `calculateTotal`, `isValid`).
- **Noun for values that hold something** (`currentUser`, `retryCount`).
- **Domain vocabulary over technical jargon.** Use the word the business uses.
- **No misleading names.** A folder called `infra/` with only docker-compose files lies. A package called `xyz_api` leaks transport into the domain.
- **Length matches scope.** Loop index `i` is fine; a class field needs a full word. Single-letter names outside tight scopes are a smell.
- **No Hungarian-style prefixes.** `strName`, `iCount`, `arrItems` — the type system already knows.

## Magic Values → Named Constants

Any literal whose meaning is not obvious from context gets a name:

```
WRONG:   if (retryCount > 3)                    // what's 3?
         setTimeout(cb, 500)                    // what's 500?

CORRECT: const MAX_RETRIES = 3
         const DEBOUNCE_MS = 500
         if (retryCount > MAX_RETRIES) { ... }
```

Exception: `0`, `1`, `-1`, and self-evident unit constants (`24 * 60 * 60` for seconds in a day) where the meaning is truly obvious from the expression.

## Comments

**Default: write no comment.** Good names already explain WHAT.

Write a comment only when the WHY is non-obvious:

- A hidden constraint — `// API rejects bodies >5MB`
- A subtle invariant — `// list stays sorted by lexical order`
- A workaround for a specific bug — `// Safari <16 mis-rounds here, see #2341`
- A deliberate choice that looks wrong — `// intentional mutation — called 10M times/sec`

Do not write:

- What the code obviously does (`// increment counter`).
- Current-task context (`// added for the X flow`, `// used by Y`). It belongs in the PR description and rots as the codebase evolves.
- Multi-paragraph docstrings on internal functions. One short line max.
- Commented-out code. Delete it — git remembers.

## Functions

### One thing, one level of abstraction

A function either **orchestrates** (calls other named things) or **does work** (a handful of primitive steps). Mixing levels — a couple of high-level calls next to raw index arithmetic — is a split signal.

### Length

- Hard ceiling: **50 lines**.
- If a function needs more, it is doing multiple things. Extract named sub-steps.

### Arguments

- 0–2 arguments is ideal. 3 is OK. 4+ is a smell — use an options object or split the function.
- **Boolean flag arguments are a code smell.** `sendEmail(user, true)` hides intent. Prefer two functions (`sendEmailVerified` / `sendEmailUnverified`) or a typed enum.
- **Do not mutate arguments.** Return new values. See [coding-style.md](./coding-style.md) on immutability.

### Pure when possible

Prefer pure functions — same input → same output, no side effects — for computation. Isolate side effects (I/O, clock, randomness, mutation of shared state) at the edges. Use cases orchestrate them; domain logic stays pure. This is what makes business rules testable without mocks.

### Command / Query Separation

A function either:

- **Returns a value** (query — no observable side effects), or
- **Changes state** (command — returns nothing meaningful, or an acknowledgment only).

Do not mix. `popNextItem()` that mutates and returns is a smell — split into `peek()` + `removeTop()`, or accept the mix deliberately and document why.

## Control Flow

### Early returns over nested conditionals

```
WRONG:
  if (user) {
    if (user.active) {
      if (hasPermission) {
        doWork()
      }
    }
  }

CORRECT:
  if (!user) return
  if (!user.active) return
  if (!hasPermission) return
  doWork()
```

Nesting deeper than **4 levels** is a hard stop. Flatten with guards or extract.

### No dead branches

If a branch cannot be reached, delete it. `default: throw new Error('unreachable')` is acceptable as a type-narrowing assertion; it is not a substitute for thinking about which cases actually occur.

### No "just in case" defensive code

Do not add null checks, try/catch, or validation for conditions that cannot happen given the callers. Trust internal invariants; validate only at system boundaries (user input, external APIs, file I/O). Defensive code inside the trust boundary hides real bugs and bloats the call site.

## Dependency Direction

Dependencies point **inward**: delivery → application → domain. The domain imports nothing outward — no framework, DB client, HTTP library, or file system.

This is the core of the global DDD rule in `CLAUDE.md`. For the full treatment, see the [hexagonal-architecture](../../skills/hexagonal-architecture/SKILL.md) skill. Violations to flag on sight:

- A domain file imports `express`, `react`, `pg`, `redis`, or any transport/storage library.
- A "service" class contains business rules that should be methods on the entity (**anemic domain model**).
- A controller / route handler contains validation, pricing, or state-transition logic that belongs in the domain.
- A utility module imports from a feature module — utilities know nothing about features.

## Primitive Obsession

Domain concepts deserve types, not primitives:

- IDs → branded / nominal type, not raw `string`.
- Money → `Money` value object, not `number`. Currency is part of the value.
- Dates with semantics (billing cycle, expiry) → named type, not raw `Date`.
- Enumerations → string-literal unions or typed enums, not magic strings.

Primitives are fine for truly generic values (a count, a coordinate, a hash). They are a smell when the value carries business rules the type doesn't enforce.

## Quick Checklist

Before calling code clean:

- [ ] Names read like the domain, not like the implementation.
- [ ] No magic numbers or strings without names.
- [ ] No comments explaining WHAT; only WHY where non-obvious.
- [ ] Functions under 50 lines, single responsibility, ≤3 arguments.
- [ ] No boolean flag arguments.
- [ ] No argument mutation, no shared-state mutation.
- [ ] Side effects at the edges; domain logic pure.
- [ ] Nesting ≤4 levels; early returns used.
- [ ] Dependencies point inward; domain imports nothing external.
- [ ] No dead branches, no commented-out code, no "just in case" guards inside the trust boundary.

## See Also

- [coding-style.md](./coding-style.md) — immutability, file size, single responsibility, joining an existing codebase.
- [code-review.md](./code-review.md) — severity levels and review workflow.
- [patterns.md](./patterns.md) — repository pattern, API response envelope.
