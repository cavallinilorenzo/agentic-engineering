---
name: build
description: "Implement one ticket or small spec test-first in its own worktree, then verify it."
disable-model-invocation: true
---

# Build

One ticket, one worktree, one branch, one PR. Start from a fresh session: the ticket holds the context.

Talk to the user in their language. Commits, PR text, issue text and code stay in English.

## Steps

1. **Load the work, and check it may start.** If the user passed a reference, fetch it with its comments, labels, assignee, status and blocking links, and state its title. Otherwise use the conversation. Stop **now**, before any worktree, if a comment or label says the ticket is not approved, on hold, blocked or waiting for a decision, if a blocker is still open, if it is closed, In review, or has a comment saying it already landed on a branch, or if it is assigned to someone other than the user. Quote the line, give one recommendation, and wait. A ticket that passes this check is not questioned again later.
   Then **claim** it: assign it to the user on the tracker (`@me`) and mark it **In progress**, as the tracker doc's **Claim** says, before any worktree. An unassigned ticket looks free, and someone else builds and merges it while you work. A tracker doc with no **Status** section has no statuses: skip status steps.
2. **Enter a worktree.** Every change to a file of the repo starts here, docs and ADRs included; other skills point to this step. You are in one when `git rev-parse --git-dir` differs from `git rev-parse --git-common-dir`. Otherwise, when `~/.agents/agentic-engineering/clean-worktrees.sh` exists, run it first: which removes the worktrees and branches of merged PRs, then create the worktree with plain git, in the folder every agent reads:
   ```bash
   git fetch origin
   git worktree add -b <type>/<topic> .agents/worktrees/<topic> origin/<default-branch>
   ```
   The branch is local until `/ship` pushes it. Use a harness's own worktree tool only for a subagent it isolates itself.
   Then work from that folder and **start it warm**: when the main checkout (`git worktree list | head -1`) has a build cache this folder lacks, `target/` in a Rust repo, clone it copy-on-write before the first build, then touch every tracked file so the repo's own code rebuilds and only dependencies are reused:
   ```bash
   cp -c -R <main>/target target                  # macOS; Linux: cp -R -p --reflink=always
   git ls-files -z | xargs -0 touch
   ```
   A cold Rust build costs minutes, a clone seconds. If the clone fails, delete the partial `target/` and build cold. Every fresh folder that compiles starts this way: a worktree, a scratch copy, a checkout of the base commit.
   Then run the `setup` line of `docs/agents/engineering.md` to prepare dependencies. `<type>` is `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `perf` or `ci`. When the work comes from an issue, `<topic>` starts with its number (`feat/123-model-picker`, in `.agents/worktrees/123-model-picker`): that number is how `/ship #123` finds the branch from any folder.
3. **Build test-first.** Call the Skill tool with `tdd`, using the seams the plan agreed. Typecheck and run single test files as you go. Run the full test suite once at the end: it is the only local run, since the verifier runs the fast checks and CI runs the suite again on the PR. The recipe's `full` check stays CI's. For interface work, use the `ui` skill.
   In a **GPUI Kit repo** (`gpui-kit` or `gpui-component` in `Cargo.toml`), call the Skill tool with `gpui-kit` before writing code and apply its Coding Guides; for a visible change, also call it with `gpui-kit-design-guides`.
4. **Record docs.** If the ticket has `## Docs to record`, write that ADR and glossary text into the repo in this branch.
5. **Commit** small logical steps with Conventional Commit messages in English.
6. **Verify.** Dispatch the `verifier` agent. On failure, fix and dispatch it again.

Done when the receipt's `Commit:` line equals `HEAD`, every acceptance criterion is observed or listed under **Not verified**, and the worktree is clean. Finish by telling the user the next step: `/ship`.

Keep going on your own between steps: wait for the verifier without narrating the wait, and ask the user only when something cannot be decided from the ticket, the repo or the skills. If the work grows past one reviewable PR, say so in one line and carry on; the user decides how to split.
