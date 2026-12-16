# bootcamp-staffing-data-quality

**Live URL:** https://bootcamp-staffing-data-quality.vercel.app

Futurice internal training

Task: Staffing tool improvements.

## Bootcamp 1: Building AI Use Cases

| # | Challenge | Ends with → |
| --- | --- | --- |
| Before | Ready to go | Claude Code, Git, Node and Python installed |
| 1 | Kick-off the feedback cycle: know just enough to start, choose a business problem (staffing), brief the AI about the problem, ask for a solution and customize it | A live URL on Vercel |
| 2 | Make it robust: install the harness, refactor to the standard stack with tests, evolve the app and act on feedback, build a first chatbot | A tested app with a chatbot |
| 3 | The AI use case: real data integration, an agent starts when an opportunity opens, it searches, checks availability and builds a shortlist, it gives reasons and a human decides | An agent-built shortlist for every opportunity |
| 4 | Production-grade: CI and preview deploys, observability, evals to measure and then tune the agent | A tested, observable release |
| End | Showcase | A live demo and what the feedback changed |

**Every challenge:** Buddy tests your app → GitHub issue → you fix it → buddy verifies

**Our focus:** Matching and visualisations, "Data quality & context"

## Team

| Name | GitHub username | Role |
| --- | --- | --- |
| Paula | paulala-lab | Repo and Vercel owner (proposed) |
| Beyza | beyzaozsel-maker | Team member |
| Jett | JettenP | Team member |
| Jennifer | skupinjennifer-alt | Team member |

## Stack

Vite + React + TypeScript, Python with FastAPI, Postgres, deployed on Vercel. The first challenge starts lean and moves to this standard stack in Challenge 2.

## Getting started (everyone)

1. Accept the repo invitation from GitHub (email or github.com/notifications).
2. Check your tools: `git --version`, `node --version`, `python3 --version`, `claude --version`.
3. Clone the repo: `git clone https://github.com/paulala-lab/bootcamp-staffing-data-quality.git`
4. Open the folder in Claude Code (desktop app or `claude` in a terminal).

## Run the app

The Staffing Ticket Assistant is a Vite + React + TypeScript app. What it does and why is in [BRIEF.md](BRIEF.md); the clickable reference is [docs/reference-prototype.html](docs/reference-prototype.html).

```
npm install      # once
npm run dev      # local app at http://localhost:5173
npm test         # parser and matching tests (Vitest)
npm run build    # type-check and production build into dist/
```

The request parser (`src/features/ticket/parseRequest.ts`) and the matching (`src/features/talent/match.ts`) are pure functions with their own tests, so the parser can be swapped for a Claude call later. All people and requests in the repo are fictional.

## Chatbot

A "Ask the assistant" button opens a chat in the bottom-right corner. It sees the request, the ticket and the top 5 matches per role, and answers questions about them.

- Browser → `POST /api/chat` → our backend adds the system prompt and the API key → LLM via [OpenRouter](https://openrouter.ai). The key never reaches the browser.
- Backend logic: `server/chat.ts` (with tests). On Vercel it runs as `api/chat.ts`; with `npm run dev`, Vite serves the same route.
- Frontend: `src/features/chat/` (widget, the context it sends, tests).

Setup: copy `.env.example` to `.env` and set `OPENROUTER_API_KEY`. On Vercel, add the same variable under Project Settings → Environment Variables. Optional: `LLM_MODEL` to pin a model (default `openrouter/auto`), or `LLM_BASE_URL=http://localhost:11434/v1` plus `LLM_MODEL` to use a local model with Ollama instead.

## Who works on what

The app has four areas. Each person works in their own folder, so we rarely touch the same files.

| Area | Owner | Folder | What's in it |
| --- | --- | --- | --- |
| 1. Request page | Beyza | `src/features/request/` | The page where the account manager pastes the request, and the sample request |
| 2. Ticket creation (centre column) | Paula | `src/features/ticket/` | The request parser, AI questions, completeness meter and the ticket form with roles |
| 3. Matching talent side bar | Jett | `src/features/talent/` | The matching and scoring, the fictional people and the side bar |
| 4. Published page | Jennifer | `src/features/published/` | The published summary and the Slack text |

Each area folder has its own components, its own tests and its own CSS file (for example `ticket.css`). Put new styles for your area in your own CSS file, not in the shared one.

**Shared files** are used by everyone. Change them in a small separate pull request and tell the team in Slack first:

- `src/App.tsx`: the page shell (top bar, header band, steps) and how the areas pass data to each other
- `src/shared/types.ts`: the ticket and person data shapes. A change here can break other areas.
- `src/shared/ticket.ts`: helpers more than one area uses (ticket title, role label, role need)
- `src/shared/base.css`: brand colours, page chrome, buttons, tags and pills
- `src/test/fixtures.ts`: test data shared by all areas

If you need something from another area, for example a new field on the ticket for the published page, ask its owner or open an issue for them instead of editing their folder. `.github/CODEOWNERS` asks the area owner to review any pull request that touches their folder.

## How we work

`main` is what is live. Nobody pushes to it directly.

```
git switch main && git pull          # start from the latest version
git switch -c yourname/short-topic   # your own branch
# make changes, with Claude Code or by hand
git add -A && git commit -m "Say what changed"
git push -u origin HEAD
```

Then open a pull request on GitHub. Once Vercel is connected, it adds a preview link to the pull request. A teammate opens the link and checks it, and then you merge. The merge updates the live URL.

- Keep pull requests small, so two people rarely change the same file.
- One buddy issue, one branch, one pull request. Write `Fixes #12` in the pull request description so merging closes the issue.
- You can also ask Claude Code to do the Git steps: "commit this and open a pull request".

## This repo is public

- Use made-up people, accounts and opportunities only. No real colleague names, CVs, client data or data exported from our real staffing systems.
- Never commit passwords, API keys or database connection strings. Keep them in `.env` locally and in Vercel under Project Settings, Environment Variables.
