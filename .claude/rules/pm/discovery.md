---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Discovery

Before shaping an objective, understand the problem. Discovery is cheap; rework is expensive.

## What to find out before designing

- **Who has the problem.** A specific role, segment, or persona — not "users." If you can't name the person, the problem isn't real yet.
- **What they're doing today.** The current workflow, including the workarounds and the spreadsheets and the people they ping. Manual workarounds reveal underserved value.
- **Why now.** What changed — a new constraint, a market shift, a stakeholder ask, a competitor release. "Why now" is the difference between a real opportunity and a backlog item.
- **What good looks like for them.** A measurable outcome ("I close offers 30% faster" / "I never miss a follow-up"), not a feature ("we'll add a dashboard").

## Signals that discovery is incomplete

- The objective starts with a solution noun ("Build the orchestration layer") instead of an outcome verb ("Sales reps respond to RFPs without leaving chat").
- You can't name three users who'd notice if it shipped.
- The "why now" boils down to "it's on the roadmap."
- Success criteria are about delivery (released, integrated, tested) not about user behavior changing.

## Tools for discovery

- **User interviews.** Even one well-conducted interview beats five surveys. Aim for 5–7 people in the target segment.
- **Workflow shadowing.** Watch one person do the job for an hour. You will see things they will not tell you in an interview.
- **Existing data.** Tickets, support transcripts, sales notes, telemetry. The product already knows things; ask it.
- **The competition.** What do peer products do for this user? Where do they fail?

## Output of discovery

A one-page brief, in the planning doc itself, with:

- The user (specific role + segment).
- The pain (with a quote or workflow detail to ground it).
- The desired outcome (in their words, not yours).
- The riskiest assumption you're making about why they'll adopt the solution.

If you cannot fill these in tightly, you don't yet have an objective worth shipping.

## When to skip discovery

- The objective is a **technical enabler** for an already-validated user objective (e.g., "extract the RFP parser into a service" supports a sales-rep objective that's been validated separately).
- The objective is a **regulatory or compliance** requirement.
- The objective is **explicitly experimental** — you're running discovery *as* the deliverable.

In all other cases, discovery is not optional.
