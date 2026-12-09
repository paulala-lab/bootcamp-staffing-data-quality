# Build brief: Staffing Ticket Assistant

Bootcamp team: Data quality & context · Challenge 1 (lean, feedback cycle)

## How to use this file

1. Put this file in the repo root as `BRIEF.md`. Also put `reference-prototype.html` in `docs/`.
2. Open Claude Code in the repo folder and paste the prompt below.
3. Iterate in small steps: one feature per branch and pull request.

### Prompt to paste into Claude Code

> Read `BRIEF.md` and `docs/reference-prototype.html`. Build the Staffing Ticket Assistant described in the brief as a Vite + React + TypeScript app in this repo. Follow the flow, data, parsing rules and matching logic in the brief exactly, so the result behaves like the reference prototype. Start with the plan: list the files you'll create, then build step by step. Keep the request parser and the matching in their own modules with unit tests (Vitest), because we will swap the rule-based parser for Claude in a later challenge. Use only the fictional sample data in the brief. When it runs locally, tell me how to deploy it to Vercel.

---

## 1. Goal

Help an **account manager** turn a rough staffing request (as written in Slack or an email) into a **complete, structured staffing ticket**, and show **matching talent** while they write it.

The main problem we're solving: opportunity descriptions are vague and inconsistent, so staffing falls back on job titles, keywords and asking around.

## 2. Users

- **Primary:** Account manager or account lead creating the request.
- **Secondary:** Staffing manager, who receives the ticket and shortlist and makes the final call. Not built in this version, only referred to in the copy.

## 3. Flow (3 steps)

A step indicator in the app bar shows: `1 Request → 2 Ticket → 3 Published`.

### Step 1: Request
- Heading: "New staffing request". One-line explanation: paste it the way you'd write it, and the assistant turns it into a ticket and asks about anything unclear.
- Large textarea, prefilled with the sample request (section 7).
- Hints: "Any language", "Any format", "Rough is fine".
- Buttons: **Create ticket with AI** (primary) and **Use sample request** (resets the text).
- Small note: sample request and fictional people.
- Right column: an empty state for "Matching talent".

### Step 2: Ticket
- The heading is the generated ticket title: `{Seniority} {Role} · {first 2 must-haves joined by " & "} · {Domain}`.
- **AI questions box** (accent border) above the form: "N questions before this can go out". Each question has option buttons. Clicking one fills the field and removes the question.
- **Completeness meter:** % of required fields filled. The label is either "X% complete · missing …", "Fields complete · answer the questions" or "Ready to publish". It turns green when everything is done.
- **Editable form fields:** Client (full width), Role, Seniority (select: Junior/Mid/Senior/Lead), Start date, Allocation, Duration, Location, Languages (full width).
  - An empty field gets an amber background and a "Missing" tag.
- **Must-have skills** and **Nice-to-have**, each as chips: removable with ×, and new ones added by typing and pressing Enter. The must-have label carries a small tag "sorted by AI".
- A collapsible "Original request" showing the pasted text.
- Buttons: **Edit request** (back to step 1, text kept) and **Publish** (disabled while anything is missing or unanswered; the label says "N items left to publish").
- Every edit updates the meter, the title and the talent list live.

### Step 3: Published
- A green confirmation: "Ticket published". It's on the staffing board, the shortlist went to staffing, and you'll be notified when someone is confirmed.
- A ticket summary as a definition list, with status "Waiting for staffing decision".
- A **Slack summary for #staffing** in a code block, with a **Copy summary** button:
  ```
  :briefcase: New opportunity: {title}
  Client: {client}
  Start {start} · {alloc} · {dur} · {loc}
  Must-have: …
  Nice-to-have: …
  Languages: …
  AI shortlist: {top 3 names with %}
  ```
- **New request** button resets everything.
- The right column heading becomes "Shortlist sent to staffing".

### Right column: Matching talent (steps 2 and 3)
- Sticky on desktop. Subtitle: "Updates live as you edit the ticket. Staffing makes the final call. Fictional people."
- Top 5 people with a score above 0, sorted by score. Each card shows:
  - Name, title · location, and the match % in large accent text, with a thin bar under it
  - Up to 4 reasons with icons: ✓ direct match, ↔ transferable skill ("Maps & location transfers to Navigation"), ↑ growth goal ("Wants to grow in Navigation"), ✕ gap ("Only 60% capacity", "No German")
  - Pills: availability ("Available from start" or "Free from 25 Jan, 10 days late"), freshness ("Profile updated 1 mo ago" in green, "Profile 3 mo old" neutral, "Profile 13 mo old" amber), and "Also proposed for {X}" in amber if set
  - If the profile is stale, an **Ask to update** button that changes to "Update requested"

## 4. Request parser (rule-based for now)

Put it in `src/lib/parseRequest.ts` with the signature `parseRequest(text: string): { ticket: Ticket; questions: Question[] }`. Keep it pure, so it can be replaced by a Claude call later.

Work on the lowercase text, split into sentences on `. ! ? ; newline`.

| Field | Rule |
|---|---|
| role | contains ux/ui/design → "UX Designer"; develop/engineer → "Software Engineer"; else empty |
| sen | "lead" → Lead, "senior" → Senior, "junior" → Junior |
| domain | automotive / oem / car → "Automotive" |
| client | confidential or oem → "Automotive OEM (confidential)" |
| skills | per sentence, match the keywords in the table below. If the sentence contains nice/plus/bonus → nice-to-have, else must-have. No duplicates. |
| lang | German mentioned near "nice" → "English; German nice-to-have" and add "German" to nice-to-haves; German otherwise → "English and German"; else "English" |
| start | ASAP → "21 Dec 2026"; "mid Jan" → "15 Jan 2027"; **both present → leave empty and ask** (options: 21 Dec 2026, 4 Jan 2027, 15 Jan 2027) |
| alloc | "3-4 days" range → leave empty and ask (options "60% (3 days)", "80% (4 days)"); "NN%" → NN%; "full time" → 100% |
| dur | "N months" → "N months"; else ask (options: 3, 6, 12 months) |
| loc | the city (Munich, Berlin, Helsinki, Tampere, Stockholm, London), plus ", hybrid" if remote is mentioned. If remote is mentioned loosely ("fine", "guess", "maybe"), ask: "{City}, 1 day on site" / "{City}, 2-3 days on site" / "Fully remote" |
| role missing | ask: UX Designer / Software Engineer / Service Designer |

Skill keywords:

| Keyword | Skill |
|---|---|
| navigation, turn-by-turn | Navigation |
| cluster | Instrument cluster |
| design system, component | Design systems |
| research | User research |
| ai, chatbot, conversational | AI/conversational UI |
| figma | Figma |
| prototyp | Prototyping |
| hmi, in-car, infotainment | Automotive HMI |

Required for publishing: role, seniority, start, allocation, duration, location, languages, and at least one must-have. All questions must also be answered.

**Expected result for the sample request:** must-haves Navigation, Instrument cluster, Design systems; nice-to-have German; Senior UX Designer; Automotive OEM (confidential); location "Munich, hybrid"; 4 questions (start, allocation, duration, remote). Write this as a unit test.

## 5. Matching (src/lib/match.ts)

`score(person, ticket) → { pct, reasons, availability }`. Today is fixed at **9 Dec 2026** for the demo.

- Each must-have: max +3. Person has it → +3 (✓). Otherwise, if they have a transferable skill → +1.5 (↔).
- Each nice-to-have: max +1. In their skills or languages → +1 (✓).
- Availability: max +2. Free on or before the start → +2. Free within 21 days after → +1. Show the days late.
- Capacity: max +1. Capacity ≥ allocation % → +1, else ✕ "Only N% capacity".
- Growth goal matching any must- or nice-to-have → +1 bonus (↑).
- Languages "English and German" and the person has no German → −2 (✕).
- pct = score / max × 100, clamped between 0 and 98.

Transferable skills:

| Needed | Transfers from |
|---|---|
| Navigation | Maps & location, Automotive HMI |
| Instrument cluster | Automotive HMI, Dashboard design |
| Automotive HMI | Mobility apps, Embedded UI |
| Design systems | Component libraries |
| AI/conversational UI | Chatbots |

Freshness, from days since the profile was updated: under 90 → fresh (green), 90–179 → neutral, 180 or more → stale (amber, shows "Ask to update").

## 6. Sample people (fictional, put in src/data/people.ts)

| Name | Title | Location | Skills | Languages | Free from | Capacity | Updated (days ago) | Growth goals | Also proposed for |
|---|---|---|---|---|---|---|---|---|---|
| Mira Kowalski | Senior UX Designer | Munich | Automotive HMI, Instrument cluster, Design systems, Figma | English, German | 4 Jan 2027 | 100 | 40 | Navigation | |
| Felix Huber | Senior UX Designer | Munich | Maps & location, Navigation, Mobility apps, Figma | German, English | 25 Jan 2027 | 100 | 390 | | |
| Hanna Virtanen | Senior Interaction Designer | Tampere | Automotive HMI, Navigation, Embedded UI, Prototyping | English, Finnish | 15 Feb 2027 | 100 | 30 | | Truck OEM pitch |
| Lukas Brandt | Senior Product Designer | Munich | Component libraries, Design systems, Figma, Prototyping | German, English | 11 Jan 2027 | 80 | 15 | Automotive HMI, Navigation | |
| Aylin Demir | Senior UX/UI Designer | Berlin | Design systems, Figma, Dashboard design, AI/conversational UI | English, German, Turkish | 21 Dec 2026 | 100 | 75 | Automotive HMI | |
| Jonas Lehtinen | Lead Service Designer | Helsinki | User research, Mobility apps, Maps & location | English, Finnish, German | 18 Jan 2027 | 80 | 420 | AI/conversational UI | Energy portal |
| Sara Lind | Design Lead | Stockholm | User research, AI/conversational UI, Chatbots, Design systems | English, Swedish | 1 Mar 2027 | 50 | 95 | | |
| Tomás Ribeiro | UX Designer | Munich | Mobility apps, Figma, User research | English, Portuguese | 15 Dec 2026 | 60 | 200 | Navigation | |

## 7. Sample request

```
Hi team! New one from the automotive client (confidential OEM). They need a senior UX person for navigation and instrument cluster topics, start ASAP, or mid Jan at the latest. Roughly 3-4 days/week, Munich office, some remote fine I guess. Design system experience is a must. German would be nice. Length TBD, probably longer.
```

## 8. Look and feel

- Clean and Futurice-like, with no logos. White background, near-black ink (#121216), muted text (#5d5d6b), lines (#e5e5ec), panels (#f7f7fa).
- One violet accent (#4b35e8, soft #efecff). Amber for missing or stale (#a25200 on #fff3e3), green for done or fresh (#0b7a4e on #e6f6ee).
- Fonts: Inter Tight for headings, Inter for text (Google Fonts).
- Layout: app bar with "Staffing desk" and the step pills. Two columns (work 1.25fr, talent 1fr, sticky), stacked below 860px. Rounded cards (14px), 44px-high buttons and inputs, visible focus.
- Dark mode via `prefers-color-scheme`.

## 9. Tech and repo rules

- Vite + React + TypeScript, plain CSS or CSS modules. No backend yet: state lives in React.
- Modules: `lib/parseRequest.ts`, `lib/match.ts`, `data/people.ts`, `components/` (RequestStep, TicketStep, PublishedStep, TalentPanel, QuestionBox, ChipInput, CompletenessMeter).
- Tests with Vitest for the parser (the sample request case) and matching (Mira ranks above Tomás for the sample ticket, stale profiles are flagged).
- **Fictional data only.** The repo and the Vercel URL are public, so no real names, clients, prices or Slack content.
- Work on branches, open pull requests, and never push to `main`.
- Deploy to Vercel (framework preset: Vite).

## 10. Out of scope for now

Real Claude calls, a database, login, a staffing-manager decision view and real data sources. These are planned for challenges 2–4.

## 11. Next iterations (ideas for the team)

1. Replace `parseRequest` with a Claude call that returns the same `Ticket` + `Question[]` JSON (challenge 2).
2. Move people and tickets into Postgres behind FastAPI (challenge 2).
3. Have an agent build the shortlist when a ticket is published, with eval cases checking "is the shortlist right?" (challenge 3).
4. A staffing view: decide, record why, and show status on the board.
5. Send a real nudge to consultants with stale profiles.
