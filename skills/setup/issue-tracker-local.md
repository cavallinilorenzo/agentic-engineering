# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files in `.scratch/`.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`
- Implementation issues are one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- Each issue file has a `Status:` line (the stage, see **Status**) and a `Labels:` line (see `triage-labels.md`) near the top
- **List**: `grep -rE '^(Status|Labels|Blocked by|Type):' .scratch/`, then read the files you pick
- Comments and conversation history append to the bottom of the file under a `## Comments` heading
- **Claim**: a ticket already `Status: In progress` is taken; otherwise set it and save before any work
- **Land**: a ticket merged into an integration branch gets `Status: In review`, with a note under `## Comments` saying where it landed; `Done` once the branch merges. No `Closes` reaches a file: whoever finds an In review ticket whose work is in the default branch sets `Done`

## Status

`Backlog` (not ready), `Todo` (ready to start), `In progress`, `In review`, `Done`, `Not planned`. Read `claimed` and `resolved` from earlier setups as `In progress` and `Done`.

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## Wayfinding operations

Used by `/fog`. The **map** is a file with one **child** file per ticket.

- **Map**: `.scratch/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `.scratch/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); the `Status:` line records the stage.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `Done` or `Not planned`.
- **Frontier**: scan `.scratch/<effort>/issues/` for unblocked files in `Backlog` or `Todo`; first by number wins.
- **Claim**: see **Claim** under Conventions.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: Done`, then append a context pointer (gist + link) to the map's Decisions-so-far in `map.md`.
- **Rule out**: note why, set `Status: Not planned`.
