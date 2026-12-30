# Changelog

All notable changes to Lessons are documented in this file.

## [0.5.0] - 2026-12-31

### Changed

- `lessons_record` accepts either one short string or an array of short strings for its list fields (`tools`, `codes`, `stepsToReproduce`, `fix`, `failedAttempts`, `nextTime`, `prevention`, and `evidence`), matching the store's existing normalization. `callIds` remains an array of strings.
- Clarified list-field input guidance in the tool schema, checkpoint notice, and lessons skill.
- Added regression tests for single-string and array record inputs, preview matching, and invalid values.

## [0.4.0] - 2026-12-28

### Added

- Registered a Lessons settings page under the Lessons bundle on the **Plugins** page (**Plugins → Lessons → Settings**), with localized English and Chinese labels. The form is keyed for both the npm package name and the short local-link bundle name. It is not added as a section in the main Settings dialog.
- Added a Schemastery `Config` schema for the plugin row, with defaults, validation, and descriptions for every option.
- Made capture, recall, checkpoint, recall-limit, cleanup-threshold, and excluded-tool settings live-editable without reloading the plugin.
- Added atomic Save with stale-revision handling and Reset-to-defaults for overridden settings.
- Lowered the minimum of `checkpointMinOccurrences` to 1 (default remains 2), allowing a checkpoint on the first unacknowledged uncovered failure.

### Changed

- `dataDir` remains a startup-only option and is not shown in the settings page.
- Declared `@deepseek-ai/schemastery` as an optional peer dependency, provided by DSH 0.4.
- Updated the README, plugin details, and implementation notes for the settings surface.

## [0.3.0] - 2026-12-27

Compatibility update for DeepSeek Harness 0.4.

### Changed

- Raised `engines.dsh` from `^0.3.0-rc.4` to `^0.4.0-rc.1`. Lessons now requires DSH 0.4.0-rc.1 and no longer loads on DSH 0.3.x.
- Verified the Host tools, commands, event hooks, working directory lookup, RPC route, and Web client slot registrations against the DSH 0.4.0-rc.1 APIs.

## [0.2.0] - 2026-12-22

Initial release of Lessons.

### Added

- Local capture of tool failures in a rotating `incidents.jsonl` log with targeted redaction of common credential formats.
- Verified lesson recall with compact guidance attached to failing tool results and no system-prompt additions.
- A generated `Lessons.md` human-readable view that rebuilds from structured lessons at startup and after changes.
- Candidate lessons, human approval, linked revisions, and protection against duplicate verified entries.
- Repetition- and cross-session checkpoint gating, acknowledgment through recorded call IDs and fingerprints, and repeated-after-recall detection.
- Scoped package identity `@yimingng/dsh-lessons`, with public npm, GitHub-source, and local-checkout installation documented for the `web` profile.
- `lessons_search` and `lessons_record` agent tools with structured results and input validation.
- `/lessons`, `/lessons-review`, and `/lessons-prune` commands.
- A browser-based Lessons page for review, editing, incident inspection, and cleanup previews.
- Tiered, operator-triggered cleanup with candidate expiry, closed-entry archival, and zero-loss restore.
- Recall and post-recall outcome telemetry stored locally.
- English and Chinese plugin interface metadata.
- Apache License 2.0 licensing with author attribution and source headers.
