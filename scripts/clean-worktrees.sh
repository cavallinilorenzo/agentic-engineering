#!/usr/bin/env bash
#
# Removes the worktrees of finished work, and the local branches left behind.
# Worktrees live under <repo>/.agents/worktrees (any agent) or
# <repo>/.claude/worktrees (Claude Code's own). When anything is uncertain,
# the worktree or branch stays.
#
# Usage:
#   clean-worktrees.sh [--dry-run] [repo]           one repo (default: current)
#   clean-worktrees.sh [--dry-run] --all <folder>   every repo found in a folder
#
# A branch worktree is removed only when its PR is merged and HEAD equals the
# merged PR head. A review worktree (pr-<number>) is removed when the PR is
# merged or closed and HEAD belongs to the PR. Either way it must be clean,
# unlocked, and not the working directory of any process.
#
# A local branch with no worktree is removed when its PR is merged at the
# branch tip, or when the tip is already contained in the default branch.
set -u

DRY_RUN=0
ALL_ROOT=""
REPO=""
LOG_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/agentic-engineering"
LOG_FILE="$LOG_DIR/clean-worktrees.log"

log() {
  printf '%s\n' "$1"
  mkdir -p "$LOG_DIR" 2>/dev/null &&
    printf '%s %s\n' "$(date '+%Y-%m-%dT%H:%M:%S')" "$1" >>"$LOG_FILE" 2>/dev/null
  return 0
}

die_usage() {
  sed -n '3,18p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 2
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --all)
      [ $# -ge 2 ] || die_usage
      ALL_ROOT="$2"
      shift
      ;;
    -h | --help) die_usage ;;
    -*) die_usage ;;
    *) REPO="$1" ;;
  esac
  shift
done

in_use() {
  command -v lsof >/dev/null 2>&1 || return 0
  lsof -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' | awk -v wt="$1" '
    $0 == wt || index($0, wt "/") == 1 { found = 1 }
    END { exit found ? 0 : 1 }'
}

is_clean() {
  local status
  status="$(git -C "$1" status --porcelain --ignore-submodules=none 2>/dev/null)" || return 1
  [ -z "$status" ]
}

is_default_branch() {
  local default
  default="$(git -C "$1" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null)"
  case "$2" in
    main | master | "${default#origin/}") return 0 ;;
  esac
  return 1
}

# Merged into the default branch: a stacked PR merged into another branch does not count.
branch_pr_is_merged_at() {
  local default base=()
  default="$(git -C "$1" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null)"
  [ -n "$default" ] && base=(--base "${default#origin/}")
  (cd "$1" && gh pr list --head "$2" --state merged ${base[@]+"${base[@]}"} --limit 30 \
    --json headRefOid --jq '.[].headRefOid' 2>/dev/null) | grep -qx "$3"
}

review_pr_is_done_at() {
  local state
  state="$(cd "$1" && gh pr view "$2" --json state --jq '.state' 2>/dev/null)" || return 1
  case "$state" in
    MERGED | CLOSED) ;;
    *) return 1 ;;
  esac
  (cd "$1" && gh pr view "$2" --json commits --jq '.commits[].oid' 2>/dev/null) | grep -qx "$3"
}

consider() {
  local repo="$1" wt="$2" head="$3" branch="$4" locked="$5"
  local name prefix
  for prefix in "$repo/.agents/worktrees/" "$repo/.claude/worktrees/"; do
    case "$wt" in "$prefix"*) name="${wt#"$prefix"}"; break ;; esac
  done
  [ -n "${name:-}" ] || return 0

  if [ "$locked" = 1 ]; then log "keep $wt: locked"; return 0; fi
  [ -d "$wt" ] || return 0
  if ! is_clean "$wt"; then log "keep $wt: uncommitted changes"; return 0; fi

  case "$name" in
    pr-[0-9]*)
      local number="${name#pr-}"
      case "$number" in *[!0-9]*) log "keep $wt: unknown name"; return 0 ;; esac
      if ! review_pr_is_done_at "$repo" "$number" "$head"; then
        log "keep $wt: PR #$number still open, unknown, or HEAD outside it"
        return 0
      fi
      ;;
    *)
      if [ -z "$branch" ]; then log "keep $wt: detached HEAD"; return 0; fi
      if is_default_branch "$repo" "$branch"; then log "keep $wt: default branch"; return 0; fi
      if ! branch_pr_is_merged_at "$repo" "$branch" "$head"; then
        log "keep $wt: no merged PR at this commit"
        return 0
      fi
      ;;
  esac

  if in_use "$wt"; then log "keep $wt: in use"; return 0; fi

  if [ "$DRY_RUN" = 1 ]; then log "would remove $wt"; return 0; fi

  # Git refuses to remove a worktree with submodules without --force.
  # The tree was verified clean above, submodules included.
  if [ -f "$wt/.gitmodules" ]; then
    git -C "$repo" worktree remove --force "$wt" || { log "keep $wt: git refused"; return 0; }
  else
    git -C "$repo" worktree remove "$wt" || { log "keep $wt: git refused"; return 0; }
  fi
  # -D because a squash merge never looks merged to git. HEAD was matched above.
  [ -n "$branch" ] && git -C "$repo" branch -D "$branch" >/dev/null 2>&1
  log "removed $wt"
}

# Without a PR to prove it, a branch goes only when it was pushed, its remote
# branch is gone (deleted after the merge), and its tip is inside the default
# branch. A local-only branch behind an old default may be new work: it stays.
branch_was_merged_and_pushed() {
  local default
  default="$(git -C "$1" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null)" || return 1
  [ "$(git -C "$1" for-each-ref --format='%(upstream:track)' "refs/heads/$2")" = "[gone]" ] || return 1
  git -C "$1" merge-base --is-ancestor "$3" "$default" 2>/dev/null
}

# A local branch no worktree holds. It goes when its work is provably on the
# default branch: merged PR at this exact tip, or pushed, remote gone, tip inside it.
consider_branch() {
  local repo="$1" branch="$2" tip
  is_default_branch "$repo" "$branch" && return 0
  tip="$(git -C "$repo" rev-parse --verify -q "refs/heads/$branch")" || return 0
  if ! branch_pr_is_merged_at "$repo" "$branch" "$tip" && ! branch_was_merged_and_pushed "$repo" "$branch" "$tip"; then
    return 0
  fi
  if [ "$DRY_RUN" = 1 ]; then log "would delete branch $branch in $repo"; return 0; fi
  if git -C "$repo" branch -D "$branch" >/dev/null 2>&1; then
    log "deleted branch $branch in $repo"
  else
    log "keep branch $branch in $repo: git refused"
  fi
}

clean_branches() {
  local repo="$1" branch held
  held="$(git -C "$repo" worktree list --porcelain | sed -n 's|^branch refs/heads/||p')"
  while IFS= read -r branch; do
    [ -n "$branch" ] || continue
    printf '%s\n' "$held" | grep -qxF -- "$branch" && continue
    consider_branch "$repo" "$branch" </dev/null
  done < <(git -C "$repo" for-each-ref --format='%(refname:lstrip=2)' refs/heads)
}

clean_repo() {
  local repo="$1" line wt="" head="" branch="" locked=0 top
  # From inside a linked worktree, the repo is the main checkout, not that worktree.
  top="$(cd "$repo" 2>/dev/null && cd "$(git rev-parse --git-common-dir 2>/dev/null)" 2>/dev/null && pwd -P)" || return 0
  case "$top" in */.git) repo="${top%/.git}" ;; *) return 0 ;; esac
  # A repo with neither worktree folder never used these skills: leave it alone.
  [ -d "$repo/.agents/worktrees" ] || [ -d "$repo/.claude/worktrees" ] || return 0
  command -v gh >/dev/null 2>&1 || { log "skip $repo: gh not installed"; return 0; }

  while IFS= read -r line; do
    case "$line" in
      "worktree "*) wt="${line#worktree }" ;;
      "HEAD "*) head="${line#HEAD }" ;;
      "branch refs/heads/"*) branch="${line#branch refs/heads/}" ;;
      "locked" | "locked "*) locked=1 ;;
      "")
        [ -n "$wt" ] && consider "$repo" "$wt" "$head" "$branch" "$locked" </dev/null
        wt="" head="" branch="" locked=0
        ;;
    esac
  done < <(git -C "$repo" worktree list --porcelain; echo)
  clean_branches "$repo"
}

if [ -n "$ALL_ROOT" ]; then
  find "$ALL_ROOT" -maxdepth 6 \
    \( -name node_modules -o -name target -o -name .venv -o -path '*/.agents/worktrees' -o -path '*/.claude/worktrees' \) -prune -o \
    -name .git -type d -print -prune 2>/dev/null |
    while IFS= read -r dir; do
      clean_repo "${dir%/.git}" </dev/null
    done
else
  clean_repo "${REPO:-.}"
fi
exit 0
