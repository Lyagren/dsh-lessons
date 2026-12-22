// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { normalizedTools } from './matcher.js'
import { normalizeSignature } from './normalize.js'
import { isSpecificIncident } from './specificity.js'

const COVERING_STATUS = new Set(['verified', 'candidate', 'retired'])

/**
 * Whether a recorded lesson already accounts for an incident and should
 * suppress another learning checkpoint. Expired-candidate retirement is not
 * deliberate coverage; superseded entries are covered only through a current
 * replacement.
 */
export function entryCoversIncident(entry, failure) {
  if (!entry || !failure || !COVERING_STATUS.has(entry.status)) return false
  if (entry.status === 'retired' && entry.retiredReason === 'expired-candidate') return false
  if (isSpecificIncident(failure)) {
    const fingerprint = String(failure.fingerprint).toLowerCase()
    if ((entry.fingerprints ?? []).some(value => String(value).toLowerCase() === fingerprint)) return true
  }
  const tool = String(failure.tool ?? '').toLowerCase()
  if (!tool || !normalizedTools(entry.tools).includes(tool)) return false
  return entry.signature === normalizeSignature(failure.signature)
}

/** Shared status/reason rule for hot entries and the lazy archive metadata index. */
export function coversIncident(entries, failure) {
  return entries.some(entry => entryCoversIncident(entry, failure))
}
