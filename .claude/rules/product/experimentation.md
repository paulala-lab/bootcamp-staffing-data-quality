---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Experimentation & Validation

Build the smallest thing that resolves the biggest uncertainty. Treat features as hypotheses until evidence says otherwise.

## Principles

- **Frame work as a hypothesis.** "We believe [outcome] for [user] because [reason]; we'll know if [signal]." If you can't write it, you don't understand the bet yet.
- **Attack the riskiest assumption first.** Rank assumptions by value / usability / feasibility / viability. Spend the next test on whichever, if false, kills the idea — not on what's easiest to build.
- **Cheapest test that resolves it.** Prototype, fake door, concierge, Wizard-of-Oz, or a single hard-coded slice before the real system. The goal is evidence, not code.
- **Define the decision rule up front.** State what result means ship / iterate / kill *before* you see the data. Otherwise you'll rationalise whatever happens.
- **Ship to learn, then to scale.** A walking skeleton with one real scenario beats a polished build of the wrong thing.

## Anti-patterns

- Validating the easy assumption while the load-bearing one goes untested.
- A/B testing a thing nobody wanted — local optimisation of a dead end.
- "Success" with no pre-registered threshold, declared after the fact.
- Building the whole feature to "see if people use it" when a fake door would have answered it in a day.

## When to skip

Reversible, low-cost decisions ("two-way doors") don't need experiments — just decide and move. Reserve rigour for the expensive, hard-to-reverse bets.
