// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { normalizedTools, overlapCount, signatureTokenSet } from './matcher.js'
import { isSpecificFingerprint, isSpecificIncident } from './specificity.js'

function failureKey(failure) {
  return `${failure.tool}::${String(failure.fingerprint).toLowerCase()}`
}

function normalizeCallId(value) {
  if (value === undefined || value === null) return undefined
  const callId = String(value)
  return callId && callId !== 'undefined' ? callId : undefined
}

/**
 * Process-local, per-agent incident state for the current user turn. Pending
 * failures clear on an identical successful retry; turnAttempts stay for the
 * whole real user turn so repeated patterns survive transient clearing.
 */
export class IncidentTracker {
  #agents = new WeakMap()
  #sequence = 0

  #state(agent) {
    let state = this.#agents.get(agent)
    if (!state) {
      state = {
        pending: new Map(),
        turnAttempts: new Map(),
        acknowledgedCallIds: new Set(),
        checkpointClaimed: false,
        checkpointTurn: undefined,
        seenHints: new Set(),
        recalls: new Map(),
        recoveriesRecorded: new Set(),
      }
      this.#agents.set(agent, state)
    }
    return state
  }

  observeFailure(agent, failure) {
    const state = this.#state(agent)
    const callId = normalizeCallId(failure.callId) ?? `anonymous-${++this.#sequence}`
    const attempt = { ...failure, callId }
    state.pending.set(callId, attempt)
    const key = failureKey(attempt)
    let attempts = state.turnAttempts.get(key)
    if (!attempts) {
      attempts = new Map()
      state.turnAttempts.set(key, attempts)
    }
    attempts.set(callId, attempt)
    const postRecallFailures = []
    for (const [entryId, recall] of state.recalls.get(key) ?? []) {
      if (!recall.verified) continue
      if (recall.callIdsBeforeRecall.has(callId)) {
        // The triggering call has now been observed, so no boundary is pending.
        recall.awaitingTrigger = false
        continue
      }
      if (recall.awaitingTrigger) {
        // Recall happened in post-execute with no call id, before tools/result
        // recorded the triggering failure. Treat the first failure for this key
        // as that trigger instead of counting it as a post-recall repeat.
        recall.awaitingTrigger = false
        recall.callIdsBeforeRecall.add(callId)
        continue
      }
      recall.postRecallFailureSeen = true
      postRecallFailures.push(entryId)
    }
    return postRecallFailures
  }

  /** An unchanged successful retry is a transient flake, not a pending lesson. */
  observeSuccess(agent, tool, argsKey) {
    const state = this.#agents.get(agent)
    if (!state) return []
    for (const [callId, item] of state.pending) {
      if (item.tool === tool && item.argsKey === argsKey) state.pending.delete(callId)
    }
    const postRecallRecoveries = []
    for (const recalls of state.recalls.values()) {
      for (const [entryId, recall] of recalls) {
        if (!recall.verified || recall.tool !== tool || recall.postRecallFailureSeen || state.recoveriesRecorded.has(entryId)) continue
        state.recoveriesRecorded.add(entryId)
        postRecallRecoveries.push(entryId)
      }
    }
    return postRecallRecoveries
  }

  #explicitAttempts(state, callIds) {
    const found = new Map()
    for (const attempts of state.turnAttempts.values()) {
      for (const [callId, attempt] of attempts) found.set(callId, attempt)
    }
    return callIds.map(String).filter(callId => found.has(callId)).map(callId => found.get(callId))
  }

  #pendingFallback(state, { fingerprints = [], tools, signature }) {
    const pending = [...state.pending.values()].filter(item => !state.acknowledgedCallIds.has(item.callId))
    const wantedFingerprints = new Set((Array.isArray(fingerprints) ? fingerprints : [])
      .filter(isSpecificFingerprint)
      .map(value => value.toLowerCase()))
    if (wantedFingerprints.size > 0) {
      const byFingerprint = pending.filter(item => isSpecificFingerprint(item.fingerprint) && wantedFingerprints.has(item.fingerprint.toLowerCase()))
      if (byFingerprint.length > 0) return byFingerprint
    }
    const wantedTools = normalizedTools(tools)
    const wantedTokens = signatureTokenSet(signature)
    if (wantedTools.length === 0 || wantedTokens.size === 0) return []
    return pending.filter(item => {
      if (!wantedTools.includes(String(item.tool ?? '').toLowerCase())) return false
      const failureTokens = signatureTokenSet(item.signature)
      const overlap = overlapCount(wantedTokens, failureTokens)
      return overlap >= 2 && overlap / wantedTokens.size >= 0.5
    })
  }

  /** Preview failures a record would cover without acknowledging anything. */
  pendingMatches(agent, draft) {
    const state = this.#agents.get(agent)
    if (!state) return []
    const callIds = Array.isArray(draft.callIds) ? draft.callIds : []
    const matches = callIds.length > 0 ? this.#explicitAttempts(state, callIds) : this.#pendingFallback(state, draft)
    return matches.map(item => ({ ...item }))
  }

  /** Acknowledge only after a record has been durably written. */
  acknowledge(agent, identity) {
    const state = this.#agents.get(agent)
    if (!state) return []
    const callIds = Array.isArray(identity.callIds) ? identity.callIds : []
    const matches = callIds.length > 0 ? this.#explicitAttempts(state, callIds) : this.#pendingFallback(state, identity)
    const acknowledged = []
    for (const item of matches) {
      if (!state.acknowledgedCallIds.has(item.callId)) acknowledged.push(item.callId)
      state.acknowledgedCallIds.add(item.callId)
      state.pending.delete(item.callId)
    }
    return [...new Set(acknowledged)]
  }

  #recalledEntryAfterRepeat(state, key, pending) {
    const recalls = state.recalls.get(key)
    if (!recalls) return undefined
    for (const [entryId, recall] of recalls) {
      if (pending.some(item => !recall.callIdsBeforeRecall.has(item.callId))) return entryId
    }
    return undefined
  }

  /**
   * Non-destructively claim the one checkpoint notice for this real user turn.
   * A pending uncovered failure qualifies after repeated unacknowledged attempts
   * for its tool+fingerprint, or when its specific fingerprint spans two
   * sessions. A covered failure qualifies instead when the same pattern recurs
   * after a lesson was recalled for it, because existing coverage may be stale.
   */
  claimCheckpoint(agent, turn, {
    now = Date.now(), minOccurrences = 2, isCovered = () => false, sessionCount = () => 0,
  } = {}) {
    const state = this.#state(agent)
    if (state.checkpointClaimed) return undefined
    const pending = [...state.pending.values()].filter(item => !state.acknowledgedCallIds.has(item.callId))
    if (pending.length === 0) return undefined
    const groups = new Map()
    for (const item of pending) {
      const key = failureKey(item)
      let group = groups.get(key)
      if (!group) {
        group = { tool: item.tool, fingerprint: item.fingerprint, signature: item.signature, pending: [] }
        groups.set(key, group)
      }
      group.pending.push(item)
    }
    const failures = []
    for (const [key, group] of groups) {
      const uncovered = group.pending.some(item => !isCovered(item))
      const recalledEntryId = this.#recalledEntryAfterRepeat(state, key, group.pending)
      if (!uncovered && recalledEntryId === undefined) continue
      const attempts = [...(state.turnAttempts.get(key)?.values() ?? [])]
        .filter(item => !state.acknowledgedCallIds.has(item.callId))
      const count = attempts.length
      const specific = isSpecificIncident(group.pending[0])
      const sessions = specific ? sessionCount(group.tool, group.fingerprint, now) : 0
      const repeatedAfterRecall = recalledEntryId !== undefined
      if (!repeatedAfterRecall && count < minOccurrences && sessions < 2) continue
      const failure = {
        tool: group.tool,
        fingerprint: group.fingerprint,
        signature: group.signature,
        count,
        sessionCount: sessions,
        callIds: attempts.map(item => item.callId),
      }
      if (repeatedAfterRecall) {
        failure.repeatedAfterRecall = true
        failure.recalledEntryId = recalledEntryId
      }
      failures.push(failure)
    }
    if (failures.length === 0) return undefined
    state.checkpointClaimed = true
    state.checkpointTurn = turn
    return failures
  }

  shouldInject(agent, entryId) {
    return !this.#state(agent).seenHints.has(entryId)
  }

  markInjected(agent, entryId, tool, fingerprint, verified = true, callId = undefined) {
    const state = this.#state(agent)
    state.seenHints.add(entryId)
    if (tool === undefined || fingerprint === undefined || fingerprint === null) return
    const key = failureKey({ tool, fingerprint })
    let recalls = state.recalls.get(key)
    if (!recalls) {
      recalls = new Map()
      state.recalls.set(key, recalls)
    }
    const recalledEntryId = String(entryId)
    if (recalls.has(recalledEntryId)) return
    // post-execute recall can run before tools/result records the triggering call.
    const attemptsForRecall = state.turnAttempts.get(key)
    const callIdsBeforeRecall = new Set(attemptsForRecall?.keys() ?? [])
    const normalizedCallId = normalizeCallId(callId)
    if (normalizedCallId !== undefined) callIdsBeforeRecall.add(normalizedCallId)
    // With no attempts yet for this key, the triggering failure is still in
    // flight. This holds when post-execute lacks a call id (or it differs from
    // capture) and tools/result has not recorded the call yet.
    const awaitingTrigger = !(attemptsForRecall && attemptsForRecall.size > 0)
    recalls.set(recalledEntryId, {
      tool,
      verified: verified === true,
      callIdsBeforeRecall,
      awaitingTrigger,
      postRecallFailureSeen: false,
    })
  }

  /** A real user prompt starts a fresh context for hints, attempts, and acknowledgments. */
  onUserMessage(agent) {
    const state = this.#agents.get(agent)
    if (!state) return
    state.pending.clear()
    state.turnAttempts.clear()
    state.acknowledgedCallIds.clear()
    state.checkpointClaimed = false
    state.checkpointTurn = undefined
    state.seenHints.clear()
    state.recalls.clear()
    state.recoveriesRecorded.clear()
  }

  pendingCount(agent) {
    return this.#agents.get(agent)?.pending.size ?? 0
  }
}
