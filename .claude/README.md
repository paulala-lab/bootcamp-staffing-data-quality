# My Claude Code Setup

This configuration was heavily influenced by [everything-claude-code](https://github.com/affaan-m/everything-claude-code) — a collection of production-ready agents, skills, hooks, commands, and rules for Claude Code.

## Structure

```
~/.claude/
  CLAUDE.md              # Global instructions (delivery model, architecture, planning)
  settings.json          # Hooks, plugin settings
  agents/                # 19 specialized subagents
  commands/              # 13 slash commands
  skills/                # 40 workflow/domain skills
  rules/                 # Coding rules by language (8 languages)
  contexts/              # 3 context presets
  scripts/               # Hook runtime and utilities
```

## Agents (19)

| Agent | Purpose |
|-------|---------|
| architect | System design and architectural decisions |
| build-error-resolver | Fix build/type errors |
| code-reviewer | General code quality review |
| doc-updater | README and codemap maintenance |
| e2e-runner | Playwright E2E testing |
| go-build-resolver | Fix Go build errors |
| go-reviewer | Go code review |
| kotlin-build-resolver | Fix Kotlin/Gradle errors |
| kotlin-reviewer | Kotlin/Android code review |
| performance-optimizer | Profiling, bottlenecks, bundle analysis |
| planner | Implementation planning |
| python-reviewer | Python code review |
| pytorch-build-resolver | Fix PyTorch training errors |
| refactor-cleaner | Dead code cleanup |
| rust-build-resolver | Fix Rust build errors |
| rust-reviewer | Rust code review |
| security-reviewer | OWASP Top 10, secrets detection |
| tdd-guide | Test-driven development |
| typescript-reviewer | TypeScript/JavaScript code review |

## Commands (13)

| Command | Description |
|---------|-------------|
| `/build-fix` | Fix build errors |
| `/code` | Implement a story/task from the plan |
| `/code-review` | Review local changes or a GitHub PR |
| `/commit` | Create a commit for uncommitted changes |
| `/e2e` | Generate and run E2E tests |
| `/learn` | Extract reusable patterns from sessions |
| `/plan` | Create step-by-step implementation plan |
| `/quality-gate` | Run quality checks on edited code |
| `/refactor-clean` | Dead code cleanup and consolidation |
| `/skill-create` | Generate skills from git history |
| `/tdd` | Test-driven development workflow |
| `/update-docs` | Update documentation and codemaps |
| `/verify` | Verify implementation against requirements |

## Rules (8 language sets)

Each language has rules for coding style, hooks, patterns, security, and testing:

- **common** — Cross-language foundations (agents, code review, git workflow, security, testing)
- **golang** — Go idioms and conventions
- **kotlin** — Kotlin/Android/KMP patterns
- **python** — PEP 8, type hints, Pythonic style
- **rust** — Ownership, lifetimes, error handling
- **swift** — Swift concurrency, actors, SwiftUI
- **typescript** — Type safety, async, Node/web patterns
- **web** — Frontend: performance, design quality, CSS, security, accessibility

## Hooks

### PreToolUse
- **block-no-verify** — Prevents `--no-verify` flag on git commits
- **commit-quality** — Lint staged files, validate commit messages, detect secrets
- **config-protection** — Blocks modifications to linter/formatter configs

### PostToolUse
- **command-log-audit** — Audit log of all bash commands
- **edit-accumulator** — Tracks edited JS/TS files for batch processing at stop
- **console-warn** — Warns about `console.log` statements after edits

### Stop
- **format-typecheck** — Batch format (Biome/Prettier) and typecheck all edited JS/TS files
- **check-console-log** — Final console.log check in modified files

## Contexts

- **dev** — Development context
- **research** — Research context
- **review** — Code review context

## Customizations

These files are my own additions, not from the ECC repo:

- `commands/code.md` — Custom command for implementing plan stories
- `commands/commit.md` — Custom commit workflow
- `rules/common/coding-workflow.md` — Extended development workflow (research, TDD, review)
- `rules/common/testing.md` — Personalized test coverage philosophy

## Updating

To sync with the latest ECC release:

```bash
cd ~/Source/learning/everything-claude-code
git pull

# Copy updated agents, commands, skills as needed
cp agents/<name>.md ~/.claude/agents/
cp commands/<name>.md ~/.claude/commands/
cp -R skills/<name>/ ~/.claude/skills/<name>/
```

Scripts are copied to `~/.claude/scripts/` and hooks reference them via absolute paths. After updating scripts, hooks will pick up changes on the next session.
