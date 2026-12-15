---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Product Metrics

Metrics exist to change decisions. A metric nobody would act on is vanity.

## Principles

- **One north star.** A single metric that captures the value users get (e.g. weekly active teams, reports shipped, time-to-first-answer). Everything else is an input to it.
- **Leading and lagging.** Lagging metrics (retention, revenue) confirm; leading metrics (activation, frequency) let you steer before it's too late. Track both, act on the leading.
- **Guardrails.** For every metric you push up, name what must not get worse (latency, cost, error rate, support load). Optimising one number while wrecking another is a regression in disguise.
- **Instrument before you ship.** If you can't measure whether it worked, you didn't define success. Decide the events and the threshold before building.
- **Cohorts over averages.** An average hides the new-user cliff and the power-user tail. Segment by cohort, source, and lifecycle stage.

## Anti-patterns

- Vanity metrics — totals that only ever go up (page views, sign-ups) with no link to value.
- A dashboard of 40 metrics nobody acts on.
- Success criteria phrased as delivery ("shipped", "integrated") rather than behaviour change.
- Moving the metric definition to make the chart look good.

## The test

For each metric ask: "If this moved 20%, what would we *do* differently?" If the answer is "nothing", drop it.
