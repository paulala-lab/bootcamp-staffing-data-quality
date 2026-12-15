---
name: refactor
description: Execute ONE top-priority refactor from the tech-debt inventory. Reads `docs/tech-debt.md` (fallback `planning/tech-debt.md`); if missing or stale (>3 days OR ≥20 commits since last scan), auto-invokes `/tech-debt-finder` to refresh it first. Picks the top-ranked Open item, validates the target still exists, proposes, executes behind green tests, verifies behavior unchanged, and marks the item Resolved. Applies clean code, separation of concerns, smaller functions, and Domain-Driven Design per `~/.claude/rules/`. TRIGGER when user says "refactor this", "do the next refactor", "what should we refactor", "pick a refactor", "clean this up", or passes a specific TD ID (`/refactor TD-004`). DO NOT TRIGGER when the user already named a specific non-TD change (just do it or use `/plan`), when they want dead-code removal (use `/refactor-clean`), or when they want to review only recently-changed code (use the `simplify` skill).
---

# Refactor

Pick the top item from the tech-debt inventory and execute it. Structure-only. Tests stay green throughout.

## Scope

- Changes **structure, not behavior**. No feature additions, API changes, or dependency upgrades.
- One refactor per invocation. If the inventory has five HIGH items, fix one.
- Depends on `docs/tech-debt.md` (produced by `/tech-debt-finder`). If missing or stale, the finder runs first.
- For dead-code removal, use `/refactor-clean`. For reviewing only recent changes, use the `simplify` skill.

## Load the rulebook

Read before validating and executing — do not guess from memory:

- `~/.claude/rules/common/coding-style.md` — file size ceilings, immutability, single responsibility, "joining an existing codebase" heuristics.
- `~/.claude/rules/common/clean-code.md` — naming, magic values, function shape, control flow, dependency direction, primitive obsession.
- `~/.claude/rules/common/code-review.md` — severity levels.
- `~/.claude/rules/common/patterns.md` — repository, API envelope.
- `~/.claude/rules/common/testing.md` — coverage expectations.
- Language-specific rules matching the project.
- Project `CLAUDE.md` — local overrides win.

## Process

### Step 1: Gate — tests green, working tree clean

- Run the test suite. If red, stop and report. Refactoring on red is indistinguishable from breaking.
- Check `git status`. If dirty, ask: refactor on top of the WIP, or stash first?

### Step 2: Inventory — load or refresh

Locate the artifact: `docs/tech-debt.md` (preferred) or `planning/tech-debt.md`.

The artifact is **stale** if any of:

- It does not exist.
- Its `Last scan` timestamp is more than **3 days** old.
- HEAD has moved **≥ 20 commits** since the `Last scan commit` (cheapest check: `git rev-list --count <sha>..HEAD`).

If stale, invoke `/tech-debt-finder` first (it writes the file). Then read the updated inventory.

If `Open` is empty, report "no tracked tech debt — nothing to refactor" and stop.

### Step 3: Pick — top of Open

- If the user passed a specific TD ID (e.g., `/refactor TD-004`), use that entry.
- Otherwise, take the first entry in `Open` (sorted severity-then-impact by the finder).

### Step 4: Validate — the target still applies

Between scan and now, code may have changed. Before proposing:

- Open the target file. Confirm the line range and described issue are still present.
- If the target has moved (same issue, new line numbers), update the entry's line range and continue.
- If the issue is **gone** (someone already fixed it), move the entry to `Resolved` with today's date and the note `auto-closed — no longer present`. Then pick the next Open item.
- If the blast radius has grown beyond 5 files, move the entry to `Deferred` with reason `grew beyond refactor scope — requires a plan`. Pick the next item.
- If no Open items survive validation, stop with "inventory out of date — re-run `/tech-debt-finder`".

### Step 5: Propose — confirm before executing

Present the chosen target in one paragraph:

- **What** — TD ID, file/symbol, violated principle (quote the rule).
- **Why** — downstream cost of leaving it.
- **How** — the concrete move (e.g., *"extract `domain/pricing/`, route delegates"*).
- **Blast radius** — files touched, tests that cover the path, risk level.

Wait for user confirmation unless the project `CLAUDE.md` authorizes autonomous refactors.

### Step 6: Execute — small, reversible steps

1. Introduce the new structure alongside the old.
2. Redirect callers one at a time.
3. Remove the old structure once nothing references it.
4. Run tests **after each step**. On failure, revert that step — do not fix forward on a red suite.

Rules during execution:

- **Preserve behavior exactly.** No drive-by fixes, no API tweaks, no "while I'm here" additions, no formatting churn outside the moved code.
- **Keep public surface stable** where possible. If a rename is required, update all call sites in the same commit.
- **Immutable patterns only.** Never introduce mutation while moving code.
- **Do not delete tests.** If a test now targets a moved function, update its import; keep the assertion.
- **No new abstractions for hypothetical futures.** Extract what exists; do not design for what might come.
- **Do not expand scope.** If you notice a new issue mid-work, add a new entry to the inventory (Step 8) — do not refactor it this pass.

### Step 7: Verify

- Full test suite — green.
- Type check / lint / build — green (check `common/hooks.md` for expected order: format → lint → type → build).
- `git diff --stat` + scan exported symbols — confirm the public API is unchanged.
- For UI changes, verify the golden path in a browser, not just type checks.

If anything fails, revert to the last green step.

### Step 8: Close the loop

Update the inventory:

- Move the chosen entry from `Open` to `Resolved` with today's date. Commit SHA: blank if the user hasn't committed yet; fill it in on commit.
- If a new issue surfaced during the work that you deliberately did not touch, add a fresh entry to `Open` with category, principle, and a one-line observation — so it gets picked up next time.

Report:

```
Refactor
──────────────────────────────
Target:        TD-NNN  <path / symbol>
Principle:     <rule violated — with citation>
Move:          <concrete change, one line>
Files touched: N
Lines:         +X / -Y
Tests:         passing (K tests)
Build:         green
Inventory:     docs/tech-debt.md — TD-NNN → Resolved
──────────────────────────────
Next: TD-MMM <severity> <one-liner>
```

If a new memory-worthy preference or constraint surfaced (e.g., user pushed back on a pattern), save it per auto-memory. Do not save the refactor itself — the diff is the source of truth.

## Anti-goals

- **Do not rescan the repo.** That is the finder's job. If you feel the urge to scan, the inventory is stale — rerun the finder.
- **Do not pick from outside the inventory.** If something new catches your eye mid-work, append it as a new TD entry; do not refactor it this pass.
- **Do not batch multiple refactors.** One per invocation.
- **Do not rewrite for taste.** Only move code when a cited rule is violated.
- **Do not change behavior** to "make it right" — that's a bugfix or feature.
- **Do not refactor red code.** Fix the tests first, or stop.
- **Do not silently inherit a junk-drawer folder layout** — per `coding-style.md`, surface the inconsistency before adding new code to it.
