// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import {
  appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync,
} from 'node:fs'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { CLEANUP_DEFAULTS } from './defaults.js'
import { normalizeSignature } from './normalize.js'
import { renderLessons, renderEntry } from './render.js'
import { compareEntryIds, findDuplicateCandidates, normalizedTools, searchEntries } from './matcher.js'
import { isSpecificFingerprint, isSpecificIncident } from './specificity.js'
import { coversIncident as entriesCoverIncident } from './coverage.js'
import { planCleanup } from './cleanup.js'

const ENTRY_FILE = /^E-(\d+)\.json$/
const ARCHIVE_FILE = /^E-\d{3,}\.json$/
const ARCHIVE_YEAR = /^\d{4}$/
const MAX_INCIDENT_BYTES = 2 * 1024 * 1024
const MAX_EVIDENCE = 20
const MAX_FINGERPRINTS = 20
const VALID_STATUS = new Set(['candidate', 'verified', 'retired', 'superseded'])
const VALID_RETIRED_REASON = new Set(['manual', 'expired-candidate'])
const HASH = /^[0-9a-f]{64}$/i

export function resolveDataDir(configured) {
  if (typeof configured === 'string' && configured.trim()) {
    const value = configured.trim()
    if (value === '~') return homedir()
    if (value.startsWith('~/') || value.startsWith('~\\')) return resolve(homedir(), value.slice(2))
    return resolve(value)
  }
  const home = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh')
  return join(home, 'lessons')
}

export function normalizeEntryId(value) {
  const match = /^e-?(\d+)$/i.exec(String(value ?? '').trim())
  if (!match) return undefined
  return `E-${match[1].padStart(3, '0')}`
}

function stringValue(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function stringArray(value) {
  if (Array.isArray(value)) return value.map(stringValue).filter(Boolean)
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  return []
}

function uniqueStrings(values) {
  const seen = new Set()
  const out = []
  for (const value of values) {
    const key = value.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(value)
  }
  return out
}

function trimOldest(values, maximum) {
  return values.length > maximum ? [values[0], ...values.slice(-(maximum - 1))] : values
}

function evidenceNote(item) {
  return String(item?.note ?? '').trim()
}

function mergeEvidence(previous, incoming) {
  const seen = new Set()
  const merged = []
  for (const item of [...(Array.isArray(previous) ? previous : []), ...incoming]) {
    const note = evidenceNote(item)
    if (!note || seen.has(note)) continue
    seen.add(note)
    merged.push({ ...item, note })
  }
  return trimOldest(merged, MAX_EVIDENCE)
}

function mergeFingerprints(previous, incoming) {
  const out = []
  const seen = new Set()
  for (const value of [...(Array.isArray(previous) ? previous : []), ...incoming]) {
    if (!isSpecificFingerprint(value)) continue
    const fingerprint = value.toLowerCase()
    if (seen.has(fingerprint)) continue
    seen.add(fingerprint)
    out.push(fingerprint)
  }
  return trimOldest(out, MAX_FINGERPRINTS)
}

function proposedFingerprints(incidents) {
  const out = []
  for (const incident of Array.isArray(incidents) ? incidents : []) {
    if (incident && typeof incident === 'object' && isSpecificIncident(incident)) {
      out.push(String(incident.fingerprint).trim().toLowerCase())
    }
  }
  return mergeFingerprints([], out)
}

function validateLoaded(value, expectedId) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'not an object'
  if (value.schemaVersion !== 1) return `unsupported schemaVersion ${String(value.schemaVersion)}`
  if (value.id !== expectedId) return 'id does not match filename'
  if (!VALID_STATUS.has(value.status)) return `unknown status ${String(value.status)}`
  if (value.scope !== 'global' && value.scope !== 'workspace') return `unknown scope ${String(value.scope)}`
  if (typeof value.title !== 'string' || typeof value.signature !== 'string') return 'missing title or signature'
  if (value.retiredReason !== undefined && value.retiredReason !== null && !VALID_RETIRED_REASON.has(value.retiredReason)) return 'invalid retiredReason'
  if (value.fingerprints !== undefined && (!Array.isArray(value.fingerprints) || value.fingerprints.some(fp => typeof fp !== 'string' || !HASH.test(fp)))) return 'invalid fingerprints'
  return undefined
}

function sameToolSet(a, b) {
  const left = normalizedTools(a)
  const right = normalizedTools(b)
  return left.length === right.length && left.every((value, index) => value === right[index])
}

export class LessonsStore {
  #tail = Promise.resolve()
  #tempSequence = 0
  #archiveCoverage = undefined

  constructor(dataDir, options = {}) {
    this.dataDir = resolve(dataDir)
    this.entriesDir = join(this.dataDir, 'entries')
    this.archiveDir = join(this.dataDir, 'archive')
    this.incidentFile = join(this.dataDir, 'incidents.jsonl')
    this.lessonsFile = join(this.dataDir, 'Lessons.md')
    this.stateFile = join(this.dataDir, 'state.json')
    this.statsFile = join(this.dataDir, 'stats.json')
    this.onWarning = options.onWarning
    this.onRestoreSave = options.onRestoreSave
    this.entries = new Map()
    this.diagnostics = []
    this.nextNumber = 1
    this.stats = { schemaVersion: 1, entries: {} }
    this.lessonsGenerationCount = 0
    this.readyPromise = Promise.resolve()
    this.#stateNeedsWrite = true
  }

  #stateNeedsWrite

  #warn(error) {
    const message = error instanceof Error ? error.message : String(error)
    if (typeof this.onWarning === 'function') {
      try { this.onWarning(message) } catch {}
    } else {
      console.warn(`[lessons] ${message}`)
    }
  }

  #enqueue(task) {
    const run = this.#tail.then(task)
    this.#tail = run.then(() => undefined, () => undefined)
    return run
  }

  async #writeAtomic(file, text) {
    await mkdir(dirname(file), { recursive: true })
    const temp = `${file}.${process.pid}.${++this.#tempSequence}.tmp`
    try {
      await writeFile(temp, text, { encoding: 'utf8', flag: 'wx' })
      await rename(temp, file)
    } catch (error) {
      try { await rm(temp, { force: true }) } catch {}
      throw error
    }
  }

  #archiveFiles() {
    if (!existsSync(this.archiveDir)) return []
    const files = []
    for (const year of readdirSync(this.archiveDir, { withFileTypes: true })) {
      if (!year.isDirectory() || !ARCHIVE_YEAR.test(year.name)) continue
      for (const name of readdirSync(join(this.archiveDir, year.name)).sort()) {
        if (!ARCHIVE_FILE.test(name)) continue
        files.push({
          year: year.name,
          name,
          id: normalizeEntryId(name.slice(0, -5)),
          path: join(this.archiveDir, year.name, name),
        })
      }
    }
    return files
  }

  #highestArchiveId() {
    return this.#archiveFiles().reduce((highest, file) => Math.max(highest, Number.parseInt(file.id.slice(2), 10)), 0)
  }

  #loadState(highestHot, highestArchive) {
    if (!existsSync(this.stateFile)) {
      this.nextNumber = Math.max(highestHot, highestArchive) + 1
      this.#stateNeedsWrite = true
      return
    }
    try {
      const value = JSON.parse(readFileSync(this.stateFile, 'utf8').replace(/^\uFEFF/, ''))
      if (!value || value.schemaVersion !== 1 || !Number.isInteger(value.nextId) || value.nextId < 1) {
        throw new Error('invalid state.json schema')
      }
      this.nextNumber = Math.max(value.nextId, highestHot + 1, highestArchive + 1)
      this.#stateNeedsWrite = this.nextNumber !== value.nextId
    } catch (error) {
      this.nextNumber = Math.max(highestHot, highestArchive) + 1
      this.#stateNeedsWrite = true
      this.#warn(`state.json is unreadable or invalid (${error instanceof Error ? error.message : String(error)}); recomputed nextId ${this.nextNumber}`)
    }
  }

  #loadStats() {
    this.stats = { schemaVersion: 1, entries: {} }
    if (!existsSync(this.statsFile)) return
    try {
      const value = JSON.parse(readFileSync(this.statsFile, 'utf8').replace(/^\uFEFF/, ''))
      if (!value || value.schemaVersion !== 1 || !value.entries || typeof value.entries !== 'object' || Array.isArray(value.entries)) {
        throw new Error('invalid stats.json schema')
      }
      const entries = {}
      for (const [key, row] of Object.entries(value.entries)) {
        const id = normalizeEntryId(key)
        if (!id || id !== key || !row || !Number.isInteger(row.matches) || row.matches < 0
          || typeof row.lastMatchedAt !== 'string' || !Number.isFinite(Date.parse(row.lastMatchedAt))) {
          throw new Error(`invalid stats row ${key}`)
        }
        if (!Number.isInteger(row.postRecallFailures) || row.postRecallFailures < 0
          || !Number.isInteger(row.postRecallRecoveries) || row.postRecallRecoveries < 0) {
          throw new Error(`invalid stats row ${key}`)
        }
        entries[id] = {
          matches: row.matches,
          lastMatchedAt: row.lastMatchedAt,
          postRecallFailures: row.postRecallFailures,
          postRecallRecoveries: row.postRecallRecoveries,
        }
      }
      this.stats = { schemaVersion: 1, entries }
    } catch (error) {
      this.#warn(`stats.json is unreadable or invalid (${error instanceof Error ? error.message : String(error)}); recall telemetry starts empty`)
    }
  }

  init() {
    mkdirSync(this.entriesDir, { recursive: true })
    this.entries.clear()
    this.diagnostics = []
    let highestHot = 0
    for (const name of readdirSync(this.entriesDir)) {
      if (!ENTRY_FILE.test(name)) continue
      const expected = normalizeEntryId(name.slice(0, -5))
      try {
        const value = JSON.parse(readFileSync(join(this.entriesDir, name), 'utf8').replace(/^\uFEFF/, ''))
        const problem = validateLoaded(value, expected)
        if (problem) {
          this.diagnostics.push(`${name}: ${problem}`)
          continue
        }
        this.entries.set(value.id, value)
        highestHot = Math.max(highestHot, Number.parseInt(value.id.slice(2), 10))
      } catch (error) {
        this.diagnostics.push(`${name}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    const highestArchive = this.#highestArchiveId()
    this.#loadState(highestHot, highestArchive)
    this.#loadStats()
    const stateTask = this.#enqueue(async () => {
      if (this.#stateNeedsWrite) await this.#writeStateNow()
    })
    stateTask.catch(error => this.#warn(`could not initialize state.json: ${error instanceof Error ? error.message : String(error)}`))
    const lessonsTask = this.#enqueue(() => this.#regenerateNow())
    this.readyPromise = Promise.allSettled([stateTask, lessonsTask]).then(() => undefined)
    return this
  }

  ready() {
    return this.readyPromise
  }

  async #writeStateNow() {
    await this.#writeAtomic(this.stateFile, `${JSON.stringify({ schemaVersion: 1, nextId: this.nextNumber }, null, 2)}\n`)
    this.#stateNeedsWrite = false
  }

  async #reserveNextId() {
    const id = this.nextNumber
    await this.#writeAtomic(this.stateFile, `${JSON.stringify({ schemaVersion: 1, nextId: id + 1 }, null, 2)}\n`)
    this.nextNumber = id + 1
    this.#stateNeedsWrite = false
    return id
  }

  list({ status, area, scope } = {}) {
    return [...this.entries.values()]
      .filter(entry => !status || status === 'all' || entry.status === status)
      .filter(entry => !area || String(entry.area ?? '').toLowerCase() === String(area).toLowerCase())
      .filter(entry => !scope || entry.scope === scope)
      .sort((a, b) => compareEntryIds(a.id, b.id))
  }

  get(id) {
    const normalized = normalizeEntryId(id)
    return normalized ? this.entries.get(normalized) : undefined
  }

  entryFile(id) {
    return join(this.entriesDir, `${id}.json`)
  }

  async #save(entry) {
    await this.#writeAtomic(this.entryFile(entry.id), `${JSON.stringify(entry, null, 2)}\n`)
    this.entries.set(entry.id, entry)
  }

  async #regenerateNow(generatedAt = new Date().toISOString()) {
    try {
      await this.#writeAtomic(this.lessonsFile, renderLessons(this.list(), {
        generatedAt,
        archivedCount: this.#archiveFiles().length,
      }))
      this.lessonsGenerationCount += 1
      return true
    } catch (error) {
      this.#warn(`could not rebuild Lessons.md: ${error instanceof Error ? error.message : String(error)}`)
      return false
    }
  }

  regenerate(generatedAt = new Date().toISOString()) {
    return this.#enqueue(() => this.#regenerateNow(generatedAt))
  }

  async #persistThenRegenerate(entry, now) {
    await this.#save(entry)
    await this.#regenerateNow(now)
    return entry
  }

  recordCandidate(data, meta = {}) {
    return this.#enqueue(() => this.#recordCandidateNow(data, meta))
  }

  async #recordCandidateNow(data, meta) {
    const now = new Date().toISOString()
    const title = stringValue(data.title)
    const area = stringValue(data.area)
    const signature = normalizeSignature(stringValue(data.signature))
    const stepsToReproduce = stringArray(data.stepsToReproduce)
    const expectedResult = stringValue(data.expectedResult)
    const actualResult = stringValue(data.actualResult)
    const rootCause = stringValue(data.rootCause)
    const fix = stringArray(data.fix)
    const nextTime = stringArray(data.nextTime)
    const evidenceNotes = stringArray(data.evidence)
    const scope = stringValue(data.scope) || 'global'
    const workspace = stringValue(data.workspace ?? meta.workspace)
    const missing = []
    if (!title) missing.push('title')
    if (!area) missing.push('area')
    if (!signature) missing.push('signature')
    if (stepsToReproduce.length === 0) missing.push('stepsToReproduce')
    if (!expectedResult) missing.push('expectedResult')
    if (!actualResult) missing.push('actualResult')
    if (!rootCause) missing.push('rootCause')
    if (fix.length === 0) missing.push('fix')
    if (nextTime.length === 0) missing.push('nextTime')
    if (evidenceNotes.length === 0) missing.push('evidence')
    if (scope !== 'global' && scope !== 'workspace') missing.push('scope (global or workspace)')
    if (scope === 'workspace' && !workspace) missing.push('workspace (required for workspace scope)')
    if (missing.length > 0) throw new Error(`lessons_record: invalid or missing ${missing.join(', ')}`)

    const tools = uniqueStrings(stringArray(data.tools))
    const codes = uniqueStrings(stringArray(data.codes))
    const dates = evidenceNotes.map(note => ({ note, date: now }))
    const proposed = proposedFingerprints(meta.incidentFingerprints)
    const fields = {
      title,
      area,
      scope,
      workspace: scope === 'workspace' ? workspace : undefined,
      environment: stringValue(data.environment) || undefined,
      context: stringValue(data.context) || undefined,
      signature,
      tools,
      codes,
      stepsToReproduce,
      expectedResult,
      actualResult,
      rootCause,
      fix,
      failedAttempts: stringArray(data.failedAttempts),
      nextTime,
      prevention: stringArray(data.prevention),
      updatedAt: now,
    }
    const provenance = {}
    if (meta.sessionId !== undefined) provenance.sessionId = String(meta.sessionId)
    if (meta.callId !== undefined) provenance.callId = String(meta.callId)
    if (Object.keys(provenance).length > 0) provenance.date = now

    let existing
    if (data.id) {
      const normalized = normalizeEntryId(data.id)
      if (!normalized) throw new Error(`lessons_record: invalid entry id ${String(data.id)}`)
      existing = this.entries.get(normalized)
      if (!existing) throw new Error(`lessons_record: unknown entry ${String(data.id)}`)
      if (existing.status === 'retired' || existing.status === 'superseded') {
        throw new Error(`lessons_record: ${existing.id} is ${existing.status}; restore it or record a new lesson without an id`)
      }
    }

    const signatureEquals = entry => entry.signature === signature && sameToolSet(entry.tools, tools)
    let target
    let supersedesEntry
    let action
    if (existing) {
      if (existing.status === 'candidate') {
        target = existing
        action = 'updated'
      } else {
        supersedesEntry = existing
        action = 'revision_pending'
      }
    } else {
      target = this.list({ status: 'candidate' }).find(signatureEquals)
      if (target) action = 'updated'
      else {
        supersedesEntry = this.list({ status: 'verified' }).find(signatureEquals)
        if (supersedesEntry) action = 'revision_pending'
      }
    }

    if (!target && !supersedesEntry && data.confirmNew !== true) {
      const duplicates = findDuplicateCandidates(this.list(), { signature, tools, fingerprints: proposed })
      if (duplicates.length > 0) {
        return {
          ok: true,
          action: 'blocked_duplicate',
          candidates: duplicates,
          nextAction: 'Nothing was saved. If one candidate is the same issue, call record again with its id to update a candidate or propose a verified revision. If this is genuinely a different issue, call record again with confirmNew: true.',
        }
      }
    }

    if (target) {
      const updated = {
        ...target,
        ...fields,
        evidence: mergeEvidence(target.evidence, dates),
        recordedFrom: mergeProvenance(target.recordedFrom, provenance),
        fingerprints: mergeFingerprints(target.fingerprints, proposed),
      }
      await this.#persistThenRegenerate(updated, now)
      return { ok: true, action: 'updated', entry: updated }
    }

    const baseFingerprints = supersedesEntry?.fingerprints ?? []
    const number = await this.#reserveNextId()
    const entry = {
      schemaVersion: 1,
      id: `E-${String(number).padStart(3, '0')}`,
      status: 'candidate',
      ...fields,
      evidence: mergeEvidence([], dates),
      recordedFrom: Object.keys(provenance).length > 0 ? [provenance] : [],
      fingerprints: mergeFingerprints(baseFingerprints, proposed),
      supersedes: supersedesEntry?.id ?? null,
      createdAt: now,
      verifiedAt: null,
      retiredAt: null,
      retiredReason: null,
    }
    await this.#save(entry)
    await this.#regenerateNow(now)
    return { ok: true, action: supersedesEntry ? 'revision_pending' : 'created', entry }
  }

  approve(id) {
    return this.#enqueue(() => this.#approveNow(id))
  }

  async #approveNow(id) {
    const entry = this.get(id)
    if (!entry) throw new Error(`Unknown entry ${String(id)}`)
    if (entry.status !== 'candidate') throw new Error(`${entry.id} is ${entry.status}; only candidates can be approved`)
    if (!entry.supersedes) {
      const collision = this.list({ status: 'verified' }).find(other => other.id !== entry.id
        && other.signature === entry.signature && sameToolSet(other.tools, entry.tools))
      if (collision) throw new Error(`${entry.id} collides with verified ${collision.id} (same normalized signature and tools); retire the active lesson or record a linked revision instead`)
    }
    const now = new Date().toISOString()
    const verified = {
      ...entry,
      status: 'verified',
      verifiedAt: now,
      updatedAt: now,
      retiredAt: null,
      retiredReason: null,
    }
    if (entry.supersedes) {
      const previous = this.get(entry.supersedes)
      if (previous && previous.status === 'verified') {
        await this.#save({
          ...previous,
          status: 'superseded',
          updatedAt: now,
        })
      }
    }
    await this.#save(verified)
    await this.#regenerateNow(now)
    return verified
  }

  retire(id, options = {}) {
    return this.#enqueue(() => this.#retireNow(id, options))
  }

  async #retireNow(id, options = {}) {
    const entry = this.get(id)
    if (!entry) throw new Error(`Unknown entry ${String(id)}`)
    if (entry.status !== 'candidate' && entry.status !== 'verified') throw new Error(`${entry.id} is already ${entry.status}`)
    const now = new Date().toISOString()
    const rawReason = options?.reason
    const auditReason = typeof rawReason === 'string' ? rawReason.trim().slice(0, 500) : ''
    const retired = {
      ...entry,
      status: 'retired',
      retiredAt: now,
      retiredReason: 'manual',
      updatedAt: now,
    }
    if (auditReason) {
      retired.evidence = mergeEvidence(entry.evidence, [{ note: `Retired: ${auditReason}`, date: now }])
    }
    await this.#persistThenRegenerate(retired, now)
    return retired
  }

  #readArchivedFile(file) {
    try {
      const value = JSON.parse(readFileSync(file.path, 'utf8').replace(/^\uFEFF/, ''))
      const problem = validateLoaded(value, file.id)
      if (problem) {
        this.#warn(`archive/${file.year}/${file.name}: ${problem}`)
        return undefined
      }
      if (value.status !== 'retired' && value.status !== 'superseded') {
        this.#warn(`archive/${file.year}/${file.name}: archived entry is not closed`)
        return undefined
      }
      return value
    } catch (error) {
      this.#warn(`archive/${file.year}/${file.name}: ${error instanceof Error ? error.message : String(error)}`)
      return undefined
    }
  }

  readArchivedEntry(id) {
    const normalized = normalizeEntryId(id)
    if (!normalized) return undefined
    const file = this.#archiveFiles().find(candidate => candidate.id === normalized)
    return file ? this.#readArchivedFile(file) : undefined
  }

  archiveCount() {
    return this.#archiveFiles().length
  }

  archiveCoverageLoaded() {
    return this.#archiveCoverage !== undefined
  }

  search(options = {}) {
    return this.#enqueue(() => {
      const entries = this.list()
      if (options.includeArchive === true) {
        for (const file of this.#archiveFiles()) {
          const entry = this.#readArchivedFile(file)
          if (entry) entries.push({ ...entry, archived: true })
        }
      }
      return searchEntries(entries, options)
    })
  }

  showEntry(id) {
    const entry = this.get(id)
    if (entry) return renderEntry(entry, { includeStatus: true })
    const archived = this.readArchivedEntry(id)
    if (archived) return `[archived]\n\n${renderEntry(archived, { includeStatus: true })}`
    throw new Error(`Unknown entry ${String(id)}`)
  }

  detail(id) {
    const entry = this.get(id)
    if (!entry) throw new Error(`Unknown entry ${String(id)}`)
    return renderEntry(entry, { includeStatus: true })
  }

  async #archiveEntryNow(id, { generatedAt, regenerate = true } = {}) {
    const entry = this.get(id)
    if (!entry) throw new Error(`Unknown entry ${String(id)}`)
    if (entry.status !== 'retired' && entry.status !== 'superseded') {
      throw new Error(`${entry.id} is ${entry.status}; only retired or superseded entries can be archived`)
    }
    const closedAt = entry.retiredAt || entry.updatedAt
    const closedAtMs = typeof closedAt === 'string' ? Date.parse(closedAt) : NaN
    if (!Number.isFinite(closedAtMs)) throw new Error(`cannot archive ${entry.id}: invalid closure timestamp`)
    const year = String(new Date(closedAtMs).getUTCFullYear()).padStart(4, '0')
    if (!ARCHIVE_YEAR.test(year)) throw new Error(`cannot archive ${entry.id}: invalid archive year`)
    if (this.#archiveFiles().some(file => file.id === entry.id)) {
      throw new Error(`cannot archive ${entry.id}: archive already contains ${entry.id}`)
    }
    const yearDir = join(this.archiveDir, year)
    const destination = join(yearDir, `${entry.id}.json`)
    if (existsSync(destination)) throw new Error(`cannot archive ${entry.id}: destination already exists at archive/${year}/${entry.id}.json`)
    await mkdir(yearDir, { recursive: true })
    await rename(this.entryFile(entry.id), destination)
    this.entries.delete(entry.id)
    this.#archiveCoverage = undefined
    if (regenerate) await this.#regenerateNow(generatedAt)
    return { entry, year, path: destination }
  }

  archiveEntry(id) {
    return this.#enqueue(() => this.#archiveEntryNow(id))
  }

  #archiveCoverageEntries() {
    if (this.#archiveCoverage !== undefined) return this.#archiveCoverage
    const metadata = []
    for (const file of this.#archiveFiles()) {
      const entry = this.#readArchivedFile(file)
      if (!entry) continue
      metadata.push({
        id: entry.id,
        status: entry.status,
        retiredReason: entry.retiredReason ?? null,
        signature: entry.signature,
        tools: Array.isArray(entry.tools) ? [...entry.tools] : [],
        fingerprints: Array.isArray(entry.fingerprints) ? [...entry.fingerprints] : [],
      })
    }
    this.#archiveCoverage = metadata
    return metadata
  }

  coversIncident(failure) {
    if (entriesCoverIncident(this.list(), failure)) return true
    return entriesCoverIncident(this.#archiveCoverageEntries(), failure)
  }

  async #restoreEntryNow(id) {
    const normalized = normalizeEntryId(id)
    if (!normalized) throw new Error(`Unknown entry ${String(id)}`)
    const hot = this.entries.get(normalized)
    let entry
    let archivedFile
    if (hot) {
      if (hot.status !== 'retired' && hot.status !== 'superseded') {
        throw new Error(`${hot.id} is ${hot.status}; only closed entries can be restored`)
      }
      entry = hot
    } else {
      archivedFile = this.#archiveFiles().find(file => file.id === normalized)
      if (!archivedFile) throw new Error(`Unknown entry ${String(id)}`)
      entry = this.#readArchivedFile(archivedFile)
      if (!entry) throw new Error(`Archived entry ${normalized} is unreadable`)
    }
    const now = new Date().toISOString()
    const priorStatus = entry.status
    const priorSupersedes = entry.supersedes ?? null
    const note = `Restored from ${archivedFile ? 'archive' : 'hot history'}; prior status: ${priorStatus}; prior supersedes: ${priorSupersedes ?? 'none'}.`
    const restored = {
      ...entry,
      status: 'candidate',
      verifiedAt: null,
      retiredAt: null,
      retiredReason: null,
      supersedes: null,
      updatedAt: now,
      evidence: mergeEvidence(entry.evidence, [{ note, date: now }]),
    }
    if (archivedFile) {
      const destination = this.entryFile(normalized)
      if (existsSync(destination)) throw new Error(`cannot restore ${normalized}: destination already exists in entries/`)
      await rename(archivedFile.path, destination)
      try {
        if (typeof this.onRestoreSave === 'function') await this.onRestoreSave({ id: normalized, destination, archivePath: archivedFile.path })
        await this.#save(restored)
      } catch (error) {
        try {
          await rename(destination, archivedFile.path)
        } catch (rollbackError) {
          this.#archiveCoverage = undefined
          throw new Error(`restore of ${normalized} failed (${error instanceof Error ? error.message : String(error)}); rollback failed (${rollbackError instanceof Error ? rollbackError.message : String(rollbackError)})`)
        } finally {
          this.#archiveCoverage = undefined
        }
        throw error
      }
    } else {
      await this.#save(restored)
    }
    this.#archiveCoverage = undefined
    await this.#regenerateNow(now)
    return { entry: restored, fromArchive: Boolean(archivedFile) }
  }

  restoreEntry(id) {
    return this.#enqueue(() => this.#restoreEntryNow(id))
  }

  async #cleanNow(options) {
    const now = Number.isFinite(options.now) ? options.now : Date.now()
    const thresholds = {
      expireCandidateDays: options.expireCandidateDays ?? CLEANUP_DEFAULTS.expireCandidateDays,
      archiveClosedDays: options.archiveClosedDays ?? CLEANUP_DEFAULTS.archiveClosedDays,
      staleVerifiedDays: options.staleVerifiedDays ?? CLEANUP_DEFAULTS.staleVerifiedDays,
    }
    const plan = planCleanup(this.list(), this.stats, { now, ...thresholds })
    const apply = options.apply === true
    const selected = { expireCandidates: options.expireCandidates === true, archive: options.archive === true }
    const result = {
      plan,
      applyRequested: apply,
      applied: { expired: [], archived: [] },
      changed: false,
      nowIso: new Date(now).toISOString(),
      thresholds,
    }
    if (!apply) return result
    if (!selected.expireCandidates && !selected.archive) {
      throw new Error('lessons: cleanup --apply requires at least one of --expire-candidates or --archive')
    }
    let changed = false
    try {
      if (selected.expireCandidates) {
        for (const item of plan.wouldExpire) {
          const entry = this.get(item.id)
          if (!entry || entry.status !== 'candidate') continue
          await this.#save({
            ...entry,
            status: 'retired',
            retiredReason: 'expired-candidate',
            retiredAt: result.nowIso,
            updatedAt: result.nowIso,
          })
          result.applied.expired.push(entry.id)
          changed = true
        }
      }
      if (selected.archive) {
        for (const item of plan.wouldArchive) {
          const entry = this.get(item.id)
          if (!entry || (entry.status !== 'retired' && entry.status !== 'superseded')) continue
          await this.#archiveEntryNow(entry.id, { generatedAt: result.nowIso, regenerate: false })
          result.applied.archived.push(entry.id)
          changed = true
        }
      }
    } finally {
      if (changed) {
        result.changed = true
        await this.#regenerateNow(result.nowIso)
      }
    }
    return result
  }

  clean(options = {}) {
    return this.#enqueue(() => this.#cleanNow(options))
  }

  #updateVerifiedStats(id, update) {
    return this.#enqueue(async () => {
      try {
        const entry = this.get(id)
        if (!entry || entry.status !== 'verified') return false
        const existing = this.stats.entries[entry.id]
        const row = update(existing)
        if (!row) return false
        const next = {
          schemaVersion: 1,
          entries: { ...this.stats.entries, [entry.id]: row },
        }
        await this.#writeAtomic(this.statsFile, `${JSON.stringify(next, null, 2)}\n`)
        this.stats = next
        return true
      } catch (error) {
        this.#warn(`could not update stats.json: ${error instanceof Error ? error.message : String(error)}`)
        return false
      }
    })
  }

  recordRecallDelivery(id, at = new Date().toISOString()) {
    return this.#updateVerifiedStats(id, existing => ({
      matches: (existing?.matches ?? 0) + 1,
      lastMatchedAt: at,
      postRecallFailures: existing?.postRecallFailures ?? 0,
      postRecallRecoveries: existing?.postRecallRecoveries ?? 0,
    }))
  }

  recordPostRecallFailure(id) {
    return this.#updateVerifiedStats(id, existing => existing
      ? { ...existing, postRecallFailures: existing.postRecallFailures + 1 }
      : undefined)
  }

  recordPostRecallRecovery(id) {
    return this.#updateVerifiedStats(id, existing => existing
      ? { ...existing, postRecallRecoveries: existing.postRecallRecoveries + 1 }
      : undefined)
  }

  appendIncident(record) {
    mkdirSync(this.dataDir, { recursive: true })
    let line = `${JSON.stringify({ schemaVersion: 1, ...record })}\n`
    if (Buffer.byteLength(line, 'utf8') > 64 * 1024) {
      line = `${JSON.stringify({ schemaVersion: 1, ...record, signature: String(record.signature ?? '').slice(0, 500) })}\n`
    }
    let size = 0
    try { size = statSync(this.incidentFile).size } catch {}
    if (size > 0 && size + Buffer.byteLength(line, 'utf8') > MAX_INCIDENT_BYTES) {
      const previous = `${this.incidentFile}.1`
      if (existsSync(previous)) rmSync(previous, { force: true })
      renameSync(this.incidentFile, previous)
    }
    appendFileSync(this.incidentFile, line, 'utf8')
  }
}

function mergeProvenance(previous, incoming) {
  const existing = Array.isArray(previous) ? previous : []
  if (Object.keys(incoming).length === 0) return existing
  return [...existing, incoming].slice(-20)
}
