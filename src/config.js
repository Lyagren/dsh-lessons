// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import z from '@deepseek-ai/schemastery'
import { CLEANUP_DEFAULTS, DEFAULT_SETTINGS } from './defaults.js'

// Volatile fields are the ones the DSH Settings page can edit without reloading
// the plugin. dataDir stays ordinary: it is read once when the store opens.
export const Config = z.object({
  dataDir: z.string().description(
    'Directory that stores lessons, incidents, stats, and the generated Lessons.md. Defaults to %DSH_HOME%/lessons.',
  ),
  capture: z.boolean().default(DEFAULT_SETTINGS.capture).volatile().description(
    'Record normalized failures from direct tool calls as incidents.',
  ),
  recall: z.boolean().default(DEFAULT_SETTINGS.recall).volatile().description(
    'Attach matching approved lessons to failing tool results.',
  ),
  checkpoint: z.boolean().default(DEFAULT_SETTINGS.checkpoint).volatile().description(
    'Send a review notice when failures repeat, recur across sessions, or repeat after a recall.',
  ),
  showCandidates: z.boolean().default(DEFAULT_SETTINGS.showCandidates).volatile().description(
    'Also recall candidate lessons, marked as unverified hypotheses.',
  ),
  maxRecallEntries: z.number().step(1).min(1).default(DEFAULT_SETTINGS.maxRecallEntries).volatile().description(
    'Maximum number of lessons attached to one failing tool result.',
  ),
  maxRecallChars: z.number().step(1).min(100).default(DEFAULT_SETTINGS.maxRecallChars).volatile().description(
    'Maximum characters of lesson guidance attached to one failing tool result.',
  ),
  recallMaxActualChars: z.number().step(1).min(0).default(DEFAULT_SETTINGS.recallMaxActualChars).volatile().description(
    'Maximum characters of captured failure text included in a recall. 0 omits it.',
  ),
  checkpointMinOccurrences: z.number().step(1).min(1).default(DEFAULT_SETTINGS.checkpointMinOccurrences).volatile().description(
    'Failures in one turn required before a checkpoint notice. 1 checks the first unacknowledged failure.',
  ),
  checkpointWindowDays: z.number().step(1).min(1).default(DEFAULT_SETTINGS.checkpointWindowDays).volatile().description(
    'Days used for the cross-session recurrence window.',
  ),
  expireCandidateDays: z.number().step(1).min(0).default(CLEANUP_DEFAULTS.expireCandidateDays).volatile().description(
    'Days before an unapproved candidate may be expired by cleanup.',
  ),
  archiveClosedDays: z.number().step(1).min(0).default(CLEANUP_DEFAULTS.archiveClosedDays).volatile().description(
    'Days before a closed lesson may be archived by cleanup.',
  ),
  staleVerifiedDays: z.number().step(1).min(0).default(CLEANUP_DEFAULTS.staleVerifiedDays).volatile().description(
    'Days without recall before a verified lesson is reported as stale.',
  ),
  excludeTools: z.array(z.string()).default([]).volatile().description(
    'Tool-name patterns that Lessons ignores. Wildcards (*) are allowed.',
  ),
})
