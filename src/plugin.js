// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import {
  canonicalJson, detectToolFailure, isIgnoredErrorCode, normalizeError, normalizeSignature, wildcardToRegExp,
} from './normalize.js'
import { matchEntries, normalizedTools } from './matcher.js'
import { formatCheckpoint, formatCleanupReport, formatRecall, renderEntryList } from './render.js'
import { resolveSettings } from './settings.js'
import { LessonsStore, normalizeEntryId } from './store.js'
import { IncidentTracker } from './tracker.js'
import { IncidentWindow } from './incidents.js'
import { registerLessonsRpc } from './rpc.js'

const MESSAGE_SOURCE = 'lessons'
const NULLABLE_STRING = { oneOf: [{ type: 'string' }, { type: 'null' }] }
const RECORD_SAVED_SCHEMA = {
  type: 'object',
  properties: {
    ok: { type: 'boolean', const: true },
    action: { type: 'string', enum: ['created', 'updated', 'revision_pending'] },
    id: { type: 'string' },
    supersedes: NULLABLE_STRING,
    acknowledgedCallIds: { type: 'array', items: { type: 'string' } },
  },
  required: ['ok', 'action', 'id', 'supersedes', 'acknowledgedCallIds'],
  additionalProperties: false,
}
const RECORD_BLOCKED_SCHEMA = {
  type: 'object',
  properties: {
    ok: { type: 'boolean', const: true },
    action: { type: 'string', const: 'blocked_duplicate' },
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['verified', 'candidate'] },
          title: { type: 'string' },
          tools: { type: 'array', items: { type: 'string' } },
          signature: { type: 'string' },
        },
        required: ['id', 'status', 'title', 'tools', 'signature'],
        additionalProperties: false,
      },
    },
    nextAction: { type: 'string' },
  },
  required: ['ok', 'action', 'candidates', 'nextAction'],
  additionalProperties: false,
}
const RECORD_ERROR_SCHEMA = {
  type: 'object',
  properties: {
    ok: { type: 'boolean', const: false },
    action: { type: 'string', const: 'error' },
    error: { type: 'string' },
  },
  required: ['ok', 'action', 'error'],
  additionalProperties: false,
}

function deepFreeze(value) {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const key of Object.keys(value)) deepFreeze(value[key])
    Object.freeze(value)
  }
  return value
}

// Mirrors the shipped createUserMessage: a detached, deeply frozen identified user-role message.
// The plugin is self-contained because workspace-linked bundles cannot import DSH's internal packages.
function notice(text, summary) {
  return deepFreeze({
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: MESSAGE_SOURCE, form: 'notice', summary },
  })
}

function normalizedCallIds(value) {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) {
    throw new Error('lessons_record: callIds must be an array of strings')
  }
  return [...new Set(value.map(item => item.trim()).filter(Boolean))]
}

// DSH puts the model's call id on exec; some hook shapes may surface it on the
// result instead. Never turn a missing id into the string "undefined".
function callIdOf(exec, result) {
  for (const value of [exec?.callId, exec?.toolCallId, result?.callId, result?.toolCallId]) {
    if (value === undefined || value === null) continue
    const callId = String(value)
    if (callId && callId !== 'undefined') return callId
  }
  return undefined
}

export function apply(ctx, rawConfig = {}) {
  const settings = resolveSettings(rawConfig)
  let warned = false
  const warn = error => {
    if (warned) return
    warned = true
    console.warn(`[lessons] ${error instanceof Error ? error.message : String(error)}`)
  }
  const store = new LessonsStore(settings.dataDir, { onWarning: warn }).init()
  const tracker = new IncidentTracker()
  let incidentWindow
  let incidentWindowDays
  // Build the cross-session window lazily and rebuild it when its live window
  // setting changes, so the settings form can enable or resize it at runtime.
  const getIncidentWindow = () => {
    const days = settings.checkpointWindowDays
    if (!incidentWindow || incidentWindowDays !== days) {
      incidentWindow = new IncidentWindow({ windowDays: days })
      try {
        incidentWindow.preload([
          join(settings.dataDir, 'incidents.jsonl.1'),
          join(settings.dataDir, 'incidents.jsonl'),
        ], { now: Date.now() })
      } catch (error) {
        warn(error)
      }
      incidentWindowDays = days
    }
    return incidentWindow
  }
  for (const diagnostic of store.diagnostics) console.warn(`[lessons] skipped ${diagnostic}`)
  registerLessonsRpc(ctx, { store, settings })
  // The plugin ships its own settings page; tell DSH not to synthesize one.
  if (typeof ctx.inject === 'function') {
    ctx.inject(['settings'], (settingsCtx) => {
      settingsCtx.effect(() => settingsCtx.settings.configure({ auto: false }, ctx.fiber),
        'lessons: settings page policy')
    })
  }

  const isExcludedTool = name => String(name).startsWith('lessons_')
    || settings.excludeTools.map(wildcardToRegExp).some(pattern => pattern.test(name))

  const workspaceOf = agent => {
    try {
      if (!agent?.session) return undefined
      return ctx.get('workingDirectory')?.get(agent.session) ?? undefined
    } catch {
      return undefined
    }
  }

  // ---- Model-facing tools --------------------------------------------------
  const searchParameters = {
    query: { type: 'string', description: 'Keywords, error text, or an entry ID. A single matching ID returns full text.' },
    status: { type: 'string', enum: ['candidate', 'verified', 'retired', 'superseded', 'all'], description: 'Optional status filter. Without it, returns verified and candidate entries only, unless includeArchive is true.' },
    area: { type: 'string', description: 'Optional area filter; exact, case-insensitive.' },
    scope: { type: 'string', enum: ['global', 'workspace'], description: 'Optional stored-scope filter: global or workspace. Omit to search all scopes.' },
    limit: { type: 'integer', description: 'Maximum entries to return; default 10.' },
    includeArchive: { type: 'boolean', description: 'Also search archived closed entries lazily; hits are marked [archived]. Default false.' },
  }
  const recordParameters = {
    id: { type: 'string', description: 'Existing candidate to update, or verified entry to revise. Omit to create. Updates require the complete record, not a partial patch.' },
    title: { type: 'string', description: 'Short title naming the failure.' },
    area: { type: 'string', description: 'Tool or domain, such as PowerShell, .NET tests, DSH plugins, or Git.' },
    scope: { type: 'string', enum: ['global', 'workspace'], description: 'Defaults to global. Use global for reusable knowledge or workspace for one repository.' },
    workspace: { type: 'string', description: 'Workspace path for workspace scope. Defaults to the current working directory.' },
    environment: { type: 'string', description: 'OS and versions relevant to the failure.' },
    context: { type: 'string', description: 'What was being attempted and what triggered the error.' },
    signature: { type: 'string', description: 'Distinctive stable error code or phrase. Omit variable parts such as line numbers, IDs, timestamps, and temporary paths.' },
    tools: { type: 'array', items: { type: 'string' }, description: 'Tool names this lesson applies to, such as pwsh or edit. Strongly recommended to prevent false matches.' },
    codes: { type: 'array', items: { type: 'string' }, description: 'Structured error codes this lesson applies to, when known.' },
    stepsToReproduce: { type: 'array', items: { type: 'string' }, description: 'Minimal ordered actions that trigger the failure; use one short line for a simple command error.' },
    expectedResult: { type: 'string', description: 'One short line describing what should have happened.' },
    actualResult: { type: 'string', description: 'One short line describing the observed error or wrong output.' },
    rootCause: { type: 'string', description: 'Confirmed cause supported by evidence, never a guess. One short line.' },
    fix: { type: 'array', items: { type: 'string' }, description: 'Ordered steps or exact commands that resolved the error.' },
    failedAttempts: { type: 'array', items: { type: 'string' }, description: 'Approaches that did not work, so they are not repeated.' },
    nextTime: { type: 'array', items: { type: 'string' }, description: 'Direct instructions for the next encounter, one short line each.' },
    prevention: { type: 'array', items: { type: 'string' }, description: 'Short checks that prevent the error entirely. Included in recall hints when present.' },
    evidence: { type: 'array', items: { type: 'string' }, description: 'Observed result that verified the fix, such as a passing command or successful rerun.' },
    confirmNew: { type: 'boolean', description: 'Set true only after reviewing candidates and confirming this is a distinct issue. Bypasses only the fuzzy duplicate gate.' },
    callIds: { type: 'array', items: { type: 'string' }, description: 'Optional failing call IDs from this turn that this lesson acknowledges; links their specific incident fingerprints.' },
  }
  const renderToolOutput = (_args, value) => [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }]

  ctx.tools.register({
    name: 'lessons_search',
    description: 'Search recorded lessons by keywords, error text, entry ID, or filters. Read-only.',
    parameters: {
      type: 'object',
      properties: searchParameters,
      required: [],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'string' },
      render: renderToolOutput,
    },
    host: 'independent',
    async execute(args) {
      const limit = args.limit === undefined ? 10 : args.limit
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error('lessons_search: limit must be an integer from 1 to 50')
      if (args.includeArchive !== undefined && typeof args.includeArchive !== 'boolean') throw new Error('lessons_search: includeArchive must be a boolean')
      const entries = await store.search({
        query: args.query ?? '', status: args.status, area: args.area, scope: args.scope, limit,
        includeArchive: args.includeArchive === true,
      })
      if (entries.length === 1 && args.query && normalizeEntryId(args.query)) {
        return store.showEntry(entries[0].id)
      }
      return renderEntryList(entries, { title: 'Lessons search results' })
    },
  })

  ctx.tools.register({
    name: 'lessons_record',
    description: 'Record a verified reusable lesson; search first with lessons_search. Never record a guess. Returns JSON: ok:true with action created/updated/revision_pending means saved; ok:true with action blocked_duplicate means nothing was saved—review candidates, then retry with the right id or confirmNew:true if distinct; ok:false with action error means fix the request before retrying. Approval enables automatic recall only.',
    parameters: {
      type: 'object',
      properties: recordParameters,
      required: ['title', 'area', 'signature', 'stepsToReproduce', 'expectedResult', 'actualResult', 'rootCause', 'fix', 'nextTime', 'evidence'],
      additionalProperties: false,
    },
    output: {
      schema: { oneOf: [RECORD_SAVED_SCHEMA, RECORD_BLOCKED_SCHEMA, RECORD_ERROR_SCHEMA] },
      render: renderToolOutput,
    },
    host: 'independent',
    async execute(args, exec) {
      try {
        if (args.confirmNew !== undefined && typeof args.confirmNew !== 'boolean') {
          throw new Error('lessons_record: confirmNew must be a boolean')
        }
        const explicitCallIds = normalizedCallIds(args.callIds)
        const agent = exec.agent
        const draftTools = Array.isArray(args.tools) ? args.tools.filter(value => typeof value === 'string') : []
        const preview = tracker.pendingMatches(agent, {
          callIds: explicitCallIds.length > 0 ? explicitCallIds : undefined,
          tools: normalizedTools(draftTools),
          signature: normalizeSignature(args.signature),
        })
        const outcome = await store.recordCandidate({
          ...args,
          workspace: args.workspace ?? (agent ? workspaceOf(agent) : undefined),
        }, {
          sessionId: agent?.id,
          callId: exec.callId,
          incidentFingerprints: preview.map(item => ({
            fingerprint: item.fingerprint,
            signature: item.signature,
            code: item.code,
          })),
        })
        if (outcome.action === 'blocked_duplicate') return deepFreeze(outcome)
        const entry = outcome.entry
        let acknowledgedCallIds = []
        try {
          acknowledgedCallIds = tracker.acknowledge(agent, {
            callIds: explicitCallIds.length > 0 ? explicitCallIds : undefined,
            fingerprints: entry.fingerprints ?? [],
            tools: entry.tools ?? [],
            signature: entry.signature,
          })
        } catch (error) {
          warn(error)
        }
        return deepFreeze({
          ok: true,
          action: outcome.action,
          id: entry.id,
          supersedes: entry.supersedes ?? null,
          acknowledgedCallIds,
        })
      } catch (error) {
        return deepFreeze({ ok: false, action: 'error', error: error instanceof Error ? error.message : String(error) })
      }
    },
  })

  // ---- Human slash commands ------------------------------------------------
  const lessonsUsage = 'Usage: /lessons [pending|verified|all] | show <id>'
  ctx.commands.register({
    name: 'lessons',
    description: 'Show pending, verified, or all lessons, or one lesson by ID',
    input: { hint: '[pending|verified|all] | show <id>' },
    async handler({ rawInput }) {
      const tokens = String(rawInput ?? '').trim().split(/\s+/).filter(Boolean)
      const sub = (tokens[0] ?? 'pending').toLowerCase()
      try {
        if (sub === 'show') {
          if (tokens.length !== 2 || tokens[1].startsWith('--')) return { kind: 'error', text: lessonsUsage }
          return { kind: 'success', text: store.showEntry(tokens[1]) }
        }
        if (tokens.length > 1 || !['pending', 'verified', 'all'].includes(sub)) {
          return { kind: 'error', text: lessonsUsage }
        }
        const status = sub === 'pending' ? 'candidate' : sub === 'all' ? undefined : 'verified'
        const entries = status ? store.list({ status }) : store.list()
        const emptyMessage = sub === 'pending' ? 'No pending lessons found.'
          : sub === 'all' ? 'No hot lessons found.'
            : 'No verified lessons found.'
        let text = renderEntryList(entries, { title: `Lessons — ${sub}`, emptyMessage })
        if (sub === 'all') text += `\n\nArchived: ${store.archiveCount()} closed entries in archive/. Use /lessons show E-### or lessons_search includeArchive:true for cold history.`
        return { kind: 'success', text }
      } catch (error) {
        return { kind: 'error', text: error instanceof Error ? error.message : String(error) }
      }
    },
  })

  const reviewUsage = 'Usage: /lessons-review approve <id> | disable <id> | reopen <id>'
  ctx.commands.register({
    name: 'lessons-review',
    description: 'Approve, disable, or reopen a recorded lesson',
    input: { hint: 'approve <id> | disable <id> | reopen <id>' },
    async handler({ rawInput }) {
      const tokens = String(rawInput ?? '').trim().split(/\s+/).filter(Boolean)
      const sub = (tokens[0] ?? '').toLowerCase()
      const arg = tokens[1]
      try {
        if (!['approve', 'disable', 'reopen'].includes(sub)) return { kind: 'error', text: reviewUsage }
        if (!arg) return { kind: 'error', text: reviewUsage }
        if (sub === 'reopen' && tokens.length !== 2) {
          return { kind: 'error', text: reviewUsage }
        }
        if (tokens.length !== 2 || arg.startsWith('--')) return { kind: 'error', text: reviewUsage }
        if (sub === 'approve') {
          const entry = await store.approve(arg)
          return { kind: 'success', text: `Approved ${entry.id} — ${entry.title}. It is now used for automatic recall only; approval never modifies the system prompt.` }
        }
        if (sub === 'disable') {
          const entry = await store.retire(arg)
          return { kind: 'success', text: `Disabled ${entry.id} — ${entry.title}. It is no longer used for automatic recall; its history is preserved.` }
        }
        const { entry, fromArchive } = await store.restoreEntry(arg)
        return { kind: 'success', text: `Reopened ${entry.id} — ${entry.title} as a candidate${fromArchive ? ' from archive' : ' from closed history'}. Verification, retirement, and supersession flags were cleared; the prior status and supersedes pointer are logged in evidence. Run /lessons-review approve ${entry.id} to reactivate recall.` }
      } catch (error) {
        return { kind: 'error', text: error instanceof Error ? error.message : String(error) }
      }
    },
  })

  const pruneUsage = 'Usage: /lessons-prune [--expire-candidates] [--archive] [--apply]'
  ctx.commands.register({
    name: 'lessons-prune',
    description: 'Preview or apply dated cleanup and archiving for lessons',
    input: { hint: '[--expire-candidates] [--archive] [--apply]' },
    async handler({ rawInput }) {
      const tokens = String(rawInput ?? '').trim().split(/\s+/).filter(Boolean)
      try {
        const flags = { expireCandidates: false, archive: false, apply: false }
        for (const token of tokens) {
          const flag = token.toLowerCase()
          if (flag === '--expire-candidates') flags.expireCandidates = true
          else if (flag === '--archive') flags.archive = true
          else if (flag === '--apply') flags.apply = true
          else return { kind: 'error', text: `Unknown prune flag ${token}. ${pruneUsage}` }
        }
        if (flags.apply && !flags.expireCandidates && !flags.archive) {
          return { kind: 'error', text: `Refusing --apply without an action flag; nothing changed. ${pruneUsage}` }
        }
        const result = await store.clean({
          ...flags,
          expireCandidateDays: settings.expireCandidateDays,
          archiveClosedDays: settings.archiveClosedDays,
          staleVerifiedDays: settings.staleVerifiedDays,
        })
        return { kind: 'success', text: formatCleanupReport(result, { applied: flags.apply }) }
      } catch (error) {
        return { kind: 'error', text: error instanceof Error ? error.message : String(error) }
      }
    },
  })

  // ---- Capture -------------------------------------------------------------
  // Listeners stay registered for the life of the plugin and check their live
  // settings on every event, so Settings changes apply without a reload.
  ctx.on('tools/result', (exec, result) => {
    try {
      if (!settings.capture) return
      if (!exec.agent || exec.parent !== undefined || isExcludedTool(exec.name)) return
      const argsKey = canonicalJson(exec.arguments)
      const failure = detectToolFailure(result, exec.name)
      if (!failure) {
        for (const id of tracker.observeSuccess(exec.agent, exec.name, argsKey)) {
          void store.recordPostRecallRecovery(id)
        }
        return
      }
      const { code } = failure
      if (isIgnoredErrorCode(code)) return
      const normalized = normalizeError(failure.text, { maxChars: 500 })
      const at = new Date().toISOString()
      const callId = callIdOf(exec, result)
      const postRecallFailures = tracker.observeFailure(exec.agent, {
        callId,
        tool: exec.name,
        argsKey,
        signature: normalized.text,
        fingerprint: normalized.fingerprint,
        code,
        source: failure.source,
        at,
      })
      for (const id of postRecallFailures) void store.recordPostRecallFailure(id)
      try {
        const incident = {
          timestamp: at,
          sessionId: String(exec.agent.id),
          callId: callId ?? null,
          tool: exec.name,
          code: code ?? null,
          source: failure.source,
          fingerprint: normalized.fingerprint,
          signature: normalized.text,
        }
        store.appendIncident(incident)
        if (settings.checkpoint) getIncidentWindow().observe(incident, { now: Date.parse(at) })
      } catch (error) {
        warn(error)
      }
    } catch (error) {
      warn(error)
    }
  })

  // ---- Automatic recall of verified lessons --------------------------------
  ctx.on('tools/post-execute', async (exec, result, next) => {
    const downstream = await next()
    try {
      if (!settings.recall) return downstream
      if (!exec.agent || exec.parent !== undefined || isExcludedTool(exec.name)) return downstream
      const failure = detectToolFailure(result, exec.name)
      if (!failure || isIgnoredErrorCode(failure.code)) return downstream
      const normalized = normalizeError(failure.text, { maxChars: 4000 })
      const cwd = workspaceOf(exec.agent)
      const matches = matchEntries(store.list(), {
        tool: exec.name, text: normalized.text, code: failure.code,
      }, {
        max: settings.maxRecallEntries,
        cwd,
        includeCandidates: settings.showCandidates,
      })
      const messages = []
      const delivered = []
      const callId = callIdOf(exec, result)
      for (const entry of matches) {
        if (!tracker.shouldInject(exec.agent, entry.id)) continue
        tracker.markInjected(exec.agent, entry.id, exec.name, normalized.fingerprint, entry.status === 'verified', callId)
        messages.push(notice(formatRecall(entry, {
          maxChars: settings.maxRecallChars,
          maxActualChars: settings.recallMaxActualChars,
        }), `${entry.id} hint`))
        if (entry.status === 'verified') delivered.push(entry.id)
      }
      if (messages.length === 0) return downstream
      const at = new Date().toISOString()
      for (const id of delivered) await store.recordRecallDelivery(id, at)
      return { ...downstream, additionalContexts: [...messages, ...(downstream.additionalContexts ?? [])] }
    } catch (error) {
      warn(error)
      return downstream
    }
  })

  // ---- Learning checkpoint and per-turn hint reset --------------------------
  ctx.on('agent/turn-stopping', ({ agent, turn }) => {
    try {
      if (!settings.capture || !settings.checkpoint) return
      const failures = tracker.claimCheckpoint(agent, turn, {
        now: Date.now(),
        minOccurrences: settings.checkpointMinOccurrences,
        isCovered: failure => store.coversIncident(failure),
        sessionCount: (tool, fingerprint, at) => getIncidentWindow().sessionCount(tool, fingerprint, { now: at }),
      })
      if (!failures) return
      agent.steer(notice(formatCheckpoint(failures), `review ${failures.length} failure${failures.length === 1 ? '' : 's'}`))
    } catch (error) {
      warn(error)
    }
  })

  ctx.on('agent/pre-step', ({ agent, messages }, next) => {
    if (messages.some(message => message?.source?.kind === 'user')) tracker.onUserMessage(agent)
    return next()
  })
}
