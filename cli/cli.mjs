#!/usr/bin/env node
// Installs this package's skills for coding agents that read SKILL.md folders, and the Claude Code subagents.
// One real copy of each skill goes to .agents/skills; agents with their own folder get a link to it.
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const { version } = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8"));
const REPO = "https://github.com/cavallinilorenzo/agentic-engineering";

// The folder many agents share. One real copy of each skill lives here.
const SHARED = ".agents/skills";
// Where each agent reads skills: [id, label, project folder, global folder, folder whose presence in ~ means it is installed].
// Paths follow vercel-labs/skills docs/agents.md (see NOTICE.md). OpenCode reads ~/.agents/skills too.
export const AGENTS = [
  ["universal", "Any agent", SHARED, SHARED, null],
  ["claude-code", "Claude Code", ".claude/skills", ".claude/skills", ".claude"],
  ["codex", "Codex", SHARED, SHARED, ".codex"],
  ["cursor", "Cursor", SHARED, ".cursor/skills", ".cursor"],
  ["github-copilot", "GitHub Copilot", SHARED, ".copilot/skills", ".copilot"],
  ["gemini-cli", "Gemini CLI", SHARED, ".gemini/skills", ".gemini"],
  ["antigravity", "Antigravity", SHARED, ".gemini/config/skills", ".gemini/antigravity"],
  ["opencode", "OpenCode", SHARED, SHARED, ".config/opencode"],
  ["windsurf", "Windsurf", ".windsurf/skills", ".codeium/windsurf/skills", ".codeium/windsurf"],
  ["cline", "Cline", SHARED, SHARED, ".cline"],
  ["amp", "Amp", SHARED, ".config/agents/skills", ".config/amp"],
  ["kilo", "Kilo Code", SHARED, ".kilo/skills", ".kilo"],
  ["roo", "Roo Code", ".roo/skills", ".roo/skills", ".roo"],
  ["droid", "Factory Droid", SHARED, ".factory/skills", ".factory"],
  ["kiro-cli", "Kiro", ".kiro/skills", ".kiro/skills", ".kiro"],
  ["goose", "Goose", ".goose/skills", ".config/goose/skills", ".config/goose"],
  ["qwen-code", "Qwen Code", ".qwen/skills", ".qwen/skills", ".qwen"],
  ["junie", "Junie", ".junie/skills", ".junie/skills", ".junie"],
  ["trae", "Trae", ".trae/skills", ".trae/skills", ".trae"],
  ["augment", "Augment", ".augment/skills", ".augment/skills", ".augment"],
  ["openhands", "OpenHands", ".openhands/skills", ".openhands/skills", ".openhands"],
  ["continue", "Continue", ".continue/skills", ".continue/skills", ".continue"],
  ["crush", "Crush", ".crush/skills", ".config/crush/skills", ".config/crush"],
  ["mistral-vibe", "Mistral Vibe", ".vibe/skills", ".vibe/skills", ".vibe"],
  ["devin", "Devin", ".devin/skills", ".config/devin/skills", ".config/devin"],
  ["warp", "Warp", SHARED, SHARED, ".warp"],
  ["zed", "Zed", SHARED, SHARED, ".config/zed"],
  ["pi", "Pi", SHARED, SHARED, ".pi"],
  ["kimi-code-cli", "Kimi Code", SHARED, SHARED, ".kimi"],
].map(([id, label, project, global, detect]) => ({ id, label, project, global, detect }));
const byId = new Map(AGENTS.map((a) => [a.id, a]));
const ALIASES = { claude: "claude-code", copilot: "github-copilot", gemini: "gemini-cli", kiro: "kiro-cli", kimi: "kimi-code-cli" };

const HELP = `agentic-engineering ${version}: skills and subagents for coding agents

Usage
  npx agentic-engineering@latest [install] [options]
  npx agentic-engineering@latest uninstall [--global | --project] [--dry-run]
  npx agentic-engineering@latest agents        list the agents it can set up

  install     put one copy of each skill in .agents/skills, the folder many
              agents share, and link it into the folder of every other agent
              you pick (default; running it again updates). In a terminal it
              asks for the scope, the agents and the skills.
  uninstall   remove only what a previous install put there, for every agent

Options
  --global        for every project, under ~ (default)
  --project       for the current repo only, to commit with it
  --agent=a,b     the agents to set up, by id (see "agents"); "universal" is only
                  .agents/skills, always written anyway. Default: the agents
                  of the last install, else claude-code. It is the complete
                  list: links left in the folder of an agent not named go
  --skills=a,b    install only these skills; the others it installed earlier in
                  the same scope go
  --all           every skill, without asking
  --copy          copy into each agent's folder instead of linking
  --yes, -y       ask nothing
  --retire        also move the skills and agents this set replaces to a backup
                  (global Claude Code only)
  --dry-run       show what would happen, touch nothing

Anything replaced or moved goes to <folder>/backups/agentic-engineering-<timestamp>.`;

// Superseded by this set. Keep in step with LEGACY_* in scripts/install.sh (tests check it).
export const LEGACY_SKILLS = "ask-matt code-review diagnosing-bugs grill-me grill-with-docs grilling implement implement-spec improve-codebase-architecture pr setup-matt-pocock-skills to-spec to-tickets wayfinder impeccable".split(" ");
export const LEGACY_AGENTS = "code-reviewer.md security-auditor.md test-engineer.md web-performance-auditor.md impeccable-asset-producer.md impeccable-documenter.md impeccable-finish-reviewer.md impeccable-manual-edit-applier.md".split(" ");

const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const args = process.argv.slice(2);
const valued = ["--skills=", "--agent=", "--agents=", "--tool="];
const flags = new Set(args.filter((a) => a.startsWith("-") && !valued.some((v) => a.startsWith(v))));
const value = (...keys) => { const a = args.find((x) => keys.some((k) => x.startsWith(k))); return a?.slice(a.indexOf("=") + 1); };
const skillsArg = value("--skills=");
const agentArg = value("--agent=", "--agents=", "--tool=");
const command = args.find((a) => !a.startsWith("-")) ?? "install";
const dry = flags.has("--dry-run");
const known = new Set(["--retire", "--dry-run", "--global", "--project", "--all", "--copy", "--yes", "-y", "--help", "-h"]);
const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
const wantedAgents = agentArg === undefined ? null : list(agentArg).map((x) => ALIASES[x] ?? x);
const badAgents = (wantedAgents ?? []).filter((x) => !byId.has(x));

if (flags.has("--help") || flags.has("-h") || ![...flags].every((f) => known.has(f)) || !["install", "uninstall", "agents"].includes(command) || (flags.has("--global") && flags.has("--project")) || badAgents.length || wantedAgents?.length === 0) {
  if (badAgents.length) console.error(`Unknown agent: ${badAgents.join(", ")}. Run "npx agentic-engineering@latest agents" for the list.\n`);
  console.error(HELP);
  process.exit(flags.has("--help") || flags.has("-h") ? 0 : 2);
}

if (command === "agents") {
  const pad = (s, n) => s.padEnd(n);
  console.log(`${pad("ID", 16)}${pad("AGENT", 16)}${pad("PROJECT", 20)}GLOBAL`);
  for (const a of AGENTS) console.log(`${pad(a.id, 16)}${pad(a.label, 16)}${pad(a.project, 20)}~/${a.global}${a.id === "claude-code" ? "  + subagents" : ""}`);
  console.log(`\n${SHARED} is always written: the real copies live there, so any agent that reads it gets them. The other folders get links.`);
  process.exit(0);
}

function projectRoot() {
  try { return execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return process.cwd(); }
}

const interactive = process.stdin.isTTY && process.stdout.isTTY && !flags.has("--yes") && !flags.has("-y");
// The pretty prompts are loaded only in a terminal, so piped runs and tests need no dependency.
const ui = interactive ? await import("@clack/prompts") : null;
const colour = interactive && !process.env.NO_COLOR;
const paint = (code) => (s) => (colour ? `\x1b[${code}m${s}\x1b[0m` : s);
const dim = paint("2"), bold = paint("1"), cyan = paint("36");
const ask = (v) => { if (ui.isCancel(v)) { ui.cancel("Cancelled. Nothing changed."); process.exit(0); } return v; };

const BANNER = [
  " █████╗  ██████╗ ███████╗███╗   ██╗████████╗██╗ ██████╗",
  "██╔══██╗██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝██║██╔════╝",
  "███████║██║  ███╗█████╗  ██╔██╗ ██║   ██║   ██║██║     ",
  "██╔══██║██║   ██║██╔══╝  ██║╚██╗██║   ██║   ██║██║     ",
  "██║  ██║╚██████╔╝███████╗██║ ╚████║   ██║   ██║╚██████╗",
  "╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝   ╚═╝ ╚═════╝",
];
function banner() {
  // A cyan-to-violet gradient, one 256-colour step per row.
  const steps = [51, 45, 39, 33, 63, 99];
  const rows = BANNER.map((r, i) => (colour ? `\x1b[38;5;${steps[i]}m${r}\x1b[0m` : r));
  const tag = "e n g i n e e r i n g", ver = "v" + version;
  const gap = " ".repeat(Math.max(1, BANNER[0].length - tag.length - ver.length));
  console.log(`\n${rows.map((r) => "  " + r).join("\n")}\n  ${bold(tag)}${gap}${dim(ver)}\n`);
}

// Scope: under ~ for every project, or inside the current repo.
let scope = flags.has("--global") ? "global" : flags.has("--project") ? "project" : null;
if (ui) {
  banner();
  ui.intro(command === "install" ? "Install skills for your coding agents" : "Uninstall");
}
if (!scope && interactive) {
  scope = ask(await ui.select({
    message: "Where should the skills live?",
    options: [
      { value: "global", label: "Global", hint: "~/.agents/skills, every project" },
      { value: "project", label: "This repo", hint: "./.agents/skills, committed with the code" },
    ],
  }));
}
scope ??= "global";
const base = scope === "project" ? projectRoot() : homedir();
const at = (p) => join(base, p);
const shared = at(SHARED);
const manifestPath = at(".agents/agentic-engineering.json");
const show = (p) => (scope === "global" ? "~" : ".") + "/" + relative(base, p);

const exists = (p) => existsSync(p) || isLink(p);
const isLink = (p) => { try { return lstatSync(p).isSymbolicLink(); } catch { return false; } };
const linksTo = (p, target) => isLink(p) && resolve(dirname(p), readlinkSync(p)) === target;
const names = (dir, onlyDirs) =>
  readdirSync(join(pkgRoot, dir), { withFileTypes: true })
    .filter((e) => (onlyDirs ? e.isDirectory() : e.isFile() && e.name.endsWith(".md")))
    .map((e) => e.name);
const readJson = (p) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; } };

// What earlier installs created here: this scope's manifest, plus the per-tool manifests of
// versions up to 0.5 (~/.claude, ~/.gemini/config, .claude, .agents), which had no "paths".
function loadState() {
  const owned = new Set();
  const legacy = [];
  const legacyAgents = [];
  const prev = readJson(manifestPath);
  if (prev?.paths) for (const p of prev.paths) owned.add(at(p));
  const roots = scope === "global" ? [".claude", ".gemini/config"] : [".claude", ".agents"];
  for (const r of roots) {
    const path = join(at(r), "agentic-engineering.json");
    const m = readJson(path);
    if (!m || m.paths) continue;
    legacy.push(path);
    legacyAgents.push(r === ".claude" ? "claude-code" : "antigravity");
    for (const s of m.skills ?? []) owned.add(join(at(r), "skills", s));
    for (const a of m.agents ?? []) owned.add(join(at(r), "agents", a));
    if (r === ".claude" && scope === "global") owned.add(at(".claude/agentic-engineering"));
  }
  return { owned, legacy, prevAgents: prev?.paths ? prev.agents : legacyAgents, prevSkills: prev?.skills ?? [] };
}

const changes = [];
const say = (m) => {
  if (!ui) return console.log(m);
  if (/^(moved|would move|removed|would remove)\b/.test(m)) changes.push(m.replaceAll(base, scope === "global" ? "~" : "."));
};

function moveAway(path) {
  // Next to the folder it was in: ~/.claude/skills/x goes to ~/.claude/backups/agentic-engineering-<stamp>/skills/x.
  const kind = dirname(path).split("/").pop();
  const dest = join(dirname(dirname(path)), "backups", `agentic-engineering-${stamp}`, kind);
  say(`${dry ? "would move" : "moved "} ${path} -> ${dest}/`);
  if (dry) return;
  mkdirSync(dest, { recursive: true });
  renameSync(path, join(dest, path.split("/").pop()));
}

// Clears dest for a new copy or link: ours goes silently, anything else to the backup. True when it was ours.
function clear(dest, owned) {
  if (!exists(dest)) return false;
  if (owned.has(dest)) { if (!dry) rmSync(dest, { recursive: true, force: true }); return true; }
  moveAway(dest);
  return false;
}

function copy(src, dest, owned) {
  const ours = clear(dest, owned);
  say(`${dry ? "would " + (ours ? "update" : "copy") : ours ? "updated" : "copied"} ${dest}`);
  if (dry) return;
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
}

function link(target, dest, owned) {
  if (linksTo(dest, target)) return;
  clear(dest, owned);
  say(`${dry ? "would link" : "linked"} ${dest} -> ${target}`);
  if (dry) return;
  mkdirSync(dirname(dest), { recursive: true });
  // Relative, so a repo committed with its links works on another machine. Windows gets a junction, which needs no admin.
  if (process.platform === "win32") symlinkSync(target, dest, "junction");
  else symlinkSync(relative(dirname(dest), target), dest);
}

function remove(path) {
  if (!exists(path)) return;
  say(`${dry ? "would remove" : "removed"} ${path}`);
  if (!dry) rmSync(path, { recursive: true, force: true });
}

// Which group a skill belongs to in the picker.
function group(name, text) {
  if (name.startsWith("gpui-kit")) return "Stack: GPUI Kit";
  return /^disable-model-invocation:\s*true/m.test(text) ? "Commands" : "Building blocks";
}

// First sentence of a skill's description, short enough for one terminal line.
function blurb(text) {
  const m = text.match(/^description:\s*["']?(.+?)["']?\s*$/m);
  if (!m) return "";
  const first = m[1].split(/\.\s/)[0].replace(/\.$/, "");
  return first.length > 64 ? first.slice(0, 63).trimEnd() + "…" : first;
}

// Like skills.sh: the shared folder is always included, so any agent that reads it gets the skills.
// The prompt asks only about agents with a folder of their own in this scope.
async function chooseAgents(prev) {
  if (wantedAgents) return wantedAgents;
  if (!interactive) return prev.length ? prev : ["claude-code"];
  const real = AGENTS.filter((a) => a.id !== "universal");
  const readers = real.filter((a) => at(a[scope]) === shared);
  const own = real.filter((a) => at(a[scope]) !== shared);
  const detected = new Set(own.filter((a) => a.detect && existsSync(join(homedir(), a.detect))).map((a) => a.id));
  const shown = readers.slice(0, 5).map((a) => a.label).join(", ");
  ui.log.message(`${bold("Any agent")} ${dim(`── always included, in ${show(shared)}`)}\n${dim(`${shown}, ${readers.length > 5 ? `${readers.length - 5} more ` : ""}and every agent that reads the Agent Skills folder`)}`, { symbol: cyan("●") });
  const ordered = [...own.filter((a) => detected.has(a.id)), ...own.filter((a) => !detected.has(a.id))];
  const kept = prev.filter((id) => own.some((a) => a.id === id));
  const picked = ask(await ui.multiselect({
    message: `Which other agents do you use? ${dim(detected.size ? "(the ones found here are ticked)" : "(space to toggle, enter to skip)")}`,
    options: ordered.map((a) => ({
      value: a.id,
      label: a.label,
      hint: (detected.has(a.id) ? "found, " : "") + `link in ${show(at(a[scope]))}` + (a.id === "claude-code" ? ", + 2 subagents" : ""),
    })),
    initialValues: prev.length ? kept : [...detected],
    required: false,
    maxItems: 12,
  }));
  return ["universal", ...own.map((a) => a.id).filter((id) => picked.includes(id))];
}

async function chooseSkills(all, prev) {
  if (skillsArg) {
    const want = list(skillsArg);
    const bad = want.filter((x) => !all.includes(x));
    if (bad.length) { console.error(`Unknown skill: ${bad.join(", ")}\nAvailable: ${all.join(", ")}`); process.exit(2); }
    return all.filter((x) => want.includes(x));
  }
  if (!interactive || flags.has("--all")) return all;
  const kept = prev.filter((n) => all.includes(n));
  const subset = kept.length > 0 && kept.length < all.length;
  const how = ask(await ui.select({
    message: "Which skills?",
    options: [
      { value: "all", label: `All ${all.length}`, hint: "recommended: the commands call each other" },
      ...(subset ? [{ value: "keep", label: `Keep my ${kept.length}`, hint: "the ones installed last time" }] : []),
      { value: "pick", label: "Let me choose" },
    ],
    initialValue: subset ? "keep" : "all",
  }));
  if (how === "all") return all;
  if (how === "keep") return kept;
  const groups = {};
  for (const n of all) {
    const text = readFileSync(join(pkgRoot, "skills", n, "SKILL.md"), "utf8");
    const g = group(n, text);
    (groups[g] ??= []).push({ value: n, label: g === "Commands" ? "/" + n : n, hint: blurb(text) });
  }
  const order = ["Commands", "Building blocks", "Stack: GPUI Kit"];
  const picked = ask(await ui.groupMultiselect({
    message: `Pick the skills ${dim("(they call each other: /ship needs judge, verify and risk)")}`,
    options: Object.fromEntries(order.filter((g) => groups[g]).map((g) => [g, groups[g]])),
    initialValues: kept.length ? kept : all,
    required: true,
    maxItems: 14,
  }));
  return all.filter((n) => picked.includes(n));
}

async function install() {
  const st = loadState();
  const agents = (await chooseAgents(st.prevAgents)).map((id) => byId.get(id));
  const skills = await chooseSkills(names("skills", true), st.prevSkills);
  if (!skills.length) { console.error("No skill chosen, nothing to do."); process.exit(2); }
  const claude = agents.some((a) => a.id === "claude-code");
  const subagents = claude ? names("agents", false) : [];
  // One copy any agent can run, and Claude Code's own path, which the SessionStart hook in the README names.
  const scripts = scope === "global"
    ? [at(".agents/agentic-engineering/clean-worktrees.sh"), ...(claude ? [at(".claude/agentic-engineering/clean-worktrees.sh")] : [])]
    : [];
  const mode = flags.has("--copy") ? "copy" : "link";

  // Folders that need their own entry, with the agents reading each.
  const targets = new Map();
  for (const a of agents) {
    const dir = at(a[scope]);
    if (dir !== shared) targets.set(dir, [...(targets.get(dir) ?? []), a.label]);
  }

  if (ui) {
    const arrow = dim("→");
    const width = Math.max(...agents.map((a) => a.label.length)) + 2;
    const rows = [
      ["Skills", `${skills.length}, copied to ${show(shared)}`],
      ...agents.map((a, i) => {
        const dir = at(a[scope]);
        const how = dir === shared ? "reads it directly" : `${mode === "link" ? "link" : "copy"} in ${show(dir)}`;
        return [i ? "" : "Agents", a.label.padEnd(width) + dim(how)];
      }),
      ...(subagents.length ? [["Subagents", `${subagents.map((x) => x.replace(/\.md$/, "")).join(", ")} ${arrow} ${show(at(".claude/agents"))}`]] : []),
      ...scripts.map((s, i) => [i ? "" : "Script", `clean-worktrees.sh ${arrow} ${show(dirname(s))}`]),
    ];
    ui.note(rows.map(([k, v]) => dim(k.padEnd(11)) + v).join("\n"), dry ? "Plan (dry run)" : "Plan");
    if (!dry && !ask(await ui.confirm({ message: "Install?", initialValue: true }))) { ui.cancel("Cancelled. Nothing changed."); process.exit(0); }
  } else {
    console.log(`\nInstalling ${skills.length} skills in ${shared} for ${agents.map((a) => a.label).join(", ")}\n`);
  }
  const spin = ui && !dry ? ui.spinner() : null;
  spin?.start("Installing");

  const paths = [];
  if (flags.has("--retire") && scope === "global" && claude) {
    for (const n of LEGACY_SKILLS) if (exists(at(".claude/skills/" + n))) moveAway(at(".claude/skills/" + n));
    for (const n of LEGACY_AGENTS) if (exists(at(".claude/agents/" + n))) moveAway(at(".claude/agents/" + n));
  }
  for (const n of skills) { copy(join(pkgRoot, "skills", n), join(shared, n), st.owned); paths.push(join(shared, n)); }
  for (const dir of targets.keys()) {
    for (const n of skills) {
      const dest = join(dir, n);
      if (mode === "link") link(join(shared, n), dest, st.owned);
      else copy(join(pkgRoot, "skills", n), dest, st.owned);
      paths.push(dest);
    }
  }
  for (const f of subagents) { copy(join(pkgRoot, "agents", f), at(".claude/agents/" + f), st.owned); paths.push(at(".claude/agents/" + f)); }
  // Stable path for the SessionStart hook described in the README: it lives in ~/.claude/settings.json.
  for (const script of scripts) {
    say(`${dry ? "would copy" : "copied"} ${script}`);
    if (!dry) { mkdirSync(dirname(script), { recursive: true }); cpSync(join(pkgRoot, "scripts", "clean-worktrees.sh"), script); }
    paths.push(dirname(script));
  }
  // Drop what an earlier install created and this one no longer wants: skills, agents and folders not named.
  const keep = new Set(paths);
  for (const p of st.owned) if (!keep.has(p)) remove(p);
  if (!dry) {
    for (const p of st.legacy) if (p !== manifestPath) rmSync(p, { force: true });
    mkdirSync(dirname(manifestPath), { recursive: true });
    const record = { version, scope, mode, agents: agents.map((a) => a.id), skills, subagents, paths: paths.map((p) => relative(base, p)) };
    writeFileSync(manifestPath, JSON.stringify(record, null, 2) + "\n");
  }

  const who = agents.filter((a) => a.id !== "universal").map((a) => a.label);
  if (agents.some((a) => a.id === "universal")) who.push(who.length ? "any other agent" : "your agent");
  const whoText = who.length > 1 ? who.slice(0, -1).join(", ") + " or " + who.at(-1) : who[0];
  if (!ui) {
    console.log(dry ? "\nNothing changed. Run without --dry-run to do this." : `\nDone. Open a new ${whoText} session${scope === "global" ? ", then run /setup in each repo" : ""}.`);
    return;
  }
  spin?.stop(`Installed ${skills.length} skills`);
  if (changes.length) ui.note(changes.join("\n"), dry ? "Would also" : "Also");
  if (dry) return ui.outro("Dry run: nothing changed.");
  ui.note([
    `${cyan("1")}  Open a new session in ${whoText}`,
    `${cyan("2")}  Run ${bold("/setup")} once in each repo`,
    `${cyan("3")}  Type ${bold("/ask")} whenever you do not know what comes next`,
  ].join("\n"), "Next steps");
  ui.outro(`Docs  ${dim(REPO)}`);
}

async function uninstall() {
  const st = loadState();
  const where = scope === "global" ? "~" : base;
  if (ui && !dry && st.owned.size && !ask(await ui.confirm({ message: `Remove the ${st.owned.size} items it installed under ${where}?`, initialValue: false }))) {
    ui.cancel("Cancelled. Nothing changed."); process.exit(0);
  }
  for (const p of st.owned) remove(p);
  for (const p of [...st.legacy, manifestPath]) remove(p);
  if (!ui) return;
  if (changes.length) ui.note(changes.join("\n"), dry ? "Would remove" : "Removed");
  ui.outro(dry ? "Dry run: nothing changed." : st.owned.size ? "Done." : "Nothing to remove.");
}

if (command === "install") await install();
else await uninstall();
