---
description: implement a specific story/task from the plan
argument-hint: [story-id | task-name]
---

# Implement story/task

## Inputs

- Use $ARGUMENTS to identify the target story/task.
- Open `planning/PLAN.md` and find the matching section.

## Process

1. **Understand**
   - Read the _entire_ relevant plan section (including dependencies, acceptance criteria, validation).

2. **Implement**
   - Apply the plan exactly.
   - Match existing project patterns and conventions.
   - Add/adjust tests as required by the plan.
   - Add logging only if the plan requires it or the codebase already uses it in this area.

3. **Validate**
   - Run **all** validation commands listed in the plan, in order.
   - If a command fails: fix → re-run → proceed only when it passes.

## Done criteria

- Story/task requirements satisfied.
- Tests added/updated and passing.
- All plan validations pass.
- Changes conform to project conventions.

## Output report

- **Work summary**
  - Created: `path/...`
  - Modified: `path/...`
- **Tests**
  - Added/updated: `path/...`
  - What is covered + results
- **Validation**
  ```bash
  # paste outputs for each command
  ```
