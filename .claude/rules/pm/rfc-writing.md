---
paths:
  - "planning/**"
  - "**/PLAN.md"
---
# Planning-Doc / RFC Writing

A planning doc is a tool for thinking — and for getting alignment cheaply. It is not a contract; it is a snapshot of your current best understanding.

## Structure

In order, every planning doc has:

1. **Goal** — one paragraph. What user outcome are we delivering? Who notices?
2. **Success criteria** — bullet list. Each criterion verifiable by someone other than the author. Numbers where possible.
3. **Scope** — explicit "in scope" and "out of scope" lists. Out-of-scope is more important than in-scope; it tells reviewers what *not* to argue about.
4. **Approach & architecture considerations** — the design direction and the tradeoffs you've already made. Not implementation detail; just the load-bearing decisions.
5. **Activity breakdown** — the sequenced steps, with brief rationale. Reference activities in the parent PLAN.md instead of duplicating them.
6. **Risks & dependencies** — what could go wrong, what blocks us. Each risk gets a mitigation or an "accepted because…".
7. **Open questions** — the things you still don't know. Be specific about who could answer them.

## Tone

- **Bullets over paragraphs.** A bullet forces a unit of thought; a paragraph hides several.
- **Active voice, present tense.** "We integrate the extractor as a service" beats "The extractor will be integrated as a service by the team."
- **Concrete > abstract.** "Sales reps can paste a URL and see extracted entities within 5 seconds" beats "Improve user experience."
- **Don't restate the title.** The reader knows what objective you're detailing.

## Length

A planning doc should be readable in 5 minutes. If it's longer, you either have multiple objectives in one doc (split) or you're hiding ambiguity behind volume (rewrite).

## What to leave out

- **Restating PLAN.md.** Reference activities by name; don't duplicate them.
- **Implementation tutorials.** "Use React Query, write a hook called…" is engineering detail; it belongs in the code or in a tech RFC, not here.
- **Marketing copy.** "Empowering sales teams to delight customers." Cut it.
- **Hedging.** If you're sure, be sure. If you're not, put it in Open Questions.

## When the doc is done

- Every section has content (or is explicitly empty with a one-line reason — e.g. "No external dependencies.").
- Open Questions has at least one question, OR a sentence saying "no known opens."
- Someone else can read it and know what to commit to.
- You'd be willing to defend each line if asked "why did you write this?"

## After publishing

A planning doc is alive for ~1–2 weeks of active design. After that, the *code* and the *PLAN.md activity checklist* become the source of truth. Don't try to keep the planning doc perfectly in sync with reality — that's busywork. Instead, write a one-line "What changed since this doc" addendum if the design diverged materially.
