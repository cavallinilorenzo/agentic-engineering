#!/usr/bin/env bash
# cli/cli.mjs (the npx installer) against a throwaway HOME.
set -u
ROOT="$(pwd -P)"
T="$(mktemp -d)" || exit 1
T="$(cd "$T" && pwd -P)"
trap 'case "$T" in */tmp.*|/tmp/*|/var/folders/*|/private/var/folders/*) rm -rf "$T" ;; esac' EXIT
fail=0
check() { if eval "$2"; then :; else echo "FAIL: $1"; fail=1; fi; }
run() { HOME="$T/home" node "$ROOT/cli/cli.mjs" "$@" >"$T/out" 2>&1; }
# shellcheck disable=SC2034  # read by the check strings below, which are eval'd
H="$T/home/.claude"
# shellcheck disable=SC2034
A="$T/home/.agents"
# The path a link resolves to, or nothing.
target() { [ -L "$1" ] && (cd "$(dirname "$1")" && cd "$(readlink "$1")" 2>/dev/null && pwd -P); }

if ! command -v node >/dev/null; then echo "skip: cli (no node)"; exit 0; fi

mkdir -p "$H/skills/grill" "$H/skills/wayfinder" "$H/agents" "$H/skills/mine"
echo mine >"$H/skills/grill/SKILL.md"
echo keep >"$H/agents/code-reviewer.md"
ln -s /nonexistent "$H/skills/tdd"

run --dry-run
check "dry run copies nothing" '[ ! -e "$A/skills/spec" ] && [ ! -e "$H/skills/spec" ] && [ ! -e "$A/agentic-engineering.json" ]'
check "dry run keeps existing" 'grep -q mine "$H/skills/grill/SKILL.md"'

run
check "copies a skill to the shared folder" '[ -f "$A/skills/spec/SKILL.md" ] && [ ! -L "$A/skills/spec" ]'
check "links it for Claude Code" '[ "$(target "$H/skills/spec")" = "$A/skills/spec" ]'
check "links relatively" 'case "$(readlink "$H/skills/spec")" in /*) false ;; esac'
check "copies a nested skill file" '[ -f "$H/skills/fix/scripts/hitl-loop.template.sh" ]'
check "copies an agent" '[ -f "$H/agents/reviewer.md" ]'
check "copies the worktree script" '[ -f "$H/agentic-engineering/clean-worktrees.sh" ]'
check "copies it where any agent finds it" '[ -f "$A/agentic-engineering/clean-worktrees.sh" ]'
check "backs up a colliding dir" 'grep -q mine "$H"/backups/*/skills/grill/SKILL.md'
check "replaces a dangling link" '[ -f "$H/skills/tdd/SKILL.md" ]'
check "leaves legacy alone without --retire" '[ -d "$H/skills/wayfinder" ]'
check "writes the manifest" 'grep -q "\"spec\"" "$A/agentic-engineering.json" && grep -q "\"claude-code\"" "$A/agentic-engineering.json"'

run
check "second run does not back up again" '! grep -q "^moved" "$T/out"'

sleep 1
run --retire
check "retire moves legacy skill" '[ ! -e "$H/skills/wayfinder" ]'
check "retire moves legacy agent" '[ ! -e "$H/agents/code-reviewer.md" ]'
check "retire keeps a backup" 'ls "$H"/backups/*/agents/code-reviewer.md >/dev/null 2>&1'

run --agent=claude-code,cursor
check "links for a second agent" '[ "$(target "$T/home/.cursor/skills/spec")" = "$A/skills/spec" ]'
run
check "rerun keeps the agents of the last install" '[ -L "$T/home/.cursor/skills/spec" ]'
run --agent=claude-code
check "an agent dropped loses its links" '[ ! -e "$T/home/.cursor/skills/spec" ] && [ -L "$H/skills/spec" ]'

run uninstall
check "uninstall removes ours" '[ ! -e "$A/skills/spec" ] && [ ! -e "$H/skills/spec" ] && [ ! -e "$H/agents/reviewer.md" ] && [ ! -e "$A/agentic-engineering.json" ]'
check "uninstall removes the worktree script" '[ ! -e "$H/agentic-engineering" ]'
check "uninstall keeps the rest" '[ -d "$H/skills/mine" ]'

check "unknown flag fails" '! HOME="$T/home" node "$ROOT/cli/cli.mjs" --bogus >/dev/null 2>&1'
check "global and project together fail" '! HOME="$T/home" node "$ROOT/cli/cli.mjs" --global --project >/dev/null 2>&1'
check "unknown skill fails" '! HOME="$T/home" node "$ROOT/cli/cli.mjs" --skills=nope >/dev/null 2>&1'
check "unknown agent fails" '! HOME="$T/home" node "$ROOT/cli/cli.mjs" --agent=nope >/dev/null 2>&1'
check "agents lists the agents" 'HOME="$T/home" node "$ROOT/cli/cli.mjs" agents | grep -q "^codex "'

# An install made by 0.5 (copies in ~/.claude, manifest there) is taken over without backups.
mkdir -p "$T/old/.claude/skills/spec" "$T/old/.claude/agents" "$T/old/.claude/agentic-engineering"
echo old >"$T/old/.claude/skills/spec/SKILL.md"
echo old >"$T/old/.claude/agents/reviewer.md"
printf '{"version":"0.5.0","skills":["spec","gone"],"agents":["reviewer.md"]}\n' >"$T/old/.claude/agentic-engineering.json"
mkdir -p "$T/old/.claude/skills/gone"
HOME="$T/old" node "$ROOT/cli/cli.mjs" --yes >"$T/out" 2>&1
check "legacy: replaces its copy with a link, no backup" '[ -L "$T/old/.claude/skills/spec" ] && [ ! -e "$T/old/.claude/backups" ]'
check "legacy: removes a skill no longer shipped" '[ ! -e "$T/old/.claude/skills/gone" ]'
check "legacy: drops the old manifest" '[ ! -e "$T/old/.claude/agentic-engineering.json" ] && [ -f "$T/old/.agents/agentic-engineering.json" ]'

# Agents that read the shared folder get nothing else; --copy gives real folders.
HOME="$T/h2" node "$ROOT/cli/cli.mjs" --agent=codex,opencode,cursor --copy >"$T/out" 2>&1
check "shared-folder agents need no link" '[ -f "$T/h2/.agents/skills/spec/SKILL.md" ] && [ ! -e "$T/h2/.claude" ] && [ ! -e "$T/h2/.codex" ]'
check "--copy copies instead of linking" '[ -f "$T/h2/.cursor/skills/spec/SKILL.md" ] && [ ! -L "$T/h2/.cursor/skills/spec" ]'
check "no subagents without Claude Code" '[ ! -e "$T/h2/.claude/agents" ]'

HOME="$T/h3" node "$ROOT/cli/cli.mjs" --agent=universal >"$T/out" 2>&1
check "universal writes only the shared folder" '[ -f "$T/h3/.agents/skills/spec/SKILL.md" ] && [ ! -e "$T/h3/.claude" ]'
HOME="$T/h3" node "$ROOT/cli/cli.mjs" --yes >"$T/out" 2>&1
check "universal is kept on a rerun" '[ ! -e "$T/h3/.claude" ]'

# Project scope: only the chosen skills, only inside the repo, global untouched.
mkdir -p "$T/proj"
prun() { (cd "$T/proj" && HOME="$T/home" node "$ROOT/cli/cli.mjs" "$@") >"$T/out" 2>&1; }
prun --project --skills=spec,tdd
# shellcheck disable=SC2034
P="$T/proj"
check "project copies the chosen skills" '[ -f "$P/.agents/skills/spec/SKILL.md" ] && [ -f "$P/.claude/skills/tdd/SKILL.md" ]'
check "project skips the others" '[ ! -e "$P/.agents/skills/ship" ]'
check "project links relatively" '[ "$(readlink "$P/.claude/skills/spec")" = "../../.agents/skills/spec" ]'
check "project installs the agents" '[ -f "$P/.claude/agents/reviewer.md" ]'
check "project has no worktree script" '[ ! -e "$P/.claude/agentic-engineering" ]'
check "project writes its own manifest" 'grep -q "\"tdd\"" "$P/.agents/agentic-engineering.json"'
check "project leaves global alone" '[ ! -e "$A/skills/spec" ] && [ ! -e "$H/skills/spec" ]'
prun --project --skills=spec
check "narrowing removes the skill dropped" '[ ! -e "$P/.agents/skills/tdd" ] && [ ! -e "$P/.claude/skills/tdd" ] && [ -f "$P/.claude/skills/spec/SKILL.md" ]'
prun uninstall --project
check "project uninstall removes ours" '[ ! -e "$P/.agents/skills/spec" ] && [ ! -e "$P/.claude/skills/spec" ] && [ ! -e "$P/.agents/agentic-engineering.json" ]'

# Antigravity, also through the old --tool flag.
# shellcheck disable=SC2034
G="$T/home/.gemini/config"
run --tool=antigravity --global
check "antigravity links into its folder" '[ -f "$G/skills/spec/SKILL.md" ] && [ -L "$G/skills/spec" ]'
check "antigravity installs no agents" '[ ! -e "$G/agents" ] && [ ! -e "$H/agents/reviewer.md" ]'
check "antigravity leaves Claude Code alone" '[ ! -e "$H/skills/spec" ]'
run uninstall --global
check "antigravity uninstall removes ours" '[ ! -e "$G/skills/spec" ] && [ ! -e "$A/skills/spec" ]'
prun --tool=antigravity --project --skills=spec
check "antigravity project reads .agents" '[ -f "$P/.agents/skills/spec/SKILL.md" ] && [ ! -e "$P/.claude/skills/spec" ]'
prun uninstall --project
check "antigravity project uninstall removes ours" '[ ! -e "$P/.agents/skills/spec" ]'

# The legacy lists live in two places; they must match.
for var in LEGACY_SKILLS LEGACY_AGENTS; do
  sh_list="$(grep "^$var=" "$ROOT/scripts/install.sh" | sed 's/^[A-Z_]*="//; s/"$//')"
  js_list="$(grep "^export const $var" "$ROOT/cli/cli.mjs" | sed 's/.*= "//; s/".*//')"
  if [ "$sh_list" = "$js_list" ]; then :; else echo "FAIL: $var matches install.sh"; fail=1; fi
done

[ "$fail" = 0 ] && echo "ok: cli"
exit "$fail"
