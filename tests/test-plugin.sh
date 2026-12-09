#!/usr/bin/env bash
# The plugin manifest (Claude Code, Codex, Copilot) points at real folders and follows package.json's version.
set -u
fail=0
bad() { echo "FAIL: $1"; fail=1; }
P=.claude-plugin/plugin.json
M=.claude-plugin/marketplace.json

if ! command -v node >/dev/null; then echo "skip: plugin (no node)"; exit 0; fi

field() { node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));const v=process.argv[2].split(".").reduce((o,k)=>o?.[k],j);console.log(Array.isArray(v)?v.join("\n"):v??"")' "$1" "$2"; }

[ "$(field "$P" version)" = "$(field package.json version)" ] || bad "plugin.json version differs from package.json"
[ "$(field "$P" name)" = "$(field "$M" plugins.0.name)" ] || bad "marketplace lists another plugin name"
[ -d "$(field "$P" skills)" ] || bad "plugin.json skills folder missing"
for a in $(field "$P" agents); do [ -f "$a" ] || bad "plugin.json agent missing: $a"; done
for a in agents/*.md; do field "$P" agents | grep -qx "./$a" || bad "$a not in plugin.json"; done
[ ! -d bin ] || bad "a bin/ folder goes on the PATH of plugin users"

[ "$fail" = 0 ] && echo "ok: plugin"
exit "$fail"
