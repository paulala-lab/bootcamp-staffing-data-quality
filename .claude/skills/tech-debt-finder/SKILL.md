---
name: tech-debt-finder
description: Scan the codebase for refactor opportunities and write a ranked inventory to `docs/tech-debt.md` (fallback `planning/tech-debt.md`). Categorizes findings by structure violations, DDD violations, function shape, coupling, and immutability/error handling. Scores each candidate by impact × confidence × reversibility using `~/.claude/rules/`. Preserves Resolved and Deferred items across scans. TRIGGER when user says "find tech debt", "scan for refactor opportunities", "what needs cleanup", "tech debt report", "audit code quality". Also auto-invoked by `/refactor` when the inventory is missing or stale. DO NOT TRIGGER for a single file review (use `simplify` or `/code-review`) or for dead-code enumeration alone (use `/refactor-clean`).
---

# Tech Debt Finder

Scan the whole codebase for refactor opportunities. Produce a ranked, git-tracked inventory that both `/refactor` and humans consume.

## Output

- Default path: `docs/tech-debt.md`.
- Fallback: `planning/tech-debt.md` if the project already uses the `planning/` convention (check for `planning/PLAN.md`).
- If neither exists, create `docs/` and write there.

The file is meant to be:

- Read by `/refactor` to pick the next target.
- Reviewed by humans for triage — manual edits are preserved on rescan.
- Committed to git so the backlog is visible in PRs and history.

## Load the rulebook first

Read these before scanning — do not guess from memory:

- `~/.claude/rules/common/coding-style.md` — file size ceilings, immutability, single responsibility, "joining an existing codebase" heuristics.
- `~/.claude/rules/common/clean-code.md` — naming, magic values, comments, function shape, control flow, dependency direction, primitive obsession.
- `~/.claude/rules/common/code-review.md` — severity levels.
- `~/.claude/rules/common/patterns.md` — repository, API envelope.
- Language-specific rules matching the project (`web/`, `typescript/`, `python/`, `golang/`, `rust/`, `kotlin/`, `swift/`).
- Project `CLAUDE.md` — local overrides win.

Skim `docs/CODEMAPS/INDEX.md` if present — gives a token-lean structural view.

## Process

### Step 1: Read the existing inventory

If `docs/tech-debt.md` (or `planning/tech-debt.md`) already exists:

- Parse existing IDs. New items start at `max(existing) + 1`.
- **Resolved** and **Deferred** sections are retained as-is — they were decided. Never re-open without explicit request.
- **Open** items will be re-validated in Step 4 (confirm still present; refresh metrics; auto-close if gone).

If it does not exist, start fresh at `TD-001`.

### Step 2: Scan — enumerate candidates

Walk the repo. For each candidate capture: file path, line range, metric (lines / arg count / nesting depth / duplicate count), and the violated principle.

**Structure violations (usually highest impact):**

- Files over **800 lines** — hard ceiling from `coding-style.md`.
- Files 400–800 lines where you cannot describe "the one thing this file does" in one sentence.
- **Top-level folders organized by technology** (`components/`, `hooks/`, `lib/`, `utils/`, `services/`) instead of feature/domain — the junk-drawer anti-pattern.
- **Parallel homes** for the same concept (`app/hooks/` alongside `src/hooks/`, two `utils/` trees).
- Missing bounded-context boundaries — one domain's logic smeared across transport, persistence, and UI layers.

**Function / file shape:**

- Functions over **50 lines**.
- Nesting deeper than **4 levels**.
- Component files where the first half is state/effects/data-fetching and the second half is JSX — extract a hook.
- Large `switch`/map of sub-components in one file — split branches into sibling files.

**Domain-Driven Design violations:**

- Business rules (pricing, validation, state transitions, invariants) in UI, controller, route handler, or ORM files.
- Domain models that import framework, DB client, or HTTP library.
- Aggregates with **implicit invariants** — rules enforced by callers rather than the aggregate itself.
- **Primitive obsession** — stringly-typed IDs, raw numbers for money, `Date` for semantic domain concepts.
- **Anemic domain models** — entities as pure data bags, logic living in service classes that should be methods.

**Coupling / duplication:**

- Near-duplicate functions (≥80% similar).
- Mutual imports between two files — boundary is in the wrong place.
- Wrapper functions or re-exports that add no value.
- Misleading names (folder called `infra/` with only compose files; package called `*_api` holding domain logic).

**Function signature / control flow (from `clean-code.md`):**

- Boolean flag arguments (`sendEmail(user, true)`).
- 4+ positional arguments.
- Argument mutation.
- Magic numbers / strings without named constants at decision points.
- Command/query mixing (`popNextItem()` that mutates and returns).
- Defensive `if`s and `try/catch` inside the trust boundary.
- Commented-out code still in the tree.

**Immutability / error handling:**

- In-place mutation of shared state (`push`, `splice`, direct field assignment on passed args).
- Silently swallowed errors (empty `catch`, unhandled rejection, ignored Go `error` returns, `except: pass`).

### Step 3: Score — severity

Score each candidate on three axes (HIGH / MEDIUM / LOW):

- **Impact** — enforces a boundary, hot path, unblocks work ↔ cosmetic, rarely touched.
- **Confidence** — covered by tests, purely structural ↔ ambiguous semantics, no coverage.
- **Reversibility** — mechanical extract ↔ requires redesign.

Map to overall severity (echoing `code-review.md`):

- **CRITICAL** — correctness, security, or data-integrity risk.
- **HIGH** — high-impact × high-confidence.
- **MEDIUM** — high-impact × lower confidence, or medium-impact × high-confidence.
- **LOW** — the rest.

**Reject** candidates that:

- Require >5 files of change → record in `Deferred` with reason `requires a plan`.
- Require behavior change to "make right" → record in `Deferred` with reason `bugfix/feature, not a refactor`.
- Are purely stylistic (taste-level renames, import ordering) → do not record.
- Have no test coverage on the target → record but flag with `needs tests first` in the entry.

### Step 4: Reconcile with existing Open items

For each existing Open entry:

- If the target still shows the violation → keep, refresh line numbers and metrics.
- If the target is gone (file moved, issue fixed) → move to `Resolved` with the note `auto-closed — no longer present` and today's date.
- If the issue has grown beyond 5 files → move to `Deferred` with reason `grew beyond refactor scope — requires a plan`.

Merge new candidates from Step 2, assigning fresh IDs.

### Step 5: Write the inventory

Produce the file in this exact shape (the headings and fields are parsed by `/refactor`):

```markdown
# Tech Debt Inventory

> **Last scan**: YYYY-MM-DD HH:MM
> **Last scan commit**: `<sha>`
> **Items**: N open · M resolved · K deferred
> **Staleness**: considered stale after 3 days or 20 commits since `Last scan commit`.

## How this file is used

- `/refactor` reads this to pick the next target (top of `Open`).
- Regenerated by `/tech-debt-finder`. Running `/refactor` on a stale file auto-invokes the finder first.
- Safe to edit manually: reorder `Open`, adjust severity, move items to `Deferred` with a reason. Manual edits are preserved on rescan.
- `Resolved` and `Deferred` entries are never re-opened automatically.

## Open

### TD-001 — HIGH
- **Target**: `src/checkout/checkout-route.ts:45-180`
- **Category**: DDD / dependency direction
- **Principle**: Business rules in transport layer (`clean-code.md` — Dependency Direction).
- **Observation**: Tax and discount calculation lives in the Express handler, duplicated in `preview-route.ts` and `cart-route.ts`.
- **Impact**: HIGH — three drifting implementations.
- **Confidence**: HIGH — 12 integration tests cover the path.
- **Reversibility**: HIGH — mechanical extract.
- **Proposed move**: Extract `domain/pricing/` (`Price` value object; `calculate(cart, discount)` pure function). Routes become thin delegates.
- **Blast radius**: 5 files, ~400 lines moved.
- **Status**: open

### TD-002 — MEDIUM
- **Target**: `src/analytics/report-builder.ts:1-612`
- **Category**: Structure / single responsibility
- **Principle**: File 612 lines mixing CSV generation, PDF layout, and S3 upload (`coding-style.md` — Single Responsibility).
- **Observation**: Cannot describe "the one thing this file does" in one sentence.
- **Impact**: MEDIUM — touched weekly for format tweaks.
- **Confidence**: MEDIUM — has unit tests for CSV but none for PDF/upload paths.
- **Reversibility**: HIGH.
- **Proposed move**: Split into `report-csv.ts`, `report-pdf.ts`, `report-storage.ts`; `report-builder.ts` orchestrates.
- **Blast radius**: 3 files, 1 caller.
- **Status**: open

## Resolved

| ID      | Title                                           | Resolved   | Commit    |
| ------- | ----------------------------------------------- | ---------- | --------- |
| TD-007  | Extract `useMarketData` hook from `MarketPage`  | 2026-04-19 | `3fa8c12` |

## Deferred

| ID      | Title                          | Reason                                                |
| ------- | ------------------------------ | ----------------------------------------------------- |
| TD-012  | Rewrite auth middleware        | Blocked on legal review — see `planning/notes.md`.    |
| TD-015  | Migrate to feature-folder tree | Requires a plan — 30+ files; propose as an epic.      |
```

Sort `Open` by severity (CRITICAL → HIGH → MEDIUM → LOW), then within a severity by impact, then by confidence.

### Step 6: Report

Short summary to the user:

```
Tech Debt Scan
──────────────────────────────
File:           docs/tech-debt.md
Scanned:        ~N files
Open:           X (C critical · H high · M medium · L low)
Preserved:      R resolved · D deferred
New since last: +K
Auto-closed:    -J (no longer present)
──────────────────────────────
Top 3 Open:
  TD-001 HIGH  <one-liner>
  TD-002 HIGH  <one-liner>
  TD-003 MED   <one-liner>
```

## Anti-goals

- **Do not execute any refactor.** This skill writes a report only. `/refactor` executes.
- **Do not overwrite manual edits.** If a user moved an item to `Deferred` with a reason, keep it exactly.
- **Do not re-open Resolved items.** They were decided.
- **Do not record taste-level items.** Only findings that cite a specific rule.
- **Do not score by line count alone.** A 900-line data file is less debt than a 200-line file mixing five concerns.
