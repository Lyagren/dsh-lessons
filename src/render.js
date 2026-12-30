// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { CLEANUP_DEFAULTS, DEFAULT_SETTINGS } from './defaults.js'
import { clip } from './normalize.js'
import { compareEntryIds } from './matcher.js'

function inline(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function tableCell(value) {
  return inline(value).replaceAll('|', '\\|')
}

function dateOnly(value) {
  return typeof value === 'string' && value.length >= 10 ? value.slice(0, 10) : ''
}

function list(items) {
  return (Array.isArray(items) ? items : []).map(inline).filter(Boolean)
}

function renderSteps(items, marker = '1.') {
  const values = list(items)
  if (values.length === 0) return '_Not recorded._'
  if (marker === '1.') return values.map((item, index) => `${index + 1}. ${item}`).join('\n')
  return values.map(item => `- ${item}`).join('\n')
}

export function renderEntry(entry, { includeStatus = false } = {}) {
  const lines = [`### ${entry.id} — ${inline(entry.title)}`, '']
  if (includeStatus) lines.push(`- **Status:** ${entry.status}`)
  if (entry.retiredReason) lines.push(`- **Retirement reason:** ${inline(entry.retiredReason)}`)
  lines.push(`- **Area:** ${inline(entry.area)}`)
  lines.push(`- **Scope:** ${entry.scope === 'workspace' ? `workspace: ${inline(entry.workspace)}` : inline(entry.scope)}`)
  if (entry.environment) lines.push(`- **Environment:** ${inline(entry.environment)}`)
  if (entry.tools?.length) lines.push(`- **Tools:** ${entry.tools.join(', ')}`)
  if (entry.codes?.length) lines.push(`- **Error codes:** ${entry.codes.join(', ')}`)
  lines.push(`- **Error signature:** ${inline(entry.signature)}`)
  if (entry.context) lines.push(`- **Context:** ${inline(entry.context)}`)
  lines.push('- **Steps to reproduce:**', '', renderSteps(entry.stepsToReproduce), '')
  lines.push(`- **Expected result:** ${entry.expectedResult ? inline(entry.expectedResult) : '_Not recorded._'}`)
  lines.push(`- **Actual result:** ${entry.actualResult ? inline(entry.actualResult) : '_Not recorded._'}`)
  lines.push(`- **Root cause:** ${inline(entry.rootCause)}`)
  const failed = list(entry.failedAttempts)
  if (failed.length > 0) lines.push(`- **What did not work:** ${failed.join('; ')}`)
  const verified = entry.status === 'verified' ? ` (verified ${dateOnly(entry.verifiedAt)})` : ''
  lines.push(`- **Fix${verified}:**`, '', renderSteps(entry.fix), '')
  lines.push('- **Next time instead:**', '', renderSteps(entry.nextTime, '-'), '')
  const prevention = list(entry.prevention)
  lines.push(`- **Prevention:** ${prevention.length > 0 ? prevention.join('; ') : '_None recorded._'}`)
  const evidence = (entry.evidence ?? []).map(item => inline(item?.note)).filter(Boolean)
  lines.push(`- **Evidence:** ${evidence.length > 0 ? evidence.join('; ') : '_None recorded._'}`)
  if (entry.supersedes) lines.push(`- **Proposed replacement for:** ${entry.supersedes}`)
  lines.push(`- **Updated:** ${inline(entry.updatedAt)}`, '')
  return lines.join('\n')
}

export function formatRecall(entry, {
  maxChars = DEFAULT_SETTINGS.maxRecallChars,
  maxActualChars = DEFAULT_SETTINGS.recallMaxActualChars,
} = {}) {
  const lines = [
    `[Lessons] A recorded failure matches this error: ${entry.id} — ${inline(entry.title)}.`,
    entry.status === 'verified'
      ? 'Status: approved. Use the verified fix below when it fits the current environment.'
      : 'Status: unverified candidate. Treat this only as a hypothesis, not as a confirmed fix.',
    `Likely cause: ${inline(entry.rootCause)}`,
  ]
  const actual = inline(entry.actualResult)
  if (actual && maxActualChars > 0) lines.push(`Previously observed: ${clip(actual, maxActualChars)}`)
  lines.push(
    'Fix:',
    renderSteps(entry.fix),
    'Next time instead:',
    renderSteps(entry.nextTime, '-'),
  )
  const prevention = list(entry.prevention)
  if (prevention.length > 0) lines.push(`Prevention: ${prevention.join('; ')}`)
  lines.push('This is guidance from a previous incident; confirm it applies before acting on it.')
  return clip(lines.join('\n'), maxChars)
}

export function formatCheckpoint(failures, { maxItems = 5 } = {}) {
  const visible = failures.slice(0, maxItems)
  const renderFailure = failure => {
    const count = failure.count > 1 ? ` (×${failure.count})` : ''
    const calls = Array.isArray(failure.callIds) && failure.callIds.length > 0
      ? ` [${failure.callIds.slice(0, 4).join(', ')}${failure.callIds.length > 4 ? ', …' : ''}]`
      : ''
    const recall = failure.repeatedAfterRecall === true
      ? ` — repeated after recall of ${inline(failure.recalledEntryId) || 'an earlier lesson'}`
      : ''
    return `- ${failure.tool}${count}: ${clip(inline(failure.signature), 180)}${calls}${recall}`
  }
  const repeatedFailures = failures.filter(failure => failure.repeatedAfterRecall === true)
  const repeated = visible.filter(failure => failure.repeatedAfterRecall === true)
  const uncovered = visible.filter(failure => failure.repeatedAfterRecall !== true)
  const items = []
  if (repeated.length > 0) {
    if (uncovered.length > 0) items.push('New or uncovered failures:', ...uncovered.map(renderFailure), '')
    items.push('Repeated after recall:', ...repeated.map(renderFailure))
  } else {
    items.push(...uncovered.map(renderFailure))
  }
  if (failures.length > maxItems) items.push(`- … and ${failures.length - maxItems} more`)
  const recalledEntryIds = [...new Set(repeatedFailures.map(failure => inline(failure.recalledEntryId)).filter(Boolean))]
  const lines = [
    '[Lessons: learning checkpoint]',
    `${failures.length} failure pattern${failures.length === 1 ? '' : 's'} qualified for review by repeating in this turn or recurring across sessions:`,
    ...items,
    '',
  ]
  const recordUncovered = 'If, and only if, you confirmed the root cause and verified the fix with an observed successful result, record the reusable lesson now with lessons_record. Write it as a compact bug report: stepsToReproduce (numbered actions that trigger the problem), expectedResult, actualResult, rootCause, fix, failedAttempts, nextTime, prevention, and evidence from the observed successful result. List fields accept one short string or an array of short strings. It is saved as a candidate until the user approves it with /lessons-review approve.'
  if (recalledEntryIds.length === 0) {
    lines.push(`The raw incident is already recorded for later review. ${recordUncovered}`)
  } else {
    lines.push('The raw incident is already recorded for later review.')
    lines.push(`The recalled lesson may be outdated or incomplete (${recalledEntryIds.join(', ')}). Do not record the same root cause or fix again. Only if you confirmed a different root cause and verified a different fix, propose a revision with lessons_record using that existing entry id (${recalledEntryIds.join(', ')}). The revision is saved as a candidate until the user approves it with /lessons-review approve.`)
    if (failures.some(failure => failure.repeatedAfterRecall !== true)) lines.push(`For any new or uncovered failure: ${recordUncovered}`)
  }
  lines.push('If the problem is unresolved, the cause is only a guess, or the failure was not reusable, do not call lessons_record; finish your normal answer. Never present a guess as a verified fix.')
  return lines.join('\n')
}

export function renderLessons(entries, {
  generatedAt = new Date().toISOString(),
  archivedCount = 0,
} = {}) {
  const byId = [...entries].sort((a, b) => compareEntryIds(a.id, b.id))
  const verified = byId.filter(entry => entry.status === 'verified')
  const candidates = byId.filter(entry => entry.status === 'candidate')
  const history = byId.filter(entry => entry.status === 'retired' || entry.status === 'superseded')
  const out = [
    '# Lessons',
    '',
    '> Generated by the lessons plugin. Do not edit this file by hand; it is rebuilt from the structured entries whenever one changes.',
    '',
    `Generated: ${generatedAt}`,
    '',
    '## Index',
    '',
  ]
  out.push('| ID | Status | Area | Failure signature | Scope |', '| --- | --- | --- | --- | --- |')
  if (byId.length === 0) out.push('| — | — | — | No entries yet | — |')
  for (const entry of byId) {
    const scope = entry.scope === 'workspace' ? `workspace: ${entry.workspace}` : entry.scope
    out.push(`| ${entry.id} | ${entry.status} | ${tableCell(entry.area)} | ${tableCell(entry.signature)} | ${tableCell(scope)} |`)
  }
  out.push('', '## Approved entries', '')
  if (verified.length === 0) out.push('_No approved entries yet._', '')
  for (const entry of verified) out.push(renderEntry(entry), '')
  out.push('## Pending candidates', '')
  if (candidates.length === 0) out.push('_No candidates awaiting review._', '')
  else out.push('Approve with `/lessons-review approve <id>`; disable with `/lessons-review disable <id>`.', '')
  for (const entry of candidates) out.push(renderEntry(entry, { includeStatus: true }), '')
  if (history.length > 0) {
    out.push('## Retired and superseded', '')
    for (const entry of history) out.push(`- **${entry.id} — ${inline(entry.title)}** (${entry.status})`)
    out.push('')
  }
  out.push(`Archived: ${archivedCount} closed entries in archive/`)
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`
}

export function renderEntryList(entries, { title = 'Lessons entries', emptyMessage = 'No entries found.' } = {}) {
  const lines = [`${title}:`]
  if (entries.length === 0) {
    lines.push(emptyMessage)
    return lines.join('\n')
  }
  for (const entry of entries) {
    const archived = entry.archived === true ? ' [archived]' : ''
    lines.push(`- ${entry.id} [${entry.status}]${archived} ${inline(entry.title)} — ${inline(entry.area)}: ${clip(inline(entry.signature), 120)}`)
  }
  return lines.join('\n')
}

function cleanupReviewLines(items) {
  if (items.length === 0) return ['- none']
  return items.map(item => {
    const delivery = item.lastMatchedAt === null
      ? 'no recall delivery recorded'
      : `last matched ${item.daysSinceMatch} days ago at ${inline(item.lastMatchedAt)}`
    return `- ${item.id} — ${inline(item.title)} (${delivery}; delivered matches ${item.matches})`
  })
}

export function formatCleanupReport(result, { applied = false } = {}) {
  const { plan } = result
  const lines = []
  const warning = 'Warning: zero recall matches can mean prevention worked, not that a recalled lesson is useless. Review before cleanup.'
  const eligible = plan.wouldExpire.length + plan.wouldArchive.length
  if (applied && result.applyRequested) {
    lines.push(`Lessons — cleanup applied at ${result.nowIso}`, warning, '')
    if (eligible === 0) lines.push('Nothing to clean; no changes made.', '')
    const ids = list => list.length > 0 ? list.join(', ') : 'none'
    lines.push(`Expired candidates (${result.applied.expired.length}): ${ids(result.applied.expired)}`)
    lines.push(`Archived (${result.applied.archived.length}): ${ids(result.applied.archived)}`)
    if (!result.changed && eligible > 0) lines.push('No entries changed; none of the eligible work matched the selected action flags for this run.')
    lines.push('', `Review only — never auto-mutated (${plan.reviewOnly.length}):`)
    lines.push(...cleanupReviewLines(plan.reviewOnly))
    return lines.join('\n')
  }
  lines.push('Lessons — cleanup preview (dry run; no changes)', warning, '')
  if (eligible === 0) lines.push('Nothing to clean (dry run).', '')
  lines.push(`Would expire — candidates untouched at least ${result.thresholds?.expireCandidateDays ?? CLEANUP_DEFAULTS.expireCandidateDays} days (${plan.wouldExpire.length}):`)
  if (plan.wouldExpire.length === 0) lines.push('- none')
  for (const item of plan.wouldExpire) {
    lines.push(`- ${item.id} — ${inline(item.title)} (age ${item.ageDays} days; updated ${inline(item.updatedAt)})`)
  }
  lines.push('', `Would archive — retired/superseded closed at least ${result.thresholds?.archiveClosedDays ?? CLEANUP_DEFAULTS.archiveClosedDays} days (${plan.wouldArchive.length}):`)
  if (plan.wouldArchive.length === 0) lines.push('- none')
  for (const item of plan.wouldArchive) {
    lines.push(`- ${item.id} — ${inline(item.title)} [${item.status}] (closed ${item.ageDays} days ago; closed at ${inline(item.closedAt)})`)
  }
  lines.push('', `Review only — recall-only verified with missing or stale recall delivery, older than ${result.thresholds?.staleVerifiedDays ?? CLEANUP_DEFAULTS.staleVerifiedDays} days (${plan.reviewOnly.length}); never auto-mutated:`)
  lines.push(...cleanupReviewLines(plan.reviewOnly))
  return lines.join('\n')
}
