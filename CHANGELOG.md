# Changelog

All notable changes to Lessons are documented in this file.

## [0.2.0] - 2026-12-22

Initial release of Lessons.

### Added

- Local capture of tool failures in a rotating `incidents.jsonl` log with targeted redaction of common credential formats.
- Verified lesson recall with compact guidance attached to failing tool results and no system-prompt additions.
- A generated `Lessons.md` human-readable view that rebuilds from structured lessons at startup and after changes.
- Candidate lessons, human approval, linked revisions, and protection against duplicate verified entries.
- Repetition- and cross-session checkpoint gating, acknowledgment through recorded call IDs and fingerprints, and repeated-after-recall detection.
- Public scoped package identity `@lyagren/dsh-lessons`, with a public npm publish configuration and GitHub-source installation documented for the `web` profile.
- `lessons_search` and `lessons_record` agent tools with structured results and input validation.
- `/lessons`, `/lessons-review`, and `/lessons-prune` commands.
- A browser-based Lessons page for review, editing, incident inspection, and cleanup previews.
- Tiered, operator-triggered cleanup with candidate expiry, closed-entry archival, and zero-loss restore.
- Recall and post-recall outcome telemetry stored locally.
- English and Chinese plugin interface metadata.
- Apache License 2.0 licensing with author attribution and source headers.
