# Lessons

Lessons is a zero-dependency plugin for DeepSeek Harness (DSH) that records failures from tool calls and recalls approved guidance when matching failures occur. It stores its lesson data locally.

Lessons is reactive in its current form. It runs in response to DSH events, plugin startup, and commands or UI actions you invoke. It does not poll, schedule work, or run as a background agent.

Catalog category: Memory & Context, Long-term memory (`memory`).

## Trust at a Glance

| Signal | Details |
| --- | --- |
| Supported profile | `web` |
| DSH compatibility | `^0.3.0-rc.4`; tested on DSH `0.3.0-rc.4` on Windows |
| Runtime | Uses the Node runtime bundled with DSH. No third-party packages, native addons, build step, or install script. |
| Permissions | Registers agent tools and slash commands, observes tool calls made directly by an agent and their results, reads and writes its configured local data directory, and adds a local Lessons page and RPC endpoint (`/api/lessons/rpc`). |
| Network and external services | None. The plugin contacts no external services and has no analytics or remote telemetry. Its browser page requests only `/api/lessons/rpc` from the same DSH origin. |
| Data location | `%DSH_HOME%/lessons`, or `~/.dsh/lessons` when `DSH_HOME` is unset. Plain local files; configurable with `dataDir`. |
| License | [Apache License 2.0](LICENSE), with attribution in [NOTICE](NOTICE) |

## How It Responds

- At startup, Lessons reads its local store and rebuilds `Lessons.md`.
- When a tool call made directly by an agent finishes, Lessons checks the result. With capture enabled, a failure can be normalized and appended to the incident log. A successful retry can clear the pending failure, and later results can update recall outcome counters.
- When a directly invoked tool call fails and recall is enabled, Lessons matches the failure against stored lessons and can attach guidance to that tool result. By default, only approved lessons are attached. Unapproved candidates are used only when `showCandidates` is enabled, and then as hypotheses.
- At turn stop, with capture and checkpoints enabled, Lessons can send the agent one steering notice asking it to review failures and record a reusable lesson. This happens only when the configured repetition, cross-session, or repeated-after-recall conditions are met.
- The agent tools, slash commands, and Lessons page act only when the agent or you invoke them. Cleanup never runs automatically.

Lessons does not edit the system prompt. Recall guidance is added to a failing tool result, and checkpoint notices are sent through DSH's turn-stopping mechanism.

## Requirements and Compatibility

- DSH `^0.3.0-rc.4`. Tested on DSH `0.3.0-rc.4` on Windows.
- The `web` profile provides DSH's Web client and the Lessons page. The agent tools and slash commands register independently of the browser RPC route.
- DSH supplies the Node runtime, and its Web client provides `react`.

Only Windows with the `web` profile has been tested; other OSes and profiles rely on Node built-ins and standard browser APIs but are unverified.

## Installation

With a DSH CLI that supports `dsh plugin`, run:

```sh
dsh plugin --profile web add github:Lyagren/dsh-lessons
```

This installs from GitHub; no npm package is required. Restart an already-running DSH Web instance after installation, then confirm that Lessons appears in the sidebar.

To use a local checkout instead, clone this repository, open Plugins in DSH, and add the `dsh-lessons` directory. It contains `package.json` and `cordis.patch.yml`. Confirm that Lessons is enabled and appears in the sidebar.

Not yet published to npm (planned scoped name: `@lyagren/dsh-lessons`); install from GitHub or a local checkout for now.

The plugin stores its runtime data outside the repository. Updating, reinstalling, or removing the plugin does not delete existing lessons.

## Usage

### Agent tools

| Tool | Purpose |
| --- | --- |
| `lessons_search` | Read-only search across lessons. Accepts `query`, `status`, `area`, `scope`, `limit`, and `includeArchive`. An exact lesson ID returns its full entry. |
| `lessons_record` | Records a candidate lesson or proposes a linked revision to an existing verified lesson. Returns a structured result such as `created`, `updated`, `revision_pending`, `blocked_duplicate`, or `error`. |

Recording requires a title, area, signature, reproduction steps, expected and actual results, root cause, fix, next step, and evidence. Optional fields include tools, error codes, prevention rules, failed attempts, environment, context, scope, and workspace.

### Commands

| Command | Purpose |
| --- | --- |
| `/lessons [pending\|verified\|all]` | Lists active lessons. Defaults to pending. |
| `/lessons show E-###` | Shows an active or archived lesson. |
| `/lessons-review approve E-###` | Verifies a candidate and enables automatic recall. |
| `/lessons-review disable E-###` | Retires (closes) a lesson from recall while preserving its history. |
| `/lessons-review reopen E-###` | Restores a closed or archived lesson as a candidate. |
| `/lessons-prune [--expire-candidates] [--archive] [--apply]` | Previews stale-candidate expiry and closed-entry archival. Changes are made only with both `--apply` and an action flag. |

### Lessons page

Open Lessons in the sidebar to see summary counts, filter by status or scope, search lessons, view and edit entries, inspect recent incidents, and preview or apply cleanup. Cleanup is a dry run by default and runs only when you apply it.

## Configuration

All settings are optional fields on the `lessons` plugin row. The defaults are suitable for normal use. Unknown settings are rejected.

| Setting | Default | Description |
| --- | --- | --- |
| `dataDir` | `%DSH_HOME%/lessons` (`~/.dsh/lessons` when `DSH_HOME` is unset) | Directory for lesson entries, incidents, local counters, archives, and the generated `Lessons.md` view. |
| `capture` | `true` | Record tool failures. Also required for checkpoint prompts. |
| `recall` | `true` | Attach matching lessons to failing tool results. |
| `checkpoint` | `true` | Allow turn-stopping prompts about recurring failures. Requires `capture`. |
| `showCandidates` | `false` | Include unverified candidates in recall as hypotheses. Such hints are not counted as approved recalls. |
| `maxRecallEntries` | `1` | Maximum lessons attached to one failure. |
| `maxRecallChars` | `1200` | Maximum total size of attached recall guidance. |
| `recallMaxActualChars` | `240` | Maximum characters kept from the previously observed error excerpt in a hint. Set to `0` to omit it. |
| `excludeTools` | `[]` | Tool-name patterns excluded from capture and recall. `*` is supported. Tools beginning with `lessons_` are always excluded. |
| `checkpointMinOccurrences` | `2` | Number of matching failures in one turn that have not yet been acknowledged by recording a lesson, before a checkpoint may appear. |
| `checkpointWindowDays` | `30` | Rolling window used to count distinct sessions for cross-session checkpoints. |
| `expireCandidateDays` | `45` | Days since a candidate was last updated before explicit cleanup may retire it as expired. Verified lessons are never affected. |
| `archiveClosedDays` | `180` | Days since an entry was retired or superseded before explicit cleanup may archive it. |
| `staleVerifiedDays` | `180` | Days without a recall before flagging a verified lesson for review. Flagging only; never modifies or retires entries. |

## Permissions and Data Handling

Lessons requests no operating-system permissions beyond those DSH already has. Its runtime behavior is:

- Tool observation: Listens for results and errors from tool calls an agent makes directly, so it can capture incidents and attach matching guidance. Nested child-tool calls, `lessons_*` tools, and configured `excludeTools` patterns are ignored.
- Local file access: Reads and writes only its configured `dataDir`. It does not execute subprocesses.
- Agent tools and commands: Registers `lessons_search`, `lessons_record`, `/lessons`, `/lessons-review`, and `/lessons-prune` with DSH.
- Local review interface: Registers the Lessons sidebar item and page. When DSH's optional `connection` service is available, it exposes `POST /api/lessons/rpc` for summary, list, get, approve, retire, record, update, cleanup preview/apply, and recent-incident actions.
- No external services: The plugin has no analytics, remote telemetry, cloud sync, or outbound HTTP. Its browser page fetches only `/api/lessons/rpc` on the same DSH origin.

By default, Lessons stores plain-text files under `%DSH_HOME%/lessons` (`~/.dsh/lessons` when `DSH_HOME` is unset):

- `entries/E-###.json` contains active lesson records.
- `incidents.jsonl` contains recent normalized tool failures and rotates at approximately 2 MiB.
- `stats.json` contains local recall and outcome counters.
- `state.json` contains the next lesson ID.
- `Lessons.md` is a generated human-readable view.
- `archive/YYYY/E-###.json` contains closed entries you explicitly archived.

### Risks and limitations

Incident capture applies targeted redaction to common credential patterns. It does not guarantee that every sensitive value is removed. Lesson explanations and evidence are not comprehensively redacted. Do not put secrets in lesson titles, causes, fixes, or evidence, and review stored data before sharing it.

The local store is readable by the operating-system account running DSH. The RPC route assumes a trusted local DSH user and does not add authentication or authorization beyond DSH's connection boundary. DSH's guidance that models avoid reading store files directly is not a hard security boundary, and this plugin does not block tools from reading those files.

## Operational Limits

- Matching is lexical and structured, not semantic. Clear signatures, error codes, and accurate tool names improve recall.
- A matching hint is guidance from a previously approved lesson, not proof that it applies to the current failure. Approval is not proof of correctness.
- Checkpoint specificity and cross-session counting are heuristics.
- Only one DSH Host process should write to a given data directory. Do not hand-edit store files while DSH is running.
- Cleanup is never scheduled automatically.
- Zero recall matches can mean prevention worked, so treat recall statistics as review signals.

## Documentation

- [Plugin overview](docs/DETAIL.md) summarizes the plugin's behavior and limits.
- [Implementation reference](docs/IMPLEMENTATION.md) documents data formats, matching rules, RPC actions, archive behavior, and configuration details.
- [Security policy](SECURITY.md) explains private vulnerability reporting and deployment considerations.
- [Changelog](CHANGELOG.md) records release changes.

## Listing Authorization

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

Copyright 2026 Lyagren.

Licensed under the [Apache License 2.0](LICENSE). You may use, modify, and distribute the plugin, including commercially, subject to the license terms. Redistributions must retain the applicable copyright, license, and attribution notices in [NOTICE](NOTICE), and modified files must be marked as changed. The license does not grant rights to the author's name or logos beyond customary attribution.
