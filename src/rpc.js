// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { existsSync, readFileSync } from 'node:fs'
import { CLEANUP_DEFAULTS } from './defaults.js'
import { searchEntries } from './matcher.js'
import { formatCleanupReport } from './render.js'

export const RPC_PATH = '/api/lessons/rpc'

const STATUS_FILTERS = new Set([
  'all', 'candidate', 'revision_pending', 'verified', 'retired', 'superseded',
])
const SCOPE_FILTERS = new Set(['all', 'global', 'workspace'])

function jsonResponse(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function requiredId(value, message) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(message)
  return value.trim()
}

function positiveInteger(value, fallback, maximum) {
  if (value === undefined) return fallback
  if (!Number.isInteger(value) || value < 1 || value > maximum) {
    throw new Error(`limit must be an integer from 1 to ${maximum}`)
  }
  return value
}

function matchesStatus(entry, status) {
  switch (status) {
    case 'all': return true
    case 'candidate': return entry.status === 'candidate'
    case 'revision_pending': return entry.status === 'candidate' && Boolean(entry.supersedes)
    case 'verified': return entry.status === 'verified'
    case 'retired': return entry.status === 'retired' || entry.status === 'superseded'
    case 'superseded': return entry.status === 'superseded'
    default: return false
  }
}

export function buildSummary(store, settings = {}) {
  const entries = store.list()
  const counts = { approved: 0, verified: 0, candidate: 0, revision_pending: 0, retired: 0 }
  const scopes = { global: 0, workspace: 0 }
  for (const entry of entries) {
    if (entry.status === 'verified' || entry.verifiedAt) counts.approved += 1
    if (entry.status === 'candidate') {
      if (entry.supersedes) counts.revision_pending += 1
      else counts.candidate += 1
    } else if (entry.status === 'verified') {
      counts.verified += 1
    } else if (entry.status === 'retired' || entry.status === 'superseded') {
      counts.retired += 1
    }
    if (entry.scope === 'workspace') scopes.workspace += 1
    else scopes.global += 1
  }
  const rows = Object.values(store.stats?.entries ?? {})
  let recalls = 0
  let postRecallFailures = 0
  let postRecallRecoveries = 0
  let lastRecallAt = null
  for (const row of rows) {
    recalls += Number.isInteger(row?.matches) ? row.matches : 0
    postRecallFailures += Number.isInteger(row?.postRecallFailures) ? row.postRecallFailures : 0
    postRecallRecoveries += Number.isInteger(row?.postRecallRecoveries) ? row.postRecallRecoveries : 0
    if (typeof row?.lastMatchedAt === 'string' && (lastRecallAt === null || row.lastMatchedAt > lastRecallAt)) {
      lastRecallAt = row.lastMatchedAt
    }
  }
  return {
    total: entries.length,
    counts,
    scopes,
    stats: { recalls, postRecallFailures, postRecallRecoveries, trackedEntries: rows.length, lastRecallAt },
    thresholds: {
      expireCandidateDays: settings.expireCandidateDays ?? CLEANUP_DEFAULTS.expireCandidateDays,
      archiveClosedDays: settings.archiveClosedDays ?? CLEANUP_DEFAULTS.archiveClosedDays,
      staleVerifiedDays: settings.staleVerifiedDays ?? CLEANUP_DEFAULTS.staleVerifiedDays,
    },
    archivedCount: store.archiveCount(),
  }
}

export function listEntries(store, args = {}) {
  const status = String(args.status ?? 'all').trim().toLowerCase() || 'all'
  if (!STATUS_FILTERS.has(status)) throw new Error(`Unknown status filter ${String(args.status)}`)
  const scope = String(args.scope ?? 'all').trim().toLowerCase() || 'all'
  if (!SCOPE_FILTERS.has(scope)) throw new Error(`Unknown scope filter ${String(args.scope)}`)
  if (args.query !== undefined && typeof args.query !== 'string') throw new Error('query must be a string')
  const query = (args.query ?? '').trim()
  const limit = positiveInteger(args.limit, 500, 2000)
  let entries = store.list().filter(entry => matchesStatus(entry, status))
  if (scope === 'workspace') entries = entries.filter(entry => entry.scope === 'workspace')
  else if (scope === 'global') entries = entries.filter(entry => entry.scope !== 'workspace')
  return searchEntries(entries, { query, status: 'all', limit })
}

export function getEntry(store, args = {}) {
  const id = requiredId(args.id, 'get requires an id')
  const hot = store.get(id)
  const entry = hot ?? store.readArchivedEntry(id)
  if (!entry) throw new Error(`Unknown entry ${String(id)}`)
  return {
    ...entry,
    archived: !hot,
    stats: store.stats?.entries?.[entry.id] ?? null,
  }
}

function readRecentIncidents(file, limit) {
  if (!existsSync(file)) return []
  let text
  try {
    text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
  } catch (error) {
    throw new Error(`Unable to read incidents.jsonl: ${error instanceof Error ? error.message : String(error)}`)
  }
  const lines = text.split(/\r?\n/).filter(line => line.trim())
  const incidents = []
  for (let index = lines.length - 1; index >= 0 && incidents.length < limit; index -= 1) {
    let value
    try {
      value = JSON.parse(lines[index])
    } catch {
      continue
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue
    incidents.push({
      timestamp: typeof value.timestamp === 'string' ? value.timestamp : null,
      tool: typeof value.tool === 'string' ? value.tool : '',
      signature: typeof value.signature === 'string' ? value.signature : '',
      callId: typeof value.callId === 'string' ? value.callId : null,
      sessionId: typeof value.sessionId === 'string' ? value.sessionId : null,
      code: typeof value.code === 'string' ? value.code : null,
      source: typeof value.source === 'string' ? value.source : null,
      fingerprint: typeof value.fingerprint === 'string' ? value.fingerprint : null,
    })
  }
  return incidents.reverse()
}

async function dispatch(store, settings, action, args) {
  switch (action) {
    case 'summary':
      return buildSummary(store, settings)
    case 'list':
      return listEntries(store, args)
    case 'get':
      return getEntry(store, args)
    case 'approve': {
      const id = requiredId(args.id, 'approve requires an id')
      return store.approve(id)
    }
    case 'retire': {
      const id = requiredId(args.id, 'retire requires an id')
      if (args.reason !== undefined && typeof args.reason !== 'string') throw new Error('retire reason must be a string')
      const reason = typeof args.reason === 'string' ? args.reason.trim() : ''
      return store.retire(id, reason ? { reason } : {})
    }
    case 'record':
    case 'update': {
      if (!args.entry || typeof args.entry !== 'object' || Array.isArray(args.entry)) {
        throw new Error(`${action} requires an entry object`)
      }
      const data = { ...args.entry }
      if (action === 'update') data.id = requiredId(args.id ?? data.id, 'update requires an id')
      return store.recordCandidate(data, { sessionId: 'lessons-ui' })
    }
    case 'clean': {
      const apply = args.apply === true
      if (apply && args.confirm !== true) {
        throw new Error('Refusing to apply cleanup without explicit confirmation; preview first and pass confirm:true.')
      }
      const result = await store.clean({
        apply,
        expireCandidates: args.expireCandidates === true,
        archive: args.archive === true,
        ...(Number.isFinite(args.now) ? { now: args.now } : {}),
        expireCandidateDays: settings.expireCandidateDays,
        archiveClosedDays: settings.archiveClosedDays,
        staleVerifiedDays: settings.staleVerifiedDays,
      })
      return { ...result, report: formatCleanupReport(result, { applied: apply }) }
    }
    case 'incidents': {
      const limit = positiveInteger(args.limit, 100, 500)
      return readRecentIncidents(store.incidentFile, limit)
    }
    default:
      throw new Error(`Unknown action ${String(action)}`)
  }
}

export function createRpcFetchHandler({ store, settings = {} }) {
  if (!store) throw new TypeError('createRpcFetchHandler requires a store')
  return async function fetchLessonsRpc(request) {
    let payload
    try {
      payload = await request.json()
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400)
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonResponse({ ok: false, error: 'Request body must be a JSON object.' }, 400)
    }
    const action = typeof payload.action === 'string' ? payload.action.trim().toLowerCase() : ''
    if (!action) return jsonResponse({ ok: false, error: 'Missing action.' }, 400)
    try {
      const result = await dispatch(store, settings, action, payload)
      return jsonResponse({ ok: true, result })
    } catch (error) {
      return jsonResponse({ ok: false, error: error instanceof Error ? error.message : String(error) }, 400)
    }
  }
}

export function registerLessonsRpc(ctx, { store, settings = {} }) {
  if (typeof ctx?.inject !== 'function') return
  ctx.inject(['connection'], (connectionCtx) => {
    const connection = typeof connectionCtx.get === 'function'
      ? connectionCtx.get('connection')
      : connectionCtx.connection
    if (!connection?.fetch || typeof connection.fetch.register !== 'function') return
    const register = () => connection.fetch.register({
      path: RPC_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: createRpcFetchHandler({ store, settings }),
    })
    if (typeof connectionCtx.effect === 'function') {
      connectionCtx.effect(register, 'lessons: /api/lessons/rpc')
    } else {
      register()
    }
  })
}
