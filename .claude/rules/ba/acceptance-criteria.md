---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Acceptance Criteria

Acceptance criteria define when a story is *done*. They are the contract between the team writing the code and the people checking it works.

## What good looks like

- **Specific.** "Returns within 2s under p95 load" beats "is fast."
- **Testable.** Someone other than the author can run the check.
- **Behavioral, not implementation.** Says what happens, not how.
- **Necessary.** If a criterion can fail and we'd still call the story done, it's not acceptance — it's a nice-to-have. Move it elsewhere or cut it.

## Two formats — pick one and stay consistent in a story

### Given / When / Then

Best for behavior-rich stories (interactive UI, business rules, conditional logic).

```
Given the user has uploaded an RFP PDF
When the extraction completes
Then the user sees a structured summary with sections for Requirements, Constraints, and Timeline
And each section is collapsible
```

### Checklist

Best for stories with multiple independent must-have facets.

```
- [ ] Endpoint accepts PDF, DOCX, XLSX (case-insensitive extension).
- [ ] Files larger than 50 MB return HTTP 413 with the error message "File too large; max 50 MB".
- [ ] Successful uploads appear in the user's recent-uploads list within 1 second.
- [ ] Telemetry events `upload.start` and `upload.complete` fire with file size + type.
```

Don't mix formats inside a single story. Do mix across stories.

## How many criteria

3–7 is typical. If you have:

- 0: the story has no contract — write some.
- 1: probably fine for a tiny story; double-check it's complete.
- 8+: the story is two stories — split.

## Anti-patterns

- **Tautological criteria.** "The feature works." Useless.
- **Implementation criteria.** "Uses Postgres for storage." That's a design decision, not acceptance.
- **Process criteria.** "Code is reviewed." That's the workflow, not the contract.
- **Aspirational vagueness.** "Performant," "scalable," "user-friendly." Quantify or cut.

## Edge cases

If you can think of a likely failure path (timeout, malformed input, concurrent users), add a criterion for it. The story isn't done if it crashes on inputs the user reasonably might give.
