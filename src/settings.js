// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { DEFAULT_SETTINGS } from './defaults.js'
import { resolveDataDir } from './store.js'

const CONFIG_KEYS = new Set([
  'dataDir', 'capture', 'recall', 'checkpoint', 'showCandidates', 'maxRecallEntries', 'maxRecallChars',
  'recallMaxActualChars', 'excludeTools', 'checkpointMinOccurrences', 'checkpointWindowDays',
  'expireCandidateDays', 'archiveClosedDays', 'staleVerifiedDays',
])

const BOOLEAN_KEYS = ['capture', 'recall', 'checkpoint', 'showCandidates']
const INTEGER_MINIMUMS = {
  maxRecallEntries: 1,
  maxRecallChars: 100,
  recallMaxActualChars: 0,
  checkpointMinOccurrences: 1,
  checkpointWindowDays: 1,
  expireCandidateDays: 0,
  archiveClosedDays: 0,
  staleVerifiedDays: 0,
}

/** Read a plain Config value or a volatile Config reference's current value. */
function readValue(value) {
  return value !== null && typeof value === 'object' && typeof value.get === 'function' ? value.get() : value
}

/**
 * Resolve the plugin configuration into live getters. Plain values validate
 * eagerly as before; volatile references keep returning their current value so
 * changes from DSH's settings form apply without reloading the plugin.
 */
export function resolveSettings(config = {}) {
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('lessons: config must be an object')
  }
  const unknown = Object.keys(config).find(key => !CONFIG_KEYS.has(key))
  if (unknown !== undefined) throw new Error(`lessons: unknown config.${unknown}`)

  const read = name => readValue(config[name])
  const bool = name => {
    const value = read(name)
    if (value === undefined) return DEFAULT_SETTINGS[name]
    if (typeof value !== 'boolean') throw new Error(`lessons: invalid config.${name} — expected a boolean`)
    return value
  }
  const integer = name => {
    const value = read(name)
    if (value === undefined) return DEFAULT_SETTINGS[name]
    const minimum = INTEGER_MINIMUMS[name]
    if (!Number.isInteger(value) || value < minimum) {
      throw new Error(`lessons: invalid config.${name} — expected an integer >= ${minimum}`)
    }
    return value
  }
  const excludeTools = () => {
    const value = read('excludeTools')
    if (value === undefined) return DEFAULT_SETTINGS.excludeTools
    if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) {
      throw new Error('lessons: invalid config.excludeTools — expected an array of tool-name patterns')
    }
    return value
  }

  const dataDirRaw = read('dataDir')
  if (dataDirRaw !== undefined && typeof dataDirRaw !== 'string') {
    throw new Error('lessons: invalid config.dataDir — expected a string')
  }
  const dataDir = resolveDataDir(dataDirRaw)

  // Validate the values that exist at load eagerly, so bad configuration fails
  // at startup rather than on the first tool call.
  for (const key of BOOLEAN_KEYS) bool(key)
  for (const key of Object.keys(INTEGER_MINIMUMS)) integer(key)
  excludeTools()

  const settings = {}
  Object.defineProperty(settings, 'dataDir', { get: () => dataDir, enumerable: true })
  Object.defineProperty(settings, 'excludeTools', { get: () => excludeTools(), enumerable: true })
  for (const key of BOOLEAN_KEYS) {
    Object.defineProperty(settings, key, { get: () => bool(key), enumerable: true })
  }
  for (const key of Object.keys(INTEGER_MINIMUMS)) {
    Object.defineProperty(settings, key, { get: () => integer(key), enumerable: true })
  }
  return Object.freeze(settings)
}
