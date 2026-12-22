// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { CLEANUP_DEFAULTS } from './defaults.js'
import { compareEntryIds } from './matcher.js'

export const DAY_MS = 24 * 60 * 60 * 1000

export function timestampMs(value) {
  if (typeof value !== 'string' || !value.trim()) return undefined
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function byId(a, b) {
  return compareEntryIds(a.id, b.id)
}

/** Read-only cleanup proposal from a snapshot of hot entries and telemetry. */
export function planCleanup(entries, stats, {
  now = Date.now(),
  expireCandidateDays = CLEANUP_DEFAULTS.expireCandidateDays,
  archiveClosedDays = CLEANUP_DEFAULTS.archiveClosedDays,
  staleVerifiedDays = CLEANUP_DEFAULTS.staleVerifiedDays,
} = {}) {
  const rows = stats?.entries ?? {}
  const wouldExpire = []
  const wouldArchive = []
  const reviewOnly = []

  for (const entry of entries) {
    const row = rows[entry.id]
    if (entry.status === 'candidate') {
      const updatedAtMs = timestampMs(entry.updatedAt)
      if (updatedAtMs !== undefined) {
        const ageMs = now - updatedAtMs
        if (ageMs >= expireCandidateDays * DAY_MS) {
          wouldExpire.push({
            id: entry.id,
            title: entry.title,
            ageDays: Math.floor(ageMs / DAY_MS),
            updatedAt: entry.updatedAt,
          })
        }
      }
    }
    if (entry.status === 'retired' || entry.status === 'superseded') {
      const closedAtMs = timestampMs(entry.retiredAt || entry.updatedAt)
      if (closedAtMs !== undefined) {
        const ageMs = now - closedAtMs
        if (ageMs >= archiveClosedDays * DAY_MS) {
          wouldArchive.push({
            id: entry.id,
            title: entry.title,
            status: entry.status,
            ageDays: Math.floor(ageMs / DAY_MS),
            closedAt: new Date(closedAtMs).toISOString(),
          })
        }
      }
    }
    if (entry.status === 'verified') {
      const lastMatchedMs = timestampMs(row?.lastMatchedAt)
      if (lastMatchedMs === undefined || now - lastMatchedMs > staleVerifiedDays * DAY_MS) {
        reviewOnly.push({
          id: entry.id,
          title: entry.title,
          lastMatchedAt: lastMatchedMs === undefined ? null : row.lastMatchedAt,
          daysSinceMatch: lastMatchedMs === undefined ? null : Math.floor((now - lastMatchedMs) / DAY_MS),
          matches: Number.isInteger(row?.matches) ? row.matches : 0,
        })
      }
    }
  }
  return {
    wouldExpire: wouldExpire.sort(byId),
    wouldArchive: wouldArchive.sort(byId),
    reviewOnly: reviewOnly.sort(byId),
  }
}
