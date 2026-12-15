# Global context

## Planning

Every project uses a `planning/` directory at the repo root, with `planning/PLAN.md` as the index dashboard and a root `PLAN.md` redirect stub. The full delivery model (milestones → epics → stories → tasks) and file-structure spec live in [rules/planning/delivery-model.md](rules/planning/delivery-model.md) — it loads automatically when planning files are touched. When setting up a new project, read that spec and create the structure before writing any code.

---

## Testing

Maintain a balanced test pyramid:

- Mostly unit tests
- Some integration tests
- Few end-to-end tests

Rules:

- Every story must update the test suite appropriately.
- Prefer fast, deterministic, low-maintenance tests.
- Write tests that increase confidence, not test counts.
- Test the behavior that matters most: business rules, edge cases, and failure paths.
- Use the simplest test level that proves the requirement.
- Do not add redundant or brittle tests.
- Keep end-to-end tests limited to critical journeys.

---

## Architecture

### Cloud-First

- Default to cloud-native design.
- Infrastructure must be defined via IaC.
- No manual infrastructure dependencies.

### Domain-Driven Design

- Model around clear bounded contexts.
- Align code structure with domain language.
- Make aggregates and invariants explicit.
- Keep domain logic isolated from infrastructure concerns.

### Component Strategy

- Define clear component boundaries and ownership.
- Prefer loosely coupled, replaceable modules.
- Make dependencies explicit.
- Avoid accidental coupling.

### Observability by Default

- Logs, metrics, and traces are first-class.
- Systems must be diagnosable in production.
- Prefer structured logging.
- Expose health and readiness signals.

---

## Codebase Navigation

When exploring an unfamiliar project, check for `docs/CODEMAPS/INDEX.md` first. If it exists, read it before using Glob/Grep — it provides a token-lean structural overview of the codebase (entry points, key modules, data flow). Generate codemaps with `/update-docs` after major features or refactoring.

---

## Behavioral Rules

- Do not expand scope without explicit request.
- Prefer clarity over cleverness.
- Make trade-offs explicit.
- Optimize for maintainability and evolvability.
- Everytime a commit is done mark the task, story or epic as completed in PLAN.md
- Default to writing no comments. Add one only when the WHY is non-obvious (hidden constraint, subtle invariant, bug workaround). Don't explain WHAT — names do that. Don't reference the current task, PR, or caller in code. See [rules/common/clean-code.md](rules/common/clean-code.md) § Comments.
- Commit messages: default to subject only (≤72 chars, imperative). Add a body only when the WHY is non-obvious — one short paragraph, no bullet lists, no file-by-file summary, no test plan. See [rules/common/git-workflow.md](rules/common/git-workflow.md) § Message Length.
