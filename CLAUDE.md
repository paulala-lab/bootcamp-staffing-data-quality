# Staffing Ticket Assistant: notes for Claude

Read `README.md` ("Who works on what") and `BRIEF.md` before changing code.

## Stay in the area you were asked to work on

Four people build this app at the same time, each in their own folder:

| Area | Owner | Folder |
| --- | --- | --- |
| Request page | Beyza | `src/features/request/` |
| Ticket creation (centre column) | Paula | `src/features/ticket/` |
| Matching talent side bar | Jett | `src/features/talent/` |
| Published page | Jennifer | `src/features/published/` |

- Find out which area the person is working on (ask if it isn't clear from the request), and only edit files in that folder.
- Put styles in that area's own CSS file. Don't add area styles to `src/shared/base.css`.
- Shared files are `src/App.tsx`, `src/shared/*` and `src/test/fixtures.ts`. Don't change them as a side effect. If the task really needs it, say so, keep the change small, and suggest a separate pull request so the team can review it.
- Never edit another area's folder. If the task needs something there, say what is needed and suggest asking that area's owner.

## Rules from the brief

- Fictional data only. The repo and the Vercel URL are public: no real names, clients, prices, links to internal systems or Slack content.
- Work on a branch and open a pull request. Never push to `main`.
- Never commit secrets. Keep them in `.env` locally and in Vercel environment variables.

## Checks before a pull request

```
npm test         # all areas' tests
npm run build    # type-check and build
```

## Team harness

The shared Claude Code harness lives in `.claude/` (agents, commands, rules, hooks), from [general-harness](https://github.com/futu-marcos-silveira/general-harness). Its general instructions are below. The rules above about this repo come first.

@.claude/HARNESS.md
