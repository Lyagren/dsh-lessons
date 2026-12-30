# Lessons

Lessons is the DSH plugin package `@yimingng/dsh-lessons` in the `dsh-lessons` repository. It gives DSH durable, local memory for tool failures and verified fixes. It captures bounded incidents, recalls approved lessons when a matching error recurs, and gives the agent a checkpoint to record a reusable bug report. The implementation includes candidate approval with safe ID allocation, approved-recall telemetry, a quiet repeated/cross-session checkpoint gate with durable-attempt acknowledgment and incident coverage rules, zero-loss archival, lazy cold reads, candidate restoration, explicit tiered cleanup, and a generated archive footer.

The plugin never modifies the system prompt: recall hints are attached to the failing tool result and checkpoints are steered at turn stop. Everything uses `schemaVersion: 1` flat files under the default `%DSH_HOME%\lessons` store directory with zero third-party dependencies.

## Capture, recall, and checkpoint

1. **Capture.** Every model-direct tool failure is normalized and appended to `incidents.jsonl`. `isError:true` and stock shell results with a non-zero canonical numeric `exitCode` are failures. Common credentials are redacted before writing. Full transcripts stay in the DSH session log. The incident keeps `sessionId`, `callId`, tool, code, source, fingerprint, normalized signature, and timestamp.
2. **Recall.** Verified entries matching tool, code, signature, or distinctive tokens are attached to the failed result as a `[Lessons]` notice. One entry is attached by default; the same entry is not repeated until a new real user message. The notice always carries the ID, title, likely cause, fix, and next-time instruction. `actualResult` is included only when nonempty and clipped to `recallMaxActualChars` (240 by default). Prevention rules are always included when present. The whole notice remains bounded by `maxRecallChars`.
3. **Checkpoint.** Every failure is logged. The `agent/turn-stopping` steer is quiet and gated, and at most one notice fires per real user turn. It requires an unacknowledged non-transient pending failure not already covered by a recorded lesson, and that its `tool::fingerprint` has either reached `checkpointMinOccurrences` (default 2, minimum 1) unacknowledged attempts in this turn, or is a specific incident whose fingerprint appeared in at least two distinct sessions in the rolling `checkpointWindowDays` (default 30) window. With the default 2, a single novel failure produces no automatic checkpoint unless it recurs across sessions; setting it to 1 lets the first unacknowledged failure qualify. The skill can record proactively at any time. The notice is non-destructive and lists unacknowledged failing call IDs, including attempts cleared by an identical transient success earlier in the turn.

Coverage is not treated as proof that a recalled fix worked. If an entry was actually injected as a hint earlier in the same real user turn, and a later unacknowledged pending failure has the same `tool::fingerprint`, that pattern qualifies for the checkpoint even when `isCovered` is true and without needing the normal repetition or cross-session threshold. Its checkpoint group carries `repeatedAfterRecall:true` and `recalledEntryId`; the triggering failure before recall does not count as a repeat. The recall baseline records the call ID passed to `markInjected()` alongside the call IDs already observed for that pattern, so a `tools/post-execute` recall that runs before `tools/result` records the triggering failure does not later mistake that same call ID for a repeat after recall; a different call ID for the same `tool::fingerprint` still qualifies. The checkpoint renderer separates these items from new uncovered failures and tells the model that the recalled lesson may be outdated or incomplete. It may propose a revision with `lessons_record` using that existing entry ID only if it confirmed a different root cause and verified a different fix; it must not record the same cause or fix again. The injection-to-failure association and the acknowledged-call state are reset at a real user boundary.

`IncidentWindow` in `src/incidents.js` keeps only `tool::fingerprint -> sessionId -> latestTimestampMs` for specific incidents inside the window. It preloads `incidents.jsonl.1` first and `incidents.jsonl` second, skipping malformed, stale, invalid, and generic rows. After `appendIncident` succeeds, `tools/result` updates it synchronously in memory; no extra disk write or async wait is added. Rotated files bound disk retention, and the in-memory map is pruned opportunistically.

Pending failures clear on an identical successful retry, while a separate `turnAttempts` map remains for the whole real user turn. Acknowledgment is process-local and lasts for that turn. Explicit `callIds` resolve against `turnAttempts` as well as pending, so a failure whose pending entry was transient-cleared can still stamp its specific fingerprint and be acknowledged. Without explicit IDs, a successful `lessons_record` call matches pending failures first by specific fingerprints linked by the saved entry, then by tool plus meaningful `signatureTokenSet` overlap (generic error vocabulary stripped). It acknowledges only matched IDs, removes those from pending, and returns them in `acknowledgedCallIds`. Unknown, unrelated, and already-acknowledged IDs are not returned. Blocked/error records acknowledge nothing. Saved `fingerprints` provide durable coverage.

Checkpoint coverage checks hot `verified`, `candidate`, and `retired` entries. A specific fingerprint link or exact normalized signature plus matching tool covers the incident. Normal checkpoints suppress covered failures; the sole override is a later unacknowledged recurrence after an actual same-turn recall, as described above. A retired entry with `retiredReason:"expired-candidate"` is not coverage; manual retirement does suppress checkpoints. Superseded entries do not suppress unless a current replacement covers the incident. `LessonsStore.coversIncident()` combines hot coverage with the lazy archive metadata index. That index is built from strict archived files only when an uncovered pending failure actually reaches `agent/turn-stopping`, never at startup, read, search, or archive listing. It caches only `{id,status,retiredReason,signature,tools,fingerprints}`, never full bodies, applies the same expired-candidate and superseded exclusions, and is invalidated after `archiveEntry` or a successful restore. An archived expired candidate does not suppress a checkpoint; an archived manually retired lesson does.

DSH's `AgentLoop` assigns each Agent `id = session.id`. Installed `dsh-subagent-spawn-in-process` and `dsh-subagent-fork-in-process` run each child in its own session, so `exec.agent.id` is the child's own durable session ID rather than the parent's. The same specific fingerprint seen once in a parent and once in a child can therefore count as two sessions. Resuming the same child keeps the same session ID; unrelated sessions and siblings do not share one.

## Candidates and approval

Recording is separate from trusting, and approval is separate from recall delivery:

- New entries require `title`, `area`, `signature`, `stepsToReproduce`, `expectedResult`, `actualResult`, `rootCause`, `fix`, `nextTime`, and `evidence`. Short single-line values are valid. The prose-list fields `stepsToReproduce`, `fix`, `failedAttempts`, `nextTime`, `prevention`, and `evidence`, plus the identifier-list fields `tools` and `codes`, accept either one string or an array of strings; the store normalizes both forms to arrays. `scope` defaults to `global`. `tools`, `codes`, `prevention`, `failedAttempts`, `environment`, and `context` are optional.
- A lesson's scope is `global` or `workspace`; workspace defaults to the current working directory. The tool schema and store validation accept only those two values, and stored entries with another scope are skipped during loading.
- New records are candidates. Updating the same normalized signature and tool set updates a pending candidate. Recording against a verified entry never overwrites it; it creates a linked candidate revision with `supersedes`. Approval is refused if a non-revision candidate would duplicate another verified entry's exact normalized signature and tools.
- Approval activates automatic recall only. It never modifies the system prompt. Retire and supersede withdraw the entry from recall. Prevention rules are included in recall hints whenever present.

Entries store `retiredReason:"manual"|"expired-candidate"|null` and `fingerprints:string[]`. Evidence notes are `{note,date}` objects, deduplicated by trimmed note text and capped at 20 by keeping the first plus latest 19. Specific fingerprints use the same cap.

## Model-facing tools

- `lessons_search` (read-only) accepts `query`, `status`, `area`, `scope`, `limit`, and `includeArchive`. It returns the formatted search list or, for a single matching entry ID, the full entry text. `scope` filters by stored scope (`global` or `workspace`); omit it to include both scopes.
- `lessons_record` (write) accepts `id`, `title`, `area`, `scope`, `workspace`, `environment`, `context`, `signature`, `tools`, `codes`, `stepsToReproduce`, `expectedResult`, `actualResult`, `rootCause`, `fix`, `failedAttempts`, `nextTime`, `prevention`, `evidence`, `confirmNew`, and `callIds`. Its schema requires `title`, `area`, `signature`, `stepsToReproduce`, `expectedResult`, `actualResult`, `rootCause`, `fix`, `nextTime`, and `evidence`. `id`, `scope`, and the remaining fields are optional. The prose-list fields `stepsToReproduce`, `fix`, `failedAttempts`, `nextTime`, `prevention`, and `evidence`, plus the identifier-list fields `tools` and `codes`, are declared to accept either a string or an array of strings, matching the handler's normalization. `callIds` remains an array-only field. Update-by-`id` is a full record replacement, not a partial patch, so the required fields apply equally to creation and updates.

Both tools are registered by the plugin itself. Capture and recall ignore them and any tool whose name starts with `lessons_`, as well as tools matched by `excludeTools`. The human commands are `/lessons`, `/lessons-review`, and `/lessons-prune`. The same store also powers the sidebar **Lessons** page and its local `/api/lessons/rpc` endpoint.

## Structured `lessons_record` results

`lessons_search` returns text. Once a call passes DSH's input-schema validation, `lessons_record` returns a deeply frozen, lossless JSON envelope. The DSH tool output schema validates the closed object variants and its renderer shows compact JSON text to the model:

```json
{"ok":true,"action":"created","id":"E-001","supersedes":null,"acknowledgedCallIds":[]}
```

- `action` is `created`, `updated`, or `revision_pending`. `updated` keeps the candidate ID. `revision_pending` creates a new candidate and returns its ID, with the verified ID it would supersede in `supersedes`.
- `{"ok":true,"action":"blocked_duplicate","candidates":[{"id":"...","status":"candidate|verified","title":"...","tools":[],"signature":"..."}],"nextAction":"..."}` means nothing was written and no ID was allocated.
- `{"ok":false,"action":"error","error":"..."}` means handler validation, state persistence, or another operation failed. No success may be claimed. Expected errors caught inside `lessons_record` are returned rather than thrown, so DSH sees a successful tool call carrying a failure envelope. Arguments that violate the registered input schema—such as a missing required field or an invalid enum value—are rejected by DSH before the handler runs and do not produce this envelope.

`confirmNew:true` bypasses only the fuzzy duplicate gate. It never bypasses validation or exact signature-plus-tools handling. Optional `callIds` is an array of strings.

### Duplicate gate

Exact normalized signature plus canonical case-insensitive tool set is handled first. Otherwise, unless `confirmNew:true`, the new draft is compared with hot verified and candidate entries. It is blocked when either:

1. a proposed specific incident fingerprint is already present in `entry.fingerprints`; or
2. token sets from the two normalized signatures have at least 3 shared meaningful tokens and Jaccard similarity at least 0.60. If both drafts have nonempty tools, at least one tool must be shared. If either tool list is empty, token overlap alone is sufficient.

Meaningful tokens exclude stopwords and generic error vocabulary. A proposed fingerprint must be a valid 64-character SHA-256 hash from a normalized incident signature of at least 20 characters that contains a distinctive non-generic token. This predicate is heuristic: it rejects empty/short errors and generic patterns such as bare exit codes, `ENOENT`, or generic process failures. It does not prove two incidents share a root cause.

## Commands

- `/lessons [pending|verified|all]` lists hot lessons and defaults to pending. Only `pending`, `verified`, and `all` are valid.
- `/lessons show E-###` shows a hot structured entry or lazily reads an archived entry labeled `[archived]`.
- `/lessons-review approve E-###` verifies a candidate and enables recall only.
- `/lessons-review disable E-###` calls `store.retire(id)`: it withdraws a candidate or verified entry from automatic recall, records `retiredReason:"manual"`, and preserves its history.
- `/lessons-review reopen E-###` calls `store.restoreEntry(id)`: it restores a closed hot or archived entry as a `candidate` and clears verified, retired, and superseded state. It accepts exactly one ID.
- `/lessons-prune [--expire-candidates] [--archive] [--apply]` previews or applies explicit tiered cleanup. It is dry-run by default and refuses `--apply` without an action flag.

Empty results are always explicit. `/lessons` and `/lessons pending` say `No pending lessons found.`; `/lessons verified` says `No verified lessons found.`; `/lessons all` says `No hot lessons found.` followed by the archived-count hint, including `Archived: 0 closed entries...` on an empty store. Every `lessons_search` result uses the title plus `No entries found.` instead of returning a terse sentinel.

Cleanup with no eligible entries says `Nothing to clean (dry run).` in preview mode and `Nothing to clean; no changes made.` when `--apply` selects action flags but finds no work; review-only and per-action zero counts remain visible. If eligible work exists but none matches the selected action flags, the report instead says no entries changed and explains that eligible work was not selected. Missing or unknown IDs for `show`, `approve`, `disable`, and `reopen` return `Unknown entry <id>`; omitted IDs, unknown flags, or invalid syntax return an explicit error with usage specific to `/lessons`, `/lessons-review`, or `/lessons-prune`.

## Web UI

The package ships a zero-build browser half in `client.js`, declared by `package.json` `exports["./client"]`, `files`, and `dsh.client` (`platform: "web"`, `immediately: true`, and `inject` for `@deepseek-ai/dsh-client-locale`, `@deepseek-ai/dsh-client-ui-sidebar`, and `@deepseek-ai/dsh-client-ui-layout`). The file has no third-party dependencies and registers through `window.__ModuleLoader__.load({ id: '@yimingng/dsh-lessons', factory(require) { ... } })`; its only module request is the browser-provided `react`, and it renders with `React.createElement` using native HTML elements and theme tokens only.

The page uses DSH's preferred global-panel extension path, not a right-sidebar tab:

- `sidebar.panellist` registers the left-sidebar item with `id: 'lessons'`, `order: 10`, a locale-aware `label: () => t('panel')`, and a notebook/check icon. The sidebar owns the row button, accessible name, selected state, and collapsed-rail tooltip.
- `main` registers the keyed full page with `key: 'lessons'`; DSH selects it when the sidebar item is clicked and preserves the current Session. The plugin never selects the panel or opens anything on load.

The **Lessons** page has a top summary bar (Pending, Approved, Verified, Retired, Recalls, Recoveries, Repeats after recall), a global Refresh action, inline error/success feedback, and three tabs:

- **Lessons**: status pills (`All`, `Pending`, `Approved / Verified`, `Retired`), a scope filter (`All scopes`, `Global`, `Workspace`), a debounced search box, and a master-detail list. Selecting a row loads its full structured fields, metadata, evidence, fingerprints, supersedes pointer, and recall telemetry. `Approve` asks for confirmation when the candidate supersedes a verified lesson, `Edit` opens the inline form (editing a verified lesson creates a pending revision through the store), and `Retire` asks for confirmation with an optional reason. `New lesson` opens the same inline form for creation.
- **Incidents**: a read-only recent tail of `incidents.jsonl` with time, tool, normalized signature summary, and call ID.
- **Cleanup**: shows active thresholds, optional expiry/archive action checkboxes, `Preview Cleanup` for a `planCleanup()` dry-run report, and `Apply Cleanup` only when the selected actions have eligible work. Applying sends an explicit `confirm: true`; nothing is written without it, and the preview plan is cleared after a successful apply so the same batch cannot be submitted twice.

Summary mapping: `candidate` counts plain pending candidates, `revision_pending` counts candidates with a `supersedes` pointer, `verified` counts current verified entries, `approved` counts entries with a verification timestamp or verified status (including entries later superseded or retired), and `retired` counts retired plus superseded entries. `scopes` counts workspace and global hot entries. Telemetry sums `stats.json` rows into `recalls` (`matches`), `postRecallFailures`, and `postRecallRecoveries`.

## Host RPC API

When the optional `connection` service exists, `registerLessonsRpc()` in `src/rpc.js` uses `ctx.inject(['connection'], ...)` and `connection.fetch.register(...)` to mount the exact route `POST /api/lessons/rpc` with a buffered request body. The route is registered as an effect and disposed with the plugin. Without `connection` the registration is simply skipped: tools, slash commands, capture, recall, and checkpoints continue to work.

Requests are JSON objects with an `action` field. Responses are JSON envelopes: `{ "ok": true, "result": ... }` or HTTP 400 with `{ "ok": false, "error": "..." }`. Every action delegates to the `LessonsStore` and shared readers:

| Action | Arguments | Result |
| --- | --- | --- |
| `summary` | none | Counts, scope split, summed `stats.json` telemetry, active cleanup thresholds, archived count. |
| `list` | optional `status` (`all`, `candidate`, `revision_pending`, `verified`, `retired`, `superseded`), `scope` (`all`, `global`, `workspace`), `query`, `limit` | Entries filtered through `store.list()` and ranked by `searchEntries()`. |
| `get` | `id` | Full hot or lazily read archived entry plus `archived` and its `stats.json` row. |
| `approve` | `id` | `store.approve(id)`; approving a revision also marks its verified predecessor `superseded`. |
| `retire` | `id`, optional `reason` string | `store.retire(id, { reason })`; the optional reason is appended as a `Retired: ...` evidence note while `retiredReason` is set to `manual`. |
| `record` | `entry` object | `store.recordCandidate(entry, { sessionId: 'lessons-ui' })` with the same validation and duplicate gate as `lessons_record`. |
| `update` | `id`, `entry` object | Same store method with the ID applied; editing a verified entry creates a linked pending revision. |
| `clean` | `apply`, `confirm`, `expireCandidates`, `archive` | Calls `store.clean()` with active thresholds. Dry-run is the default; `apply: true` is refused unless `confirm: true`, and applying with no action flag is refused by the store. Returns the result plus the formatted cleanup report. |
| `incidents` | optional `limit` (default 100, max 500) | Read-only normalized tail of `incidents.jsonl`, skipping malformed lines and never mutating the ledger. |

## Archive, lazy reads, restore, and cleanup

**Archive move.** `archiveEntry(id)` is queued and accepts only hot `retired` or `superseded` entries. It derives the UTC year from `retiredAt || updatedAt`, rejecting an invalid timestamp, refuses an existing archive copy or destination collision, creates `archive/<YYYY>/`, atomically renames the file, removes the hot-map entry only after the rename succeeds, invalidates archive coverage metadata, and regenerates `Lessons.md`. A regeneration warning does not undo the completed move.

**Lazy reads.** `readArchivedEntry(id)` scans strict `archive/<YYYY>/E-###.json` filenames on demand and reads one body without putting it in hot memory or caching it. `/lessons show E-###` labels an archived result with `[archived]`. A hot candidate revision whose `supersedes` target is archived renders its pointer normally and can be approved; an archived target is inactive history and is never fetched or overwritten by approval.

**Search.** `lessons_search` accepts optional `includeArchive:boolean` (default false). Ordinary search is hot and active-only and never reads `archive/`. With `includeArchive:true`, archived files are scanned lazily for that read, valid hits are tagged `[archived]`, and hot closed entries are included as history too; an explicit status/area/scope filter still applies. Ranking is deterministic by score, status priority, then recency, with numeric ID tie-break and the requested limit. An exact archived ID returns the labeled full detail. Search is read-only and never builds checkpoint coverage metadata or emits the document footer.

**Restore.** `restoreEntry(id)` accepts hot or archived closed entries only. It always produces `candidate`: clears `verifiedAt`, `retiredAt`, `retiredReason`, and `supersedes`; preserves ID, body, `createdAt`, `fingerprints`, provenance, `stats.json` history, and other content; bumps `updatedAt`; and appends one deduped evidence note recording prior status and prior supersedes, under the normal 20-item first-plus-latest cap. An archived restore first renames the file back into `entries/`, then atomically saves the restored object. If that save fails, it renames the file back to its archive path and leaves it closed; rollback failure is reported explicitly. A hot closed restore edits in place. Restoring invalidates archive coverage metadata and rebuilds the document. Because supersedes is cleared, normal approval refuses to double-verify an entry that exactly collides with an active verified lesson. Retire the replacement or restore the replacement's own revision flow instead.

**Tiered cleanup.** Dry-run is the default; nothing is written. Grouped output shows exact IDs, ages, closure timestamps, and delivered-match counts. The preview always warns that zero recall matches can mean prevention worked.

- `--expire-candidates` retires hot candidates untouched for `>= expireCandidateDays` (45) with `retiredReason:"expired-candidate"`, `retiredAt:now`, and `updatedAt:now`. It never touches verified entries.
- `--archive` archives already-closed hot entries with `now - (retiredAt || updatedAt) >= archiveClosedDays` (180). Candidates expired in the same batch have age zero and are not archived until a later run.
- Review only lists verified recall-only entries with missing `lastMatchedAt` or one strictly older than `staleVerifiedDays` (180). This uses cumulative telemetry's last-delivery timestamp, not a windowed count. These entries are never auto-mutated, even with `--apply`.

`--apply` requires at least one explicit action flag; `--apply` alone or any unknown flag is refused with no writes. With `--apply`, only selected action groups execute inside one queued batch (expire, then archive). Cleanup never changes verified entries. The document rebuilds once at the end if any authoritative change succeeded. No cleanup is scheduled automatically.

**Generated footer.** `Lessons.md` ends with exactly one line, `Archived: N closed entries in archive/`, where N counts only direct `archive/<four-digit-year>/E-<at-least-three-digits>.json` filenames. Temp suffixes, unrelated extensions, other years/directories, nested files, and near-miss IDs are ignored; a strict filename counts even if its body is corrupt, while lazy reads skip the corrupt body with a warning. The footer is never inserted into system prompts, recall notices, ordinary search text, or `/lessons show` output. `/lessons all` mentions the count only as a hint for cold history.

## Files and schemas

Default location: `%DSH_HOME%\lessons` (`~/.dsh/lessons` when unset). Everything is flat local files; there is no database or embedding index.

`Lessons.md` is the generated human-readable view. Startup rebuilds it from the hot structured entries, and entry changes rebuild it again. Set `dataDir` to choose a different store directory.

```text
incidents.jsonl        append-only redacted failures; ~2 MiB rotation with incidents.jsonl.1
entries/E-###.json     structured lessons, schemaVersion 1, hot store
state.json             {"schemaVersion":1,"nextId":42}
stats.json             {"schemaVersion":1,"entries":{"E-001":{"matches":3,"lastMatchedAt":"ISO-8601","postRecallFailures":0,"postRecallRecoveries":0}}}
Lessons.md             generated human-only view
archive/YYYY/E-###.json  cold closed entries; strict filenames count in the footer and IDs remain in counter initialization
```

All entry, generated-document, state, and stats writes use one in-process FIFO async queue in `src/store.js`. Each file is written to a unique temp sibling and renamed atomically. `incidents.jsonl` keeps its synchronous path: below the 2 MiB cap, `appendFileSync` writes only the new JSONL line rather than reading and rewriting the whole ledger. When adding the next line would exceed the cap, the current ledger is moved to `incidents.jsonl.1` and a new ledger starts with that line.

`nextId` means the next free ID. On startup a valid stored counter is reconciled with `max(storedNextId, highestHot + 1, highestArchive + 1)`; a missing or invalid counter starts at the maximum ID found plus one. It is never lowered. Creating an entry persists the incremented counter before publishing the entry. A failed entry write may leave an unused gap, which is preferable to reusing a reserved ID. Updates, approvals, retirement, and blocked duplicates do not allocate IDs.

`stats.json` records only delivered recall hints for verified entries. Candidate hints shown with `showCandidates:true` are never counted. Every row carries `matches`, `lastMatchedAt`, `postRecallFailures`, and `postRecallRecoveries`. `matches` and `lastMatchedAt` are cumulative delivery telemetry. `postRecallFailures` increments for each later failure of the same `tool::fingerprint` in the same real user turn after that verified entry was recalled. `postRecallRecoveries` increments at most once per turn per recalled entry when the same tool later succeeds without a prior repeat failure of that fingerprint. A success after a repeat failure is not counted as recovery, and acknowledgment changes checkpoint behavior without erasing telemetry. Outcome writes are isolated from capture errors and update only an existing verified delivery row.

All four fields are required nonnegative integers on load. A row missing either outcome counter or containing a malformed value is invalid, so `stats.json` is ignored with a warning and telemetry starts empty. Telemetry never edits entries or regenerates the prompt document. Rows for other or archived IDs are preserved when a different row updates the file. Corrupt, unreadable, or unwritable telemetry warns and is isolated: recall still delivers its hints, and the queue remains usable. Startup rebuilds `Lessons.md`; a regeneration failure warns without turning an already durable entry write into an error.

The store is single-writer only within one DSH Host process. Multiple Host processes configured against the same data directory are unsupported: there is no interprocess lockfile. Generated files and JSON state must not be edited while DSH is running; the running store does not hot-reload external edits.

## Configuration

All keys are optional fields on the plugin row. The plugin exports a Schemastery `Config` schema (peer `@deepseek-ai/schemastery` `^3.21.0`, provided by DSH) with defaults and bounds. Unknown keys are still rejected by the plugin's own settings resolver. Every field except `dataDir` is marked volatile, so DSH's settings service can edit it without reloading the plugin. The DSH `settings` service is optional: the plugin registers `settings.configure({ auto: false }, ctx.fiber)` from an optional `ctx.inject(['settings'], ...)` child so DSH does not synthesize a page next to Lessons' own.

| Field | Default | Behavior |
| --- | --- | --- |
| `dataDir` | `%DSH_HOME%/lessons` | Store root. |
| `capture`, `recall`, `checkpoint` | `true` | Enable those subsystems. |
| `showCandidates` | `false` | Recall matching candidates as unverified hypotheses; not counted in stats. |
| `maxRecallEntries` | `1` | Maximum hints attached to one failure. |
| `maxRecallChars` | `1200` | Whole-hint safety cap. |
| `recallMaxActualChars` | `240` | Per-field actual-result cap; 0 omits it. |
| `excludeTools` | `[]` | Anchored `*` patterns excluded from capture/recall; every `lessons_*` tool is always excluded. |
| `checkpointMinOccurrences` | `2` | Unacknowledged in-turn attempts for one `tool::fingerprint` required to qualify a checkpoint. Must be at least 1; 1 lets the first unacknowledged uncovered attempt qualify. |
| `checkpointWindowDays` | `30` | Rolling window for preloading/filtering specific incidents when counting distinct sessions. |
| `expireCandidateDays` | `45` | Untouched age threshold for `/lessons-prune --expire-candidates`; candidates only. |
| `archiveClosedDays` | `180` | Closed age threshold for `/lessons-prune --archive`; already retired/superseded only. |
| `staleVerifiedDays` | `180` | Review-only recall-only verified flag when lastMatchedAt is missing or strictly older. Never auto-mutated. |

### Settings page and live updates

The browser half registers `plugins.bundle.config` through the optional `configForms` service, keyed by both `@yimingng/dsh-lessons` and `lessons`. DSH keys that slot by the bundle's name as the profile lists it: a registry install uses the package name `@yimingng/dsh-lessons`, while a local link installed under the short name is listed as `lessons`. The form renders in the bundle's **Settings** tab (`Plugins → Lessons → Settings`); the plugin registers no `settings.section` or `settings.section.icon`, so the form does not appear as a section in the main Settings dialog. The form reads the Host entry namespace `lessons` through `ctx.configForms.get('lessons')`, edits a complete draft, and sends one `mutate` with `set` operations for changed volatile fields and the snapshot revision. Reset sends `unset` for fields present in the user layer. The Host validates the full Config and persists through the profile patch, so edits survive restart and are fenced against stale revisions. `dataDir` is ordinary (non-volatile) config and never appears in the form; changing it still requires a plugin reload.

Live values are read by the plugin on every event: capture, recall, and checkpoint listeners stay registered for the plugin's lifetime and check their current setting before acting; recall limits, `showCandidates`, `excludeTools`, and cleanup thresholds are read when used. The cross-session `IncidentWindow` is created lazily and rebuilt when the live `checkpointWindowDays` value changes.

The plugin registers no system prompt section.

## Skill firewall and limits

The installed `lessons` skill tells the model never to read generated or structured store files directly and to use `lessons_search`. This is guidance only. DSH has no read-path denylist covering built-in file/search/office/PTC/shell tools, so the skill is not a hard security boundary and the plugin adds no path guard.

- Capture does not infer failures from ordinary output that happens to look wrong. Aborted/denied calls are ignored. A third-party shell wrapper without a canonical numeric exit code has only a trailing `[exit code:N]` fallback.
- The checkpoint is quiet. It normally ignores incidents already covered by verified, candidate, or manually retired lessons, and generic fingerprints do not qualify from cross-session frequency. A pattern actually recalled earlier in the turn is the exception when it subsequently fails again unacknowledged: that produces a clearly labeled repeated-after-recall review, not a claim that the lesson was wrong. Generic fingerprints can qualify from repeated attempts within one turn. All incidents remain in the log.
- Specificity and distinct-session counting are heuristics, not proof of shared root cause. A distinctive error that recurs across unrelated sessions can produce a cautious advisory checkpoint.
- Cleanup is operator-triggered, never scheduled. Low recall counts are review signals only; prevention may be why matches are absent. Archive reads are lazy and validated, so corrupt cold files are skipped with warnings while remaining counted by strict filename. Cached coverage reflects the store's own archive/restore operations, not hand edits made while DSH is running.
- Matching uses lexical tokens and structured codes, not semantic embeddings. Vague signatures or missing tools can miss or over-recall.
- Structured envelopes and persistence are enforced by the plugin; truth of root cause and evidence is the model's claim until user approval. Approval is not a proof of correctness.
- Root-cause/fix prose is not comprehensively secret-redacted; keep it terse and secret-free as instructed. Incident normalization has targeted credential redaction.

## Package and directory naming

The npm package name is `@yimingng/dsh-lessons`, which is also the bundle patch's loader name and the browser module id. The bundle row id, exported host plugin name, and UI panel id are `lessons`; the repository directory is `dsh-lessons`. The tools are `lessons_search` and `lessons_record`, and the slash commands are `/lessons`, `/lessons-review`, and `/lessons-prune`. Install from npm with `dsh plugin --profile web add @yimingng/dsh-lessons`, from source with `dsh plugin --profile web add github:Lyagren/dsh-lessons`, or add a local checkout through **Plugins**.
