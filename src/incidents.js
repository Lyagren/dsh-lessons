// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { existsSync, readFileSync } from 'node:fs'
import { DEFAULT_SETTINGS } from './defaults.js'
import { isSpecificIncident } from './specificity.js'

const DAY_MS = 24 * 60 * 60 * 1000

function incidentKey(tool, fingerprint) {
  return `${String(tool)}::${String(fingerprint).toLowerCase()}`
}

/**
 * In-memory window over the bounded incident ledger. Startup preload is
 * synchronous and malformed or generic rows are skipped. Runtime updates are
 * deliberately synchronous and never touch disk.
 */
export class IncidentWindow {
  constructor({ windowDays = DEFAULT_SETTINGS.checkpointWindowDays } = {}) {
    this.windowMs = windowDays * DAY_MS
    this.byKey = new Map()
    this.skipped = 0
  }

  #record(record, cutoff) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return undefined
    const tool = typeof record.tool === 'string' ? record.tool.trim() : ''
    const sessionId = typeof record.sessionId === 'string' ? record.sessionId.trim() : ''
    const fingerprint = typeof record.fingerprint === 'string' ? record.fingerprint.trim().toLowerCase() : ''
    const timestamp = Date.parse(record.timestamp)
    if (!tool || !sessionId || !Number.isFinite(timestamp) || timestamp < cutoff) return undefined
    if (!isSpecificIncident({ code: record.code, signature: record.signature, fingerprint })) return undefined
    return { key: incidentKey(tool, fingerprint), sessionId, timestamp }
  }

  #insert(value) {
    let sessions = this.byKey.get(value.key)
    if (!sessions) {
      sessions = new Map()
      this.byKey.set(value.key, sessions)
    }
    const previous = sessions.get(value.sessionId)
    if (previous === undefined || value.timestamp > previous) sessions.set(value.sessionId, value.timestamp)
  }

  #prune(now) {
    const cutoff = now - this.windowMs
    for (const [key, sessions] of this.byKey) {
      for (const [sessionId, timestamp] of sessions) {
        if (timestamp < cutoff) sessions.delete(sessionId)
      }
      if (sessions.size === 0) this.byKey.delete(key)
    }
  }

  /** Read older backup first, then the current ledger; later timestamps win. */
  preload(files, { now = Date.now() } = {}) {
    const cutoff = now - this.windowMs
    for (const file of Array.isArray(files) ? files : []) {
      if (!existsSync(file)) continue
      let text
      try {
        text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
      } catch {
        this.skipped += 1
        continue
      }
      for (const line of text.split(/\r?\n/)) {
        if (!line.trim()) continue
        let parsed
        try {
          parsed = JSON.parse(line)
        } catch {
          this.skipped += 1
          continue
        }
        const value = this.#record(parsed, cutoff)
        if (value) this.#insert(value)
      }
    }
    this.#prune(now)
    return this
  }

  /** Synchronous incremental update after the incident line is durably appended. */
  observe(record, { now = Date.now() } = {}) {
    this.#prune(now)
    const value = this.#record(record, now - this.windowMs)
    if (!value) return false
    this.#insert(value)
    return true
  }

  /** Number of distinct sessions with this specific tool+fingerprint in the rolling window. */
  sessionCount(tool, fingerprint, { now = Date.now() } = {}) {
    this.#prune(now)
    return this.byKey.get(incidentKey(tool, fingerprint))?.size ?? 0
  }
}
