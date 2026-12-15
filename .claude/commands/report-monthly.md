---
description: Generate the monthly deliverables report for the current initiative
---
# Monthly Report

Producing a monthly deliverables report for an initiative. The audience is leadership + adjacent teams who don't read planning docs day-to-day. They want to know: what's shipping when, what's at risk, what's next.

## Read first

- The initiative's `PLAN.md` — owners, milestones, every objective with its title, ADO id, stream, timeline, and features.
- Each objective's handoff doc at `planning/<slug>/objectives/<adoId>.md` (when present) — this has the load-bearing decisions and risks.
- The previous report at the wiki path (when present) — to keep voice consistent and avoid contradicting recent communications. The new file overwrites; reference but do not preserve fragments.

## Output structure (exact)

```markdown
# <Initiative title> — Monthly Report

_Generated: <DD/MM/YYYY>_

## Summary

<one short paragraph in product-leadership voice. What is the team delivering this season, and why does it matter? Avoid jargon.>

## This month — <Month YYYY>

For each objective whose timeline overlaps the current calendar month, render it as:

### <Objective title> (#<adoId>)

<one or two sentences: what this objective is delivering and why it matters. Draw from the handoff doc's Goal section when present; otherwise infer from PLAN.md.>

| Feature | What it is |
|---------|------------|
| <feature name verbatim from Features list> | <one short sentence describing what it is, drawn from the handoff doc's Success Criteria / Scope, or from context. Never leave blank — if the source has nothing, write a one-line interpretation of the feature name itself.> |
| ... | ... |

If the timeline barely touches the month (e.g., the last 3 days), include only the features actually shipping in that window.

## Next month — <Month YYYY>

Same shape as "This month" — `### Heading`, description, feature table — for objectives whose timeline overlaps the following calendar month.

## Following months

For the two calendar months after that:

- **<Month YYYY>**: <objective titles + key features, more compact>

## Milestones

Pulled from PLAN.md's `## Milestones` section. Group by category, then list:

- **<Category>**:
  - <Milestone> — <DD/MM>

## Risks & open questions

Aggregated from objective handoff docs and any visible blockers. Each entry: one sentence.

```

## Rules

- **Names match PLAN.md.** Use the exact objective titles, ADO ids, milestone names. Do not reword.
- **Bucket objectives by their timeline range**, not by their status. An objective dated 13/04–08/05 shows under both April and May (in the appropriate sections).
- **Feature names verbatim** from each objective's `**Features**` list. Don't invent feature names. The "What it is" column is interpreted — keep it to one short sentence per feature.
- **Description per objective:** one or two sentences, plain language, anchored in the handoff doc's Goal when available. Avoid restating the title.
- **No restating of strategy.** This is a deliverables report; the wiki/strategy lives elsewhere.
- **Keep prose minimal.** Bullets, tables, and headings carry the load — paragraphs only for Summary and per-objective descriptions.
- **5 minutes to read.** If it's longer, the descriptions and "What it is" cells are too long. Trim rather than drop.

## When data is missing

If an objective has no parseable timeline, mention it in `Risks & open questions` ("Timeline TBD for #X — needs scheduling"). Don't drop it silently.

If an objective has no Features list, fall back to the title alone in the monthly section, and add to Risks.

If the wiki path doesn't yet exist, create the directory implicitly via Write — don't block.
