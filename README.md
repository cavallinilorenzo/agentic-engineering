# Agentic Engineering

Skills and subagents for building software with coding agents: Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode and any agent that reads [Agent Skills](https://agentskills.io).

Writing code is the easy part. Knowing it works is the hard part. So every change is built test-first, proven on the real app, and reviewed as hard as its risk demands.

## Install

```bash
npx agentic-engineering@latest
```

It asks where (global or this repo), for which agents and which skills, shows the plan and waits for your OK. Run it again to update. Then, once in each repo:

```
/setup
```

<details>
<summary>More options</summary>

```bash
npx agentic-engineering@latest --agent=claude-code,codex --yes  # these agents, no prompts
npx agentic-engineering@latest --project --skills=spec,tdd      # only these skills, in this repo
npx agentic-engineering@latest --dry-run                        # show the plan, change nothing
npx agentic-engineering@latest --retire                         # back up the old skills this set replaces
npx agentic-engineering@latest agents                           # list supported agents and folders
npx agentic-engineering@latest uninstall --global               # remove what it installed
```

As a Claude Code plugin instead (commands get the `/agentic-engineering:` prefix; don't use both routes):

```bash
claude plugin marketplace add cavallinilorenzo/agentic-engineering
claude plugin install agentic-engineering@cavallinilorenzo
```

To clean merged worktrees at every Claude Code start, add this to `~/.claude/settings.json`:

```json
{
  "hooks": {
    "SessionStart": [{
      "matcher": "startup",
      "hooks": [{
        "type": "command",
        "command": "/Users/YOUR_USER/.claude/agentic-engineering/clean-worktrees.sh --all /Users/YOUR_USER/Developer",
        "async": true
      }]
    }]
  }
}
```

The skills work in any agent. Only Claude Code gets the `reviewer` and `verifier` subagents, a model per subagent and the session-start hook; elsewhere the same steps run in the main session.

</details>

## The flow

```
Total fog     /fog ───┐
I know little /grill ─┴→ /spec → /slice → /build → /ship → /explain → merge
I know what   /spec ↗            /swarm     ↑
I want                           /fix       └ runs /verify and /judge
                                 /ui
```

Small, clear work? Go straight to `/build` or `/fix`. Lost? Type `/ask`.

## Commands

The ones you type.

| Command | What it does |
|---|---|
| `/ask` | Reads the repo state and tells you which command comes next. |
| `/setup` | Prepares a repo once: issue tracker, labels, risk minimum, how to verify. |
| `/fog` | For work too big for one session: maps the open decisions as tickets and settles them one per session. |
| `/grill` | Interviews you in rounds, each question with a recommendation, until the idea is clear. |
| `/spec` | Turns the conversation into an issue: problem, user stories, acceptance criteria. The what, not the how. |
| `/slice` | Plans the how, without code: design, risk, order, and vertical slices as tickets. Waits for your OK. |
| `/build` | Builds one ticket test-first in its own worktree, then verifies it. |
| `/swarm` | Builds every ticket of a spec in dependency order, in parallel where it can, into one PR. |
| `/fix` | Fixes a bug or a slowdown: a check that fails first, the root cause, a regression test, the proof. |
| `/ui` | Builds or polishes a screen: your references, a short direction, at most 3 screenshot rounds, an audit. |
| `/ship` | Checks the branch is ready, runs the review its risk needs, opens the PR and stays until CI is green. You merge. |
| `/explain` | Explains a PR, yours or someone else's, every claim tied to `file:line`, so you don't read the whole diff. |
| `/release` | Releases a version: changes, go/no-go, rollback plan. Starts only with your OK. |
| `/handoff` | Compacts the session into a document another agent or person can pick up. |

## Building blocks

The commands call these on their own. You can call them too.

| Skill | What it does |
|---|---|
| `verify` | Proves the change works on the real app and writes a receipt tied to the commit. |
| `judge` | Independent review by agents that didn't write the code: standards, spec and, at high risk, what else it can break. |
| `tdd` | Red → green → refactor, testing behaviour through public seams. |
| `risk` | Risk levels and how much proof each one needs. |
| `research` | A background agent checks facts in primary sources and saves them with citations. |
| `prototype` | Throwaway code to answer a question about logic or looks. |
| `domain-modeling` | Keeps the glossary and the decision records (ADRs) up to date. |
| `codebase-design` | Shared words for designing deep modules and choosing seams. |
| `writing-for-agents` | How to write skills and `AGENTS.md` files. |

**Stack skills** load only in projects that use the stack:

| Skill | What it does |
|---|---|
| `gpui-kit` | Building Rust desktop apps with [GPUI Kit](https://github.com/longbridge/gpui-kit): components, GPUI mechanics, Coding Guides. |
| `gpui-kit-design-guides` | GPUI Kit Design Guides: layout, spacing, colour, states, copy. |

**Subagents** (Claude Code): `reviewer` reads a diff on one axis and changes nothing; `verifier` runs `verify` and returns only the outcome.

## The rules behind it

**Risk sets the rigour.** It depends on what a change touches, not on its size. When in doubt, it is high. The agent can raise it, only you can lower it.

| Risk | Examples | Proof | Review |
|---|---|---|---|
| Low | Docs, copy, tests, styling | Commands pass | CI |
| Medium | Product logic, UI with state, dependencies | + the behaviour, run for real | `/judge` + `/explain` |
| High | Money, personal data, migrations, auth, releases, deletions | + seen working in the app | `/judge` with blast radius + `/explain` with up to 3 spots to read |

**Proof, not claims.** `/verify` writes a receipt bound to one commit. Any new commit makes it stale, and `/ship` won't open a PR on a stale receipt. What wasn't proven is listed as such.

**One worktree per change.** Each piece of work gets its own folder in `.agents/worktrees/<topic>`, so parallel agents never step on each other. After the merge, `clean-worktrees.sh` removes the worktree and the local branch, but only when the PR is merged at that exact commit, nothing is uncommitted and nobody is working in it. When in doubt, it keeps it.

**Issues show the stage.** Backlog after `/spec`, Todo once sliced, In progress while building, In review with a PR, Done on merge.

**The right model for the job.** Opus for planning, high-risk review and UI direction; Sonnet for building, fixing and shipping. Repos with client or personal data (`sensitive: yes`) stay on Claude models.

## This repo

```
skills/<name>/SKILL.md      one folder per skill
agents/                     reviewer and verifier
cli/cli.mjs                 the npx installer
scripts/clean-worktrees.sh  worktree cleanup after merge
tests/                      run with npm test
```

Where each skill comes from (copied, reworked or new) is in [NOTICE.md](NOTICE.md); the base is [Matt Pocock's skills](https://github.com/mattpocock/skills). How to contribute and release: [CONTRIBUTING.md](CONTRIBUTING.md).
