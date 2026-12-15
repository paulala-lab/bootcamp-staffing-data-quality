---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Component Mapping

Every objective lands on real software. Component mapping is naming which existing modules, services, or boundaries the work touches — so the team doesn't discover it during the third week of implementation.

## The mapping output

For each epic (or for the objective as a whole), produce a comment like:

```
**Components touched (Extractor quality improvements):**
- `services/extractor/` — adds DOCX/XLSX parsers; new tests in `tests/extractor/`.
- `web/api/uploads.ts` — extends accepted MIME types; existing rate-limit unchanged.
- `infra/storage/` — no changes needed; existing PDF buckets reused.

**New components:**
- None.

**Components NOT touched (despite expectation):**
- `services/orchestrator/` — orchestrator does not need awareness of file types.
```

The "NOT touched" line is the most valuable. It pre-empts wrong assumptions.

## How to find what's touched

- Read the existing codebase entry points (router files, service indices) to see what surfaces the work would extend.
- Use Glob to find related modules by feature name.
- Read CLAUDE.md or any architecture doc — they often explicitly name components.
- Avoid pure speculation. If you can't find a component, say "I couldn't find an existing component for X; either it's new or I missed it — please point me at it."

## Coupling vs cohesion

Once you've identified components, check whether the proposed work increases healthy cohesion or unhealthy coupling.

- **Healthy:** Adding a method to an existing class whose responsibility is exactly this.
- **Unhealthy:** Reaching across two modules that don't currently know about each other to share state.

If you spot unhealthy coupling, propose an alternative ("extract a shared helper to `lib/file-types.ts` instead of duplicating the parser registry").

## Boundaries between epics

If two epics in the same objective touch overlapping components, name the merge / sequencing decision.

- Can both epics ship in parallel? (Different files / different feature flags.)
- Or do they need to be sequenced? (Same file — second one waits.)

Surface this in a comment so delivery doesn't accidentally start them in parallel and merge-conflict.

## When not to map

If the objective is a research/spike (timeline ≤ 1 week, no production output expected), skip detailed component mapping. Just name the area being explored.
