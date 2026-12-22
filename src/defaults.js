// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

export const CLEANUP_DEFAULTS = Object.freeze({
  expireCandidateDays: 45,
  archiveClosedDays: 180,
  staleVerifiedDays: 180,
})

export const DEFAULT_SETTINGS = Object.freeze({
  capture: true,
  recall: true,
  checkpoint: true,
  showCandidates: false,
  maxRecallEntries: 1,
  maxRecallChars: 1200,
  recallMaxActualChars: 240,
  checkpointMinOccurrences: 2,
  checkpointWindowDays: 30,
  ...CLEANUP_DEFAULTS,
  excludeTools: Object.freeze([]),
})
