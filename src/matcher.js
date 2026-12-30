// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { isGenericIncidentToken, isSpecificFingerprint } from './specificity.js'

const STOPWORDS = new Set([
  'the', 'a', 'an', 'to', 'of', 'in', 'on', 'for', 'and', 'or', 'is', 'are', 'was', 'were',
  'with', 'from', 'at', 'as', 'by', 'this', 'that', 'it', 'be', 'been', 'being', 'not', 'no',
  'do', 'did', 'does', 'have', 'has', 'had', 'can', 'could', 'should', 'would', 'will', 'your',
  'you', 'into', 'than', 'then', 'when', 'while', 'after', 'before', 'there', 'here',
])

export function tokenize(text) {
  const words = String(text ?? '').toLowerCase().match(/[a-z0-9]+/g) ?? []
  return new Set(words.filter(word => word.length >= 2 && !STOPWORDS.has(word)))
}

export function entryNumber(id) {
  return Number.parseInt(String(id ?? '').replace(/^E-/, ''), 10) || 0
}

export function compareEntryIds(a, b) {
  return entryNumber(a) - entryNumber(b) || String(a).localeCompare(String(b))
}

export function signatureTokenSet(text) {
  return new Set([...tokenize(text)].filter(token => !isGenericIncidentToken(token)))
}

export function overlapCount(a, b) {
  let count = 0
  for (const token of a) if (b.has(token)) count += 1
  return count
}

export function jaccard(a, b) {
  const union = new Set([...a, ...b]).size
  return union === 0 ? 0 : overlapCount(a, b) / union
}

export function normalizedTools(tools) {
  const values = typeof tools === 'string' ? [tools] : Array.isArray(tools) ? tools : []
  return [...new Set(values.filter(value => typeof value === 'string').map(value => value.trim().toLowerCase()).filter(Boolean))].sort()
}

export function toolsOverlap(a, b) {
  const right = new Set(normalizedTools(b))
  return normalizedTools(a).some(tool => right.has(tool))
}

/** Strict advisory duplicate detector. It never decides identity or merges entries. */
export function findDuplicateCandidates(entries, draft, { max = 3 } = {}) {
  const draftSignature = String(draft.signature ?? '').toLowerCase()
  const draftTokens = signatureTokenSet(draftSignature)
  const draftTools = normalizedTools(draft.tools)
  const fingerprints = new Set((draft.fingerprints ?? []).filter(isSpecificFingerprint).map(value => value.toLowerCase()))
  const matches = []
  for (const entry of entries) {
    if (entry.status !== 'verified' && entry.status !== 'candidate') continue
    const sharedFingerprint = (entry.fingerprints ?? []).some(fp => fingerprints.has(String(fp).toLowerCase()))
    const entryTokens = signatureTokenSet(entry.signature)
    const shared = overlapCount(draftTokens, entryTokens)
    const similarity = jaccard(draftTokens, entryTokens)
    const toolsRule = draftTools.length === 0 || normalizedTools(entry.tools).length === 0
      ? true
      : toolsOverlap(draftTools, entry.tools)
    const tokenMatch = shared >= 3 && similarity >= 0.60 && toolsRule
    if (!sharedFingerprint && !tokenMatch) continue
    matches.push({ entry, sharedFingerprint, similarity })
  }
  return matches
    .sort((a, b) => Number(b.sharedFingerprint) - Number(a.sharedFingerprint)
      || b.similarity - a.similarity
      || compareEntryIds(a.entry.id, b.entry.id))
    .slice(0, Math.max(1, Math.floor(max)))
    .map(({ entry }) => ({
      id: entry.id,
      status: entry.status,
      title: entry.title,
      tools: Array.isArray(entry.tools) ? [...entry.tools] : [],
      signature: entry.signature,
    }))
}

function normalizePath(value) {
  return String(value ?? '').replaceAll('/', '\\').replace(/\\+$/, '').toLowerCase()
}

export function scopeMatches(entry, cwd) {
  if (entry.scope === 'workspace') {
    return Boolean(cwd && entry.workspace && normalizePath(cwd) === normalizePath(entry.workspace))
  }
  return entry.scope === 'global'
}

function toolsMatch(entry, tool) {
  if (!Array.isArray(entry.tools) || entry.tools.length === 0) return true
  if (!tool) return false
  return entry.tools.some(item => item.toLowerCase() === String(tool).toLowerCase())
}

export function scoreEntry(entry, failure) {
  if (!toolsMatch(entry, failure.tool)) return 0
  let score = Array.isArray(entry.tools) && entry.tools.length > 0 ? 3 : 0
  const codes = new Set((entry.codes ?? []).map(code => String(code).toLowerCase()))
  const code = failure.code ? String(failure.code).toLowerCase() : undefined
  if (code && codes.has(code)) score += 120

  const haystack = String(failure.text ?? '').toLowerCase()
  const signature = String(entry.signature ?? '').toLowerCase()
  if (signature.length >= 4 && haystack.includes(signature)) {
    score += 100 + Math.min(40, signature.length / 8)
  } else {
    const entryTokens = tokenize(signature)
    const failureTokens = tokenize(haystack)
    const overlap = overlapCount(entryTokens, failureTokens)
    const ratio = entryTokens.size > 0 ? overlap / entryTokens.size : 0
    if (overlap >= 2 && ratio >= 0.5) score += 20 + overlap * 4
  }
  return score >= 20 ? score : 0
}

export function matchEntries(entries, failure, { max = 1, cwd, includeCandidates = false } = {}) {
  const limit = Math.max(1, Math.floor(max))
  return entries
    .filter(entry => entry.status === 'verified' || (includeCandidates && entry.status === 'candidate'))
    .filter(entry => scopeMatches(entry, cwd))
    .map(entry => ({ entry, score: scoreEntry(entry, failure) + (entry.status === 'verified' ? 0.5 : 0) }))
    .filter(item => item.score >= 20)
    .sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id))
    .slice(0, limit)
    .map(item => item.entry)
}

function entrySearchText(entry) {
  return [
    entry.id, entry.title, entry.area, entry.signature, entry.rootCause,
    entry.expectedResult, entry.actualResult, ...(entry.stepsToReproduce ?? []),
    ...(entry.fix ?? []), ...(entry.nextTime ?? []), ...(entry.prevention ?? []), ...(entry.codes ?? []),
  ].join(' ')
}

export function searchEntries(entries, { query = '', status, area, scope, limit = 10, includeArchive = false } = {}) {
  const tokens = [...tokenize(query)]
  const wantedStatus = status && status !== 'all' ? status : undefined
  const includeHistory = status === 'all' || includeArchive === true
  const scored = []
  for (const entry of entries) {
    if (wantedStatus && entry.status !== wantedStatus) continue
    if (!wantedStatus && !includeHistory && !['verified', 'candidate'].includes(entry.status)) continue
    if (area && String(entry.area ?? '').toLowerCase() !== String(area).toLowerCase()) continue
    if (scope && entry.scope !== scope) continue
    let score = 0
    if (tokens.length > 0) {
      const haystack = entrySearchText(entry).toLowerCase()
      const words = new Set(haystack.match(/[a-z0-9]+/g) ?? [])
      for (const token of tokens) {
        if (words.has(token)) score += 2
        else if (token.length >= 4 && haystack.includes(token)) score += 1
      }
      if (String(entry.signature ?? '').toLowerCase().includes(query.trim().toLowerCase())) score += 5
      if (score === 0) continue
    }
    scored.push({ entry, score })
  }
  const statusRank = { verified: 0, candidate: 1, retired: 2, superseded: 3 }
  return scored
    .sort((a, b) => b.score - a.score
      || (statusRank[a.entry.status] ?? 9) - (statusRank[b.entry.status] ?? 9)
      || String(b.entry.updatedAt ?? '').localeCompare(String(a.entry.updatedAt ?? ''))
      || compareEntryIds(a.entry.id, b.entry.id))
    .slice(0, Math.max(1, Math.floor(limit)))
    .map(item => item.entry)
}
