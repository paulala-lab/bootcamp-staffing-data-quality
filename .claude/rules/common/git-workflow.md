# Git Workflow

## Commit Message Format
```
<type>: <description>

<optional body>
```

Types: feat, fix, refactor, docs, test, chore, perf, ci

Note: Attribution disabled globally via ~/.claude/settings.json.

## Message Length (default: short)

- **Subject line ≤ 72 characters.** Imperative mood (`add`, `fix`, `extract`), no trailing period.
- **Default: subject only, no body.** The diff is the source of truth for WHAT changed. Most commits do not need a body.
- **Add a body only when the WHY is non-obvious** — a hidden constraint, a surprising trade-off, a decision a future reader would question. One short paragraph. No bullet lists, no file-by-file summary, no test plan, no retrospective narrative.
- **Never** list every file touched, restate the diff in prose, or explain what the code does. Git already knows.

Examples:

```
PASS  feat: derive order total from line items
PASS  fix: handle empty cart in checkout route
PASS  refactor: extract pricing into domain module

PASS (body justified):
      refactor: split report-builder into csv/pdf/storage

      PDF stays isolated rather than merging with csv — legal requires the
      rendered blob to match byte-for-byte during migration.

FAIL (too long):
      feat: add user authentication

      This commit adds a complete authentication system including:
      - Login endpoint
      - Logout endpoint
      - Password hashing
      - Session management
      ...
```

## Pull Request Workflow

When creating PRs:
1. Analyze full commit history (not just latest commit)
2. Use `git diff [base-branch]...HEAD` to see all changes
3. Draft comprehensive PR summary
4. Include test plan with TODOs
5. Push with `-u` flag if new branch

> For the full development process (planning, TDD, code review) before git operations,
> see [development-workflow.md](./development-workflow.md).
