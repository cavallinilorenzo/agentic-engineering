# Agentic Engineering

My set of skills and subagents for doing software engineering with coding agents: Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, Antigravity, OpenCode and 20 more.

```
Total fog     /fog ───┐
I know little /grill ─┴→ /spec → /slice → /build → /ship → /explain → merge
I know what   /spec ↗            /swarm     ↑
I want                           /fix       └ runs /verify and /judge
                                 /ui
```

Not sure what to do now? Type **`/ask`**: it looks at the repo state and tells you the next command.

## Contents

- [Principles](#principles)
- [Installation](#installation)
- [All commands](#all-commands)
- [What to do in each situation](#what-to-do-in-each-situation)
- [The flow, phase by phase](#the-flow-phase-by-phase)
- [Risk levels](#risk-levels)
- [The verification receipt](#the-verification-receipt)
- [Pull request standards](#pull-request-standards)
- [Branches, worktrees and cleanup](#branches-worktrees-and-cleanup)
- [Skills, sessions and subagents](#skills-sessions-and-subagents)
- [Models and costs](#models-and-costs)
- [Interfaces](#interfaces)
- [How the repo is laid out](#how-the-repo-is-laid-out)
- [Updating and releasing](#updating-and-releasing)
- [What still needs testing](#what-still-needs-testing)

## Principles

1. **The limit is not writing code, it is knowing it works.** That is why every piece of work goes through a real proof.
2. **Rigour follows risk.** The rules are the same everywhere, but a text fix does not get the same treatment as a database migration.
3. **Few commands to remember.** Day to day, 3-4 words are enough. Verification and review start on their own.
4. **Agents as far as you can control them.** More agents are useless if you then cannot understand what they did.
5. **Decisions are yours, facts are the agent's to find.**

## Installation

### 1. Install

Pick **one route per agent**. The npx installer copies files you own and can edit, and you update them by running it again. A plugin updates itself, but its commands carry a prefix (`/agentic-engineering:spec`). With both you get every skill twice.

```bash
npx agentic-engineering@latest
```

In a terminal it asks three things, shows the plan and waits for your confirmation:

- **Where:** **Global** (under `~`, every project) or **This repo** (inside the current repo, so you can commit the skills).
- **Which agents:** **Any agent** is always included: the skills go to `.agents/skills`, the [Agent Skills](https://agentskills.io) folder that Codex, OpenCode, Cline and every agent following the standard read. Then you tick the agents with a folder of their own, such as Claude Code, Cursor or Windsurf; the ones found on your machine are already ticked, and you can tick none. 28 are named: `npx agentic-engineering@latest agents` lists them with their folders.
- **Which skills:** all of them (recommended), or a pick grouped into commands, building blocks and stack skills. Skills call each other (`/ship` uses `judge`, `verify`, `risk`), so if you remove one, the ones that name it will not fully work.

It keeps **one copy** of each skill in `.agents/skills`, the folder that Codex, OpenCode, Cline, Warp, Zed and others read, and in a repo also Cursor, GitHub Copilot, Gemini CLI and Antigravity. Every agent with its own folder (`~/.claude/skills`, `~/.cursor/skills`, ...) gets a link to that copy, so an update reaches them all. Commands stay `/spec`, `/slice`, etc., with no prefix. There is no need to clone the repo.

<details>
<summary><strong>Claude Code</strong></summary>

```bash
npx agentic-engineering@latest --agent=claude-code
```

Also installs the `reviewer` and `verifier` subagents and, globally, the worktree cleanup script (step 3). As a plugin that updates itself:

```bash
claude plugin marketplace add cavallinilorenzo/agentic-engineering
claude plugin install agentic-engineering@cavallinilorenzo
```

</details>

<details>
<summary><strong>Codex</strong></summary>

```bash
npx agentic-engineering@latest --agent=codex
```

Codex reads `~/.agents/skills` directly. As a plugin:

```bash
codex plugin marketplace add cavallinilorenzo/agentic-engineering
codex plugin add agentic-engineering@cavallinilorenzo
```

</details>

<details>
<summary><strong>GitHub Copilot</strong> (CLI and VS Code)</summary>

```bash
npx agentic-engineering@latest --agent=github-copilot
```

As a plugin:

```bash
copilot plugin marketplace add cavallinilorenzo/agentic-engineering
copilot plugin install agentic-engineering@cavallinilorenzo
```

In VS Code: **Chat: Install Plugin From Source**, then `https://github.com/cavallinilorenzo/agentic-engineering`.

</details>

<details>
<summary><strong>Cursor</strong></summary>

```bash
npx agentic-engineering@latest --agent=cursor
```

</details>

<details>
<summary><strong>Gemini CLI</strong></summary>

```bash
npx agentic-engineering@latest --agent=gemini-cli
```

Or with Gemini's own installer (run it again to update):

```bash
gemini skills install https://github.com/cavallinilorenzo/agentic-engineering.git --path skills
```

</details>

<details>
<summary><strong>Antigravity</strong></summary>

```bash
npx agentic-engineering@latest --agent=antigravity
```

Antigravity lists the skills in its Customizations panel and turns each into a `/<name>` command.

</details>

<details>
<summary><strong>OpenCode</strong></summary>

```bash
npx agentic-engineering@latest --agent=opencode
```

OpenCode reads `~/.agents/skills` and `~/.claude/skills`. If you also pick Claude Code, both folders lead to the same copy.

</details>

<details>
<summary><strong>Windsurf, Kiro, Roo Code, Goose, Amp and every other agent</strong></summary>

```bash
npx agentic-engineering@latest agents                 # ids and folders
npx agentic-engineering@latest --agent=windsurf,kiro-cli
npx agentic-engineering@latest --agent=universal      # only .agents/skills, for any agent that reads it
```

For an agent not on the list, [skills.sh](https://skills.sh) reads this repo too:

```bash
npx skills@latest add cavallinilorenzo/agentic-engineering -a <agent>
```

</details>

Without prompts, for example in a script:

```bash
npx agentic-engineering@latest --global --all                       # everything, global, agents of the last install
npx agentic-engineering@latest --agent=claude-code,codex,cursor --yes # these agents, all skills, no prompts
npx agentic-engineering@latest --project --skills=spec,tdd          # only these, only in the repo
npx agentic-engineering@latest --copy                               # real copies instead of links
npx agentic-engineering@latest --dry-run                            # show what would change, touch nothing
```

`--agent` and `--skills` give the complete list: links and skills the installer previously put in the same scope that are not in the list are removed. Without `--agent`, it reuses the agents of the last install, or Claude Code the first time. Use `--copy` on a file system without links, or for an agent that does not follow them.

If a name is already taken, the old item is moved to `backups/agentic-engineering-<date>/` next to it, for example inside `~/.claude`.

To try an unreleased branch, use GitHub directly:

```bash
npx github:cavallinilorenzo/agentic-engineering
```

#### What depends on Claude Code

The skills are plain `SKILL.md` folders, the [Agent Skills](https://agentskills.io) format, so they load in any agent above. Some parts are Claude Code's:

- **`reviewer` and `verifier` subagents:** Claude Code's format, so they are installed only with Claude Code (the plugin carries them too). Without subagents, `judge` reviews one axis at a time and the skills run verification in the same session.
- **Model per subagent:** the skills name tiers (_mid-tier_, _top-tier_) with the Claude Code value in brackets. An agent that cannot pick a model per subagent runs everything on the session's model.
- **Worktree cleanup hook:** it lives in `~/.claude/settings.json`, so the session-start run is Claude Code only. Other agents get the same cleanup when a skill starts.
- **`disable-model-invocation`:** agents that ignore it may also start commands such as `/ship` on their own.

### 2. Retire replaced skills (optional)

```bash
npx agentic-engineering@latest --retire
```

Moves to the backup the old skills that this set replaces, such as `wayfinder`, `to-spec`, `implement`, `pr`, `code-review` and `impeccable`, together with their agents, from `~/.claude`. The exact list is at the top of `cli/cli.mjs`.

These things must be done by hand:

- **Impeccable hooks:** if you had them, remove the entries that name it from `SessionStart`, `PostToolUse` and `Stop` in `~/.claude/settings.json`.
- **Old copies in `~/.agents/skills`:** the installer leaves alone what it did not create there. Remove old skills with the names it replaces, otherwise agents that read the folder get duplicate names.

### 3. Enable automatic worktree cleanup

The installation copies the script to `~/.agents/agentic-engineering/clean-worktrees.sh` (the skills run it from there) and, for Claude Code, to `~/.claude/agentic-engineering/clean-worktrees.sh`. For the session-start run, add this to `~/.claude/settings.json`, with your own username:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup",
        "hooks": [
          {
            "type": "command",
            "command": "/Users/YOUR_USER/.claude/agentic-engineering/clean-worktrees.sh --all /Users/YOUR_USER/Developer",
            "async": true
          }
        ]
      }
    ]
  }
}
```

Details in [Branches, worktrees and cleanup](#branches-worktrees-and-cleanup).

### 4. Prepare each repo

Inside each repo you want to work in, once:

```
/setup
```

### Update and uninstall

```bash
npx agentic-engineering@latest                       # update: rerun the installation
npx agentic-engineering@latest uninstall --global    # removes only what it installed under ~, for every agent
npx agentic-engineering@latest uninstall --project   # same, inside the current repo
```

Each scope records what it installed in its own `.agents/agentic-engineering.json`, so global and repo are updated and removed separately. An install made by version 0.5 or earlier is taken over on the first run, without backups.

An update overwrites the copies it installed, so manual edits to those skills are lost. To change them, work in the repo.

### For people developing the skills

When you clone the repo, `./scripts/install.sh --apply` creates symlinks instead of copies, so changes show up immediately. It covers Claude Code only. Do not mix the two methods on the same `~/.claude`.

### Optional

For animations, `/ui` uses Emil Kowalski's skill if it finds it:

```bash
npx skills add emilkowalski/skills --skill emil-design-eng
```

## All commands

| Phase | Command | When you use it |
|---|---|---|
| **Define** | `/fog` | Total fog: work too big or confusing for one session |
| | `/grill` | You know little: an interview clarifies it |
| | `/spec` | You know what you want: fixes the what and why |
| **Slice** | `/slice` | Decides how, in what order and at what risk |
| **Build** | `/build` | One ticket, test-first, in a worktree |
| | `/swarm` | All the tickets of a spec, in dependency order |
| | `/fix` | Something is broken or slow |
| | `/ui` | A screen, a redesign or a polish pass |
| **Verify** | `/verify` | Proves it works. Starts on its own after `/build` and `/fix` |
| **Review** | `/judge` | Independent judgement. Starts on its own inside `/ship` |
| | `/explain` | Helps you understand a PR, yours or someone else's |
| **Ship** | `/ship` | Checks everything and opens the PR |
| | `/release` | Delivers a version to people |
| **Repo** | `/setup` | Prepares a repo, once |
| **Context** | `/handoff` | The work moves to another tool, folder or person |
| **Help** | `/ask` | You do not know what comes next |

These are called by the other commands. You can type them, but usually there is no need:

| Skill | What it does | Used by |
|---|---|---|
| `tdd` | Red → green test cycle at the agreed seams | `/build`, `/swarm` |
| `risk` | Risk levels and certainty ladder | `/slice`, `/verify`, `/judge`, `/explain` |
| `research` | A background agent looks up facts in primary sources and saves them with citations | `/slice`, `/fog` |
| `prototype` | Throwaway code to answer a question about logic or looks | `/slice`, `/fog`, `/ui` |
| `domain-modeling` | Keeps the glossary and ADRs up to date | `/slice`, `/fog` |
| `codebase-design` | Vocabulary for designing deep modules | `/slice`, `tdd` |
| `writing-for-agents` | Rules for writing documents for agents | Whoever edits these skills |

Stack skills, for one kind of project. They load on their own when the work touches that stack, and the commands call them in a repo that uses it:

| Skill | What it does | Used by |
|---|---|---|
| `gpui-kit` | Builds Rust desktop apps with [GPUI Kit](https://github.com/longbridge/gpui-kit): component catalogue, GPUI mechanics, Coding Guides, app driver for screenshots | `/build`, `/swarm`, `/fix`, `/ui`, `/judge` in a repo with `gpui-kit` or `gpui-component` in `Cargo.toml` |
| `gpui-kit-design-guides` | GPUI Kit Design Guides: layout, spacing, colour, states, overlays, copy | `/build` and `/judge` for visible changes, `/ui` |

They are copied unchanged from GPUI Kit, under Apache-2.0: see [NOTICE.md](NOTICE.md).

## What to do in each situation

### Starting work

| Situation | What you do |
|---|---|
| Repo never prepared | `/setup` |
| I have an idea but do not even know if it makes sense | `/fog` if it is huge, otherwise `/grill` |
| I know what I want, but it is a feature with several parts | `/spec` → `/slice` → `/build` for each ticket |
| I know exactly what to do and it is small | `/build` and describe the work |
| I change one line of text or documentation | `/build`: the risk is low and the checks are minimal |
| I do not know if something is technically feasible | `research` starts during `/slice`, or ask for it yourself |
| I do not know how it should look or behave | `prototype` starts during `/slice`, or ask for it yourself |
| I already have a ready issue | `/build #123`, or `/slice #123` if a plan is needed |

### Building

| Situation | What you do |
|---|---|
| One ticket at a time | A new session per ticket: `/build #123`, then `/ship` |
| Several tickets with shared parts | One at a time, in dependency order |
| All the tickets of the spec in one go, even with dependencies | `/swarm #spec` |
| I want to launch several agents by hand | One session per ticket: each creates its own worktree |
| Two tickets would touch the same files | Not in parallel: make one block the other |
| The work grows beyond a reviewable PR | `/build` stops and proposes splitting it |
| Big rename or refactor across the whole codebase | `/slice`: sequences it as expand, migrate in blocks, contract |

### Fixing

| Situation | What you do |
|---|---|
| Any bug | `/fix` and describe the symptom |
| Bug that shows up sometimes | `/fix`: raises the reproduction rate until it can be analysed |
| Cannot be reproduced | `/fix` stops and asks you for access or redacted data, without guessing |
| Performance regression | `/fix`: measures first, then fixes |
| Production emergency | `/fix` on a `fix/...` branch, then `/ship`, then `/release` with a rollback plan |
| Verification fails after `/build` | The agent fixes and reverifies; the PR is not opened until it passes |

### Interfaces

| Situation | What you do |
|---|---|
| New screen | `/ui`: asks you for 1-3 real references, writes the direction, builds and looks at the result |
| Several possible directions | `/ui` creates variants with `prototype` and you choose by looking at them |
| Polish something that already exists | `/ui` and name the screen |
| Repo without `DESIGN.md` | `/ui` derives it from the code and writes it |
| macOS or SwiftUI app | `/ui`: the audit uses Apple's guidelines instead of the web ones |
| GPUI Kit desktop app (Rust) | `/ui`: follows the GPUI Kit Design Guides, takes light and dark screenshots with the app driver and audits against their checklist |

### Opening and understanding a PR

| Situation | What you do |
|---|---|
| Work finished | `/ship #123` from any folder, even the main checkout: it finds the branch and its worktree. Then `/explain` in a clean session |
| I have not read my PR's diff | `/explain`: it is the check designed for this |
| Someone else's PR | `/explain 123`: an explanation and a review draft, which only you publish |
| High-risk PR | `/explain` points out up to 3 critical spots to read with it |
| The receipt is for an old commit | `/ship` rejects it and reruns verification; `/explain` flags it as stale |
| PR with several themes together | `/ship` blocks it: unrelated themes go on another branch |
| Review comments to address | Reopen the session on the branch, fix, `/ship` reverifies |
| Red CI after opening | `/ship` watches the checks and fixes what the branch broke; the rest it reports with the job link |
| I only want an opinion on a branch | `/judge` |

### After the merge

| Situation | What you do |
|---|---|
| PR merged | Nothing: at the next `/build`, `/fix`, `/ship` or Claude Code session the worktree and the local branch disappear |
| I want to clean up right now | `./scripts/clean-worktrees.sh` in the repo |
| I want to see what would be removed | `./scripts/clean-worktrees.sh --dry-run --all ~/Developer` |
| A worktree is not removed | Look at the log: `~/.local/state/agentic-engineering/clean-worktrees.log` |
| PR closed without merge | The worktree stays: you decide |
| Releasing a version | `/release`: go/no-go, rollback plan, and it starts only with your approval |

### Context, limits and maintenance

| Situation | What you do |
|---|---|
| End of a phase: continue or clean up? | `/ask`, which uses the rules in `PHASE-BOUNDARIES.md` |
| The session is long, work not finished | `/compact` at a phase boundary |
| Work finished, moving to an unrelated one | `/clear` |
| I ran out of Claude plan limits | `/handoff`, then restart with OpenCode Go, only on non-sensitive repos |
| Handing the work to a colleague | `/handoff` |
| Repo with client data | In `/setup` flag `sensitive: yes`: no models from other providers |
| A skill does not do what it should | Edit the skill in this repo with `writing-for-agents` |

## The flow, phase by phase

### 1. Define: what and why

Choose based on how much you already know:

- **`/fog`** is for work too big for one session. It creates a **map** of decision tickets on the tracker and resolves one per session, until the path is clear. It produces decisions, not code. Some tickets it resolves with `research` or `prototype`, others with an interview. At the end you move on to `/spec`.
- **`/grill`** is a round-based interview: for each question it gives you a recommendation, and you answer only where you disagree. The agent looks up the facts, the decisions stay yours.
- **`/spec`** summarises the conversation into an issue: problem, solution, user stories, externally verifiable **acceptance criteria**, out of scope. It does not contain how to build it.

You can skip this phase when the work is small and clear.

### 2. Slice: how and in what order

**`/slice`** does not write code. It fixes the decisions on data, modules and seams, assigns the risk, orders the dependencies and splits the work into **vertical slices**: each slice is a complete path, demonstrable on its own, as big as one session and one PR. Then it shows you everything and waits for your approval.

With a single slice the plan is a comment on the issue. With several slices it creates one ticket for each, with the tracker's native blocking links.

### Issue statuses

Where the tracker has them, the skills keep the stage of each issue current: **Backlog** after `/spec`, **Todo** once sliced or ready to build, **In progress** when claimed, **In review** with an open PR or once landed on a `/swarm` branch, **Done** on merge, **Not planned** when ruled out. Labels say who can take it (`ready-for-agent`, `ready-for-human`) and what it lacks (`needs-info`). On GitHub this uses [issue statuses](https://docs.github.com/en/issues/tracking-your-work-with-issues/learning-about-issues/about-issue-statuses), in public preview; a repo set up before this needs `/setup` again.

### 3. Build

- **`/build`** works on one ticket: assigns it to you, marks it In progress, creates the worktree, writes the test first, implements, commits and launches the `verifier`.
- **`/swarm`** runs all the tickets of the spec following the blocks: independent ones in parallel, the others as soon as they are unblocked. One mid-tier subagent per ticket (Sonnet in Claude Code), each in its own worktree, towards a single integration branch and a single PR. It assigns the spec and its tickets to you first, and moves each ticket to In review once it is merged into the integration branch; spec and tickets close when the PR merges. One verification at the end, and review in `/ship`.
- **`/fix`** first creates a command that "goes red" on that bug, then minimises, forms hypotheses, finds the root cause, writes the regression test and verifies.
- **`/ui`** builds with a budgeted visual loop ([details](#interfaces)).

### 4. Verify: the proof

**`/verify`** starts on its own. It runs the fast checks and the tests of the touched code on the exact commit (the full suite runs in CI), really uses the feature and writes the [receipt](#the-verification-receipt). A test that fails once and passes alone is recorded as a flake, not chased. If something is wrong, the receipt is not written as valid.

### 5. Review: judgement and understanding

They are two different things:

- **`/judge`** gives an independent judgement, with agents that did not write the code. It checks the standards, the spec and, at high risk, the blast radius. It starts on its own inside `/ship`.
- **`/explain`** helps you understand. It is the check that replaces reading the whole diff: every claim is tied to a `file:line` or to a command that was run, and it says what is not verified.

**The limit:** an agent can explain something wrong very well. That is why, at high risk, it asks you to read up to 3 critical spots.

### 6. Ship: delivering

- **`/ship`** checks the branch, single theme, size, receipt and review, then opens the PR in the [standard format](#pull-request-standards) and stays until CI is green. You do the merge.
- **`/release`** delivers a version: lists the changes, checks it is ready, writes the rollback plan and starts only with your approval. It also starts on its own when you ask to release, publish or tag a version.

## Risk levels

Risk depends on what the change touches and how reversible it is, not on how many lines it changes. The highest level wins. When in doubt it is **high**.

| Level | Examples | Verification | Review |
|---|---|---|---|
| **Low** | Docs, copy, tests, styling without logic | Commands and a short receipt | CI only |
| **Medium** | Product logic, UI with state, dependencies | + real behaviour | `/judge` (standards + spec) and `/explain` |
| **High** | Money, client or personal data, migrations, auth, secrets, CI/release, public APIs, deletions, one-way doors | + proof in the app on the critical path | `/judge` with blast radius and `/explain` with critical spots |

- Each repo has a **minimum** in `docs/agents/engineering.md`. For client repos the minimum is medium.
- The agent can raise the level, only you can lower it.
- A **one-way door** cannot be undone at low cost: destructive migration, published version, sent message.

### Certainty ladder

For every claim that something works, or is safe:

1. **Stated:** I asserted it. On its own it is worth nothing.
2. **Pointed to:** there is a real `file:line`.
3. **Traced:** I followed the negative case and it cannot happen.
4. **Executed:** a script or a test on the real code.
5. **Reproduced:** I saw it in the running app.

Medium risk requires level 4 on the changed behaviour, high risk level 5 on the critical path. What stays below goes under **Not verified**.

## The verification receipt

It lives outside the diff, in `$(git rev-parse --git-path verification-receipt.md)`, and is bound to a commit:

```markdown
Commit: 3f2a9c1e...
Risk: medium (changes the total calculation)

## Commands
- `npm test`: exit 0, 538 passed

## Behaviour
- The total updates: proven in the browser on fake data (certainty 5)

## Not verified
- PDF export: not touched and not proven

## Screenshots
- desktop: /path/desktop.png
```

**The receipt expires with every commit.** `/ship` accepts it only if `Commit:` matches `HEAD`, so an old verification cannot cover new code. Reverifying after a small fix covers only the delta: criteria the new commits leave untouched are carried from the earlier receipt and marked so.

## Pull request standards

**Title:** Conventional Commits in English, at most 72 characters, for example `feat(budget): keep limits from the current month onward`. Domain terms stay in the language of the glossary.

**Branch:** `type/topic`, with type `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `perf` or `ci`.

**Rules:** one theme per PR, no line limit, `Closes #n` when the work comes from an issue.

**Body:**

```markdown
Closes #123

## Why
The problem and the approach, in 1-3 sentences.

## What changed
1-3 points, with a small diagram if it helps.

## Scope
What it includes and what it leaves out.

## Risk
**Level:** medium (reason)
**Door:** two-way
**Blast radius:** who or what it touches, and why it is safe or risky.

## Verification
**Commit:** `full sha`
- `command`: outcome
- criterion: observed behaviour (certainty 4)

**Not verified:** list, or None

## Screenshots
Before and after, only if the UI changes.
```

**Screenshots:** GitHub has no public API for attaching images, so `/ship` gives you the local paths and you drag them into the PR. It creates no release, tag or branch to host them. They show **always and only fake data**: in a public repo an image exposes data just like code does.

An image costs about 1,500-2,700 tokens only when the model opens it. Saving and attaching it is free.

## Branches, worktrees and cleanup

They are two different things and you need both:

- A **branch** is a line of history.
- A **worktree** is the folder in which that branch is open.

A folder holds only one branch open at a time. With two agents in the same folder, the second would change files under the first one's feet. Since I often launch several agents together, **every change to a file works in its own worktree**, docs and ADRs included, in `.agents/worktrees/<topic>`: a plain folder, so Claude Code, Codex, Antigravity and any other agent can open it. The branch is born with the worktree and stays local until `/ship` pushes it and opens the PR. The PR closes the circle: after the merge, the cleaner removes the worktree and the local branch (GitHub deletes the remote one).

Cost: each worktree is a new folder, to be prepared with dependencies and `.env`. The `setup` line in `docs/agents/engineering.md` tells the agent how. In a Rust project the build also starts from scratch.

### Automatic cleanup

`clean-worktrees.sh` runs at the start of `/build`, `/fix` and `/ship` in any agent, and in Claude Code also at every session start ([how to enable it](#3-enable-automatic-worktree-cleanup)); the hook checks all the repos in the given folder. It removes the worktree and the local branch only if **all** these conditions are true:

| Check | Why |
|---|---|
| It lives in `.agents/worktrees/` or `.claude/worktrees/` | Does not touch worktrees created elsewhere by hand |
| Its PR is merged **at that exact commit** | A commit made after the merge must not be lost |
| No changes, not even untracked files | Uncommitted work stays |
| It is not locked (`git worktree lock`) | Respects an explicit lock |
| No process is working inside it | Does not delete the folder under an active agent |

**When in doubt it stays.** If GitHub does not answer, if the PR is only closed or if `gh` is missing, the worktree is not touched. Ignored files, like `node_modules`, do not block removal.

A local branch **without** a worktree goes too, when its PR is merged into the default branch at the branch tip, or when it was pushed, its remote branch is gone and its tip is inside the default branch. A branch that was never pushed and has no merged PR stays. Only repos that have a `.agents/worktrees` or `.claude/worktrees` folder are touched.
The `pr-<number>` review worktrees, created by `/explain`, disappear when the PR is merged or closed, unless they contain commits foreign to the PR.

Also enable deletion of the remote branch on merge in GitHub. `/setup` suggests it.

## Skills, sessions and subagents

| | What it is | Context | Good for |
|---|---|---|---|
| **Skill** | Instructions loaded where you work | The current thread | A method to follow |
| **New session** | You with a clean agent | Empty, but you can converse | One ticket |
| **Subagent** | Another worker with a specific task | Empty, only the result comes back to you | Side work |

They are not alternatives: a subagent can load a skill. **For a ticket, the normal choice is a new session with `/build`.**

Use a subagent in four cases:

1. The work would fill the main context: searches, logs, verbose tests.
2. You want a judgement independent from whoever wrote the code.
3. You have truly independent tasks to run in parallel.
4. You want to limit permissions, for example read-only.

Stay in the main session when you need back-and-forth, the steps are sequential or the change is small. Subagents do not save tokens overall, they only protect the main context, and they consume the same plan limits.

This repo defines only two agents:

- **`reviewer`:** reads a diff on a single axis, changing nothing. `/judge` launches it.
- **`verifier`:** runs `/verify` and returns only the outcome, keeping logs and screenshots out of the conversation. `/build`, `/fix`, `/swarm` and `/ship` launch it.

## Models and costs

| Work | Model | Why |
|---|---|---|
| `/fog`, `/slice`, `/judge` at high risk, direction in `/ui` | Opus 5.5 | A mistake costs more here |
| `/build`, `/fix`, `/ship`, `reviewer`, `verifier` | Sonnet 5.5 | Handles most of the work and costs less |
| Simple, repetitive tasks | Haiku 5.5 | The cheapest |
| Second opinion and low-risk work, on non-sensitive repos | OpenCode Go | A different model finds different mistakes |

- Switch with `/model` depending on the phase.
- **Sensitive repos** (client, financial, personal data): stay on Claude models. In `engineering.md` write `sensitive: yes`.
- The second opinion is enabled with the `second_opinion` line of `engineering.md`.
- The habits that save the most: one session per ticket, `/clear` between unrelated jobs, few parallel sessions.

## Interfaces

**No skill guarantees a beautiful UI.** The result depends a lot on the direction and the references you choose. `/ui` helps you get there spending little:

1. **Base:** reads `DESIGN.md` and reuses existing tokens and components.
2. **References:** asks you for 1-3 real examples you like.
3. **Direction:** a brief under 150 words, with choices that come from the subject, not from generic defaults.
4. **Construction:** Opus decides and judges, a Sonnet subagent implements, including empty, loading and error states.
5. **Visual loop:** desktop and mobile screenshots with Playwright CLI on fake data, **at most 3 rounds per screen**, then it stops and asks you. For GPUI Kit, light and dark screenshots with the app driver.
6. **Audit:** Vercel's [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) in a subagent, only on the touched files. For SwiftUI, Apple's guidelines. For GPUI Kit, the Design review checklist of `gpui-kit-design-guides`.
7. **Animations:** Emil Kowalski's skill, only when needed.

Images cost about 3-5k tokens per round, that is 10-16k per screen: an estimate to be measured. The biggest saving comes from not redoing work because of a vague brief.

## How the repo is laid out

```
skills/<name>/SKILL.md    one folder per skill
agents/                   reviewer and verifier
cli/cli.mjs               installer for npx (copies into .agents/skills, links for each agent)
.claude-plugin/           plugin manifest for Claude Code, Codex and GitHub Copilot
scripts/install.sh        symlink installer, for people developing
scripts/clean-worktrees.sh  worktree cleanup after merge
tests/                    checks on skills, installation and cleanup
NOTICE.md                 origin and licence of every skill
.github/                  CI, release workflow, issue and PR templates
```

**Where each skill comes from:** [NOTICE.md](NOTICE.md) states for each one whether it is copied, reworked or new, with commit and licence.

In short: the base is [Matt Pocock](https://github.com/mattpocock/skills), the six-phase cycle comes from [Addy Osmani](https://github.com/addyosmani/agent-skills), some ideas from [pstack](https://github.com/cursor/plugins/tree/main/pstack), the UI guidelines from [Vercel](https://github.com/vercel-labs/web-interface-guidelines), the GPUI skills from [GPUI Kit](https://github.com/longbridge/gpui-kit).

**Editing the skills:** run `npm test` before every commit. It checks names, cross-references, citations and the dangerous cleanup cases.

**Updating from the sources:** compare the source with the commit in `NOTICE.md`, bring over what is needed and update the commit. There is no automatic sync, by choice.

## Updating and releasing

Update your installed copy by running the installer again: `npx agentic-engineering@latest`.

`main` is protected: every change goes through a pull request with passing checks (ShellCheck, tests, a real install from the packed tarball, secret scan), and merged branches are deleted. Merging a PR that bumps the version in `package.json` publishes it to npm with provenance and creates the GitHub release. Details in [CONTRIBUTING.md](CONTRIBUTING.md).

## What still needs testing

The deterministic parts have tests: installation, worktree cleanup, skill structure. The rest must be tried on real work:

| To test | Risk |
|---|---|
| The full flow, from `/spec` to `/explain` | Never run end to end |
| `/slice` and `/verify` replacing Claude Code's same-named commands | Documented for the local terminal, not for other surfaces |
| `/ship` watching CI and fixing red checks | Not yet run on a real PR |
| The `/ui` budget | Tokens are an estimate |
| `second_opinion` with OpenCode Go | The exact command is still to be defined |
| Subagents on OpenCode | The skills work, but `reviewer` and `verifier` use the Claude Code format |
| Plugin from GitHub on Claude Code, Copilot and VS Code | `claude plugin validate` passes and Codex installs it from a local checkout; installing from GitHub has not been run |
| `gemini skills install --path skills` | Not yet run |
| npx install for agents other than Claude Code | Folders taken from skills.sh's table: the tests check the files land there, not that each agent loads them |
| GPUI Kit skills inside `/build` and `/ui` | Not yet run on a real GPUI Kit app |
