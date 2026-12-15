---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Risk & Dependency Framing

Risks are not the enemy. **Hidden** risks are. Surface them early, name them, and decide what to do.

## A real risk

A risk is a specific, named thing that has:

- **A trigger** — what could happen.
- **An impact** — what we'd lose if it happens (time, scope, trust).
- **A likelihood** — your honest gut, in three buckets: low, medium, high.
- **A response** — mitigate, avoid, accept, or transfer. Accepting is fine; pretending isn't.

Anything missing one of those is a worry, not a risk. Worries don't go in planning docs.

## Anti-patterns

- **The all-purpose risk.** "Schedule may slip." Says nothing. Replace with the specific reason it might slip.
- **The unowned risk.** A risk with no one watching it isn't being tracked.
- **The mitigated-into-zero risk.** "Risk: X happens. Mitigation: it doesn't." Cut it.
- **The infinite-list.** Twelve risks of equal weight tells reviewers nothing. Pick the 3–5 that matter.

## Dependencies

A dependency is anything outside the team's control that the objective needs:

- **Upstream work** — another team's deliverable, an external API, a data feed.
- **Approvals** — legal, security, compliance, leadership sign-off.
- **People** — a stakeholder's review, a domain expert's input.
- **Infrastructure** — provisioned environments, credentials, dataset access.

For each dependency, say:

- Who owns it.
- When you need it (not "ASAP" — a date).
- What you do if it slips.

## Common failure modes

- **The phantom dependency.** "Dependent on legal review." Whose legal review? When initiated? When expected? Without dates and owners, it's a parking spot for blame later.
- **The synchronous chain.** Three sequential dependencies, each with its own slip risk. The compound risk is much higher than any single dependency suggests.
- **The shared-resource bottleneck.** "We need the SRE team's help." If three other objectives also need it, you're queueing — say so.

## How to write the section

Two short tables (or two bullet lists) per planning doc:

**Risks**

| Risk | Likelihood | Impact | Response |
|------|-----------|--------|----------|
| Third-party PDF extractor returns empty for low-quality PDFs | medium | objective slips by 1 week | early test against 5 known-bad samples; fall back to manual upload |
| Domain expert unavailable for proposal review | low | rollout delays | book them week-of, escalate early if blocked |

**Dependencies**

- High-quality RFP extractor service (platform team) — needed by 13/04, fallback: ship without semantic extraction in v1.
- Legal sign-off on data retention — initiated 01/04, expected 10/04, if late: ship to internal users only.

If you're tempted to write more than 5 of either, you probably have hidden objectives. Step back.
