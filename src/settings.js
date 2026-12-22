// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { DEFAULT_SETTINGS } from './defaults.js'
import { resolveDataDir } from './store.js'

const CONFIG_KEYS = new Set([
  'dataDir', 'capture', 'recall', 'checkpoint', 'showCandidates', 'maxRecallEntries', 'maxRecallChars',
  'recallMaxActualChars', 'excludeTools', 'checkpointMinOccurrences', 'checkpointWindowDays',
  'expireCandidateDays', 'archiveClosedDays', 'staleVerifiedDays',
])

export function resolveSettings(config = {}) {
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('lessons: config must be an object')
  }
  const unknown = Object.keys(config).find(key => !CONFIG_KEYS.has(key))
  if (unknown !== undefined) throw new Error(`lessons: unknown config.${unknown}`)
  const bool = (value, fallback) => value === undefined ? fallback : value
  const integer = (name, value, fallback, minimum) => {
    const resolved = value === undefined ? fallback : value
    if (!Number.isInteger(resolved) || resolved < minimum) {
      throw new Error(`lessons: invalid config.${name} — expected an integer >= ${minimum}`)
    }
    return resolved
  }
  const excludeTools = bool(config.excludeTools, DEFAULT_SETTINGS.excludeTools)
  if (!Array.isArray(excludeTools) || excludeTools.some(value => typeof value !== 'string')) {
    throw new Error('lessons: invalid config.excludeTools — expected an array of tool-name patterns')
  }
  if (config.dataDir !== undefined && typeof config.dataDir !== 'string') {
    throw new Error('lessons: invalid config.dataDir — expected a string')
  }
  return Object.freeze({
    dataDir: resolveDataDir(config.dataDir),
    capture: bool(config.capture, DEFAULT_SETTINGS.capture),
    recall: bool(config.recall, DEFAULT_SETTINGS.recall),
    checkpoint: bool(config.checkpoint, DEFAULT_SETTINGS.checkpoint),
    showCandidates: bool(config.showCandidates, DEFAULT_SETTINGS.showCandidates),
    maxRecallEntries: integer('maxRecallEntries', config.maxRecallEntries, DEFAULT_SETTINGS.maxRecallEntries, 1),
    maxRecallChars: integer('maxRecallChars', config.maxRecallChars, DEFAULT_SETTINGS.maxRecallChars, 100),
    recallMaxActualChars: integer('recallMaxActualChars', config.recallMaxActualChars, DEFAULT_SETTINGS.recallMaxActualChars, 0),
    checkpointMinOccurrences: integer('checkpointMinOccurrences', config.checkpointMinOccurrences, DEFAULT_SETTINGS.checkpointMinOccurrences, 2),
    checkpointWindowDays: integer('checkpointWindowDays', config.checkpointWindowDays, DEFAULT_SETTINGS.checkpointWindowDays, 1),
    expireCandidateDays: integer('expireCandidateDays', config.expireCandidateDays, DEFAULT_SETTINGS.expireCandidateDays, 0),
    archiveClosedDays: integer('archiveClosedDays', config.archiveClosedDays, DEFAULT_SETTINGS.archiveClosedDays, 0),
    staleVerifiedDays: integer('staleVerifiedDays', config.staleVerifiedDays, DEFAULT_SETTINGS.staleVerifiedDays, 0),
    excludeTools: Object.freeze([...excludeTools]),
  })
}
