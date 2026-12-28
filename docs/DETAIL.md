# Lessons

Lessons (`lessons`) is a DSH plugin that records failures from tool calls and recalls approved guidance when matching failures occur. It stores lesson data locally. Its only library dependency is the Schemastery schema package that DSH provides.

Lessons is reactive in its current form. It runs in response to DSH events, plugin startup, and commands or UI actions you invoke. It has no polling loop or scheduler and does not run as a background agent.

## How It Responds

- At startup, Lessons reads its local store and rebuilds `Lessons.md`.
- When a tool call made directly by an agent finishes, Lessons checks the result. With capture enabled, failures can be appended to a rotating, normalized `incidents.jsonl` log after targeted redaction of common credential patterns. Later results can clear pending failures and update local recall outcome counters.
- When a directly invoked tool call fails and recall is enabled, Lessons can attach guidance from a matching approved lesson to that tool result as a `[Lessons]` notice. Unapproved candidates are used only when `showCandidates` is enabled, and then as hypotheses. Guidance includes the lesson ID, likely cause, fix, next steps, and prevention rules when present.
- At turn stop, with capture and checkpoints enabled, Lessons can send the agent one steering notice to review failures and record a reusable lesson. The notice requires unacknowledged repetition in the turn, recurrence across sessions, or a repeat after a recalled lesson was already delivered.
- Lessons does not edit the system prompt.
- When DSH's Plugins page is available, a Lessons settings page appears under the Lessons bundle's **Settings** tab (**Plugins → Lessons → Settings**). Capture, recall, checkpoint, recall-limit, cleanup-threshold, and excluded-tool options apply immediately; `dataDir` remains a startup-only profile setting.

## Usage

Agent tools:

- `lessons_search` looks up stored lessons, including archived entries when requested. It is read-only.
- `lessons_record` records a new candidate lesson or proposes a linked revision. New records are candidates until a user approves them.

User commands:

- `/lessons [pending|verified|all]` lists active lessons and defaults to pending.
- `/lessons show E-###` shows an active or archived lesson.
- `/lessons-review approve E-###` verifies a candidate and enables automatic recall.
- `/lessons-review disable E-###` retires a lesson from recall while keeping its history.
- `/lessons-review reopen E-###` restores a closed or archived lesson as a candidate.
- `/lessons-prune [--expire-candidates] [--archive] [--apply]` previews or applies cleanup. Preview is the default, and changes require `--apply` plus an action flag.

The Lessons page in the Web UI provides review, editing, incident inspection, and cleanup previews and application. Cleanup never runs automatically.

## Maintenance and Limits

- Cleanup is manual. Zero recall matches can mean prevention worked, so recall counts are review signals rather than proof that a lesson is useless.
- One DSH Host process should write to a data directory at a time. Do not hand-edit store files while DSH is running.
- Matching uses lexical tokens and error codes, not semantic embeddings. Clear signatures, error codes, and accurate tool names improve recall.
- A recalled lesson is guidance from a prior approved entry, not proof that it applies to the current failure or that its fix is correct.
- Incident capture redacts common credential patterns, but lesson prose is not comprehensively redacted. Review stored data before sharing it.
- The plugin does not block other tools from reading its local files.
