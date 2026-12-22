// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

const GENERIC_INCIDENT_TOKENS = new Set([
  'error', 'errors', 'err', 'failed', 'failure', 'fail', 'fatal', 'exception', 'unknown',
  'command', 'commands', 'cmd', 'process', 'shell', 'tool', 'tools', 'returned', 'return',
  'exit', 'exited', 'code', 'status', 'signal', 'terminated', 'killed', 'occurred', 'happened',
  'request', 'response', 'result', 'operation', 'target', 'source', 'message', 'output', 'because',
  'with', 'from', 'into', 'onto', 'upon', 'over', 'under', 'after', 'before', 'while', 'when', 'then', 'than',
  'that', 'this', 'these', 'those', 'were', 'been', 'being', 'have', 'has', 'had', 'should', 'would', 'could',
  'will', 'does', 'did', 'they', 'them', 'their', 'there', 'here', 'your', 'yours', 'between',
  'no', 'not', 'such', 'file', 'files', 'directory', 'directories', 'path', 'paths', 'found',
  'invalid', 'missing', 'denied', 'permission', 'timeout', 'timed', 'connection', 'refused',
  'enoent', 'eacces', 'eperm', 'etimedout', 'econnrefused', 'econnreset', 'eexist', 'enotdir',
  'eisdir', 'ebusy', 'enospc', 'enomem', 'einval', 'enosys', 'epipe', 'eagain',
])

const HASH = /^[0-9a-f]{64}$/i

export function isGenericIncidentToken(token) {
  const value = String(token ?? '').toLowerCase()
  return value.length < 2 || /^\d+$/.test(value) || GENERIC_INCIDENT_TOKENS.has(value)
}

export function incidentTokens(text) {
  return String(text ?? '').toLowerCase().match(/[a-z0-9]+/g) ?? []
}

/**
 * Heuristic gate for incident hashes that are safe to use as identities across
 * sessions or in fresh entries. It rejects generic normalized errors, not an
 * assertion that two occurrences share a root cause.
 */
export function isSpecificIncident({ signature, fingerprint } = {}) {
  if (typeof fingerprint !== 'string' || !HASH.test(fingerprint.trim())) return false
  const normalized = String(signature ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
  if (normalized.length < 20) return false
  return incidentTokens(normalized).some(token => token.length >= 4 && !isGenericIncidentToken(token))
}

export function isSpecificFingerprint(fingerprint) {
  return typeof fingerprint === 'string' && HASH.test(fingerprint.trim())
}
