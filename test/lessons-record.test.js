// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../src/plugin.js'
import { normalizedTools } from '../src/matcher.js'
import { LessonsStore } from '../src/store.js'

const TEMP_ROOT = fileURLToPath(new URL('../.tmp/', import.meta.url))
const LIST_FIELDS = [
  'tools', 'codes', 'stepsToReproduce', 'fix', 'failedAttempts', 'nextTime', 'prevention', 'evidence',
]
const STRING_OR_ARRAY = [{ type: 'string' }, { type: 'array', items: { type: 'string' } }]

async function withPlugin(run) {
  await mkdir(TEMP_ROOT, { recursive: true })
  const dataDir = await mkdtemp(join(TEMP_ROOT, 'lessons-test-'))
  try {
    const tools = new Map()
    const events = new Map()
    const ctx = {
      tools: { register: definition => tools.set(definition.name, definition) },
      commands: { register: () => {} },
      on: (event, handler) => {
        const handlers = events.get(event) ?? []
        handlers.push(handler)
        events.set(event, handlers)
      },
      get: () => undefined,
    }
    apply(ctx, { dataDir })
    await run({ tools, events, dataDir })
  } finally {
    const deadline = Date.now() + 2000
    while (Date.now() < deadline && !(existsSync(join(dataDir, 'state.json')) && existsSync(join(dataDir, 'Lessons.md')))) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    await rm(dataDir, { recursive: true, force: true })
  }
}

function record() {
  return {
    title: 'Missing sqlite writer lock blocks query',
    area: 'PowerShell',
    signature: 'SqliteDatabaseLocked: database is locked',
    stepsToReproduce: 'Run the sqlite3 query',
    expectedResult: 'The query succeeds',
    actualResult: 'SqliteDatabaseLocked: database is locked',
    rootCause: 'Another writer holds the sqlite lock',
    fix: 'Close the competing writer and rerun the query',
    failedAttempts: 'Retried without closing the competing writer',
    nextTime: 'Check for competing writers before querying',
    prevention: 'Serialise database access through one writer',
    evidence: 'The rerun returned exit code 0',
    tools: 'pwsh',
    codes: 'SqliteDatabaseLocked',
  }
}

test('lessons_record schema accepts strings or arrays for content list fields', async () => {
  await withPlugin(async ({ tools }) => {
    const recordTool = tools.get('lessons_record')
    for (const field of LIST_FIELDS) {
      const property = recordTool.parameters.properties[field]
      assert.deepEqual(property.oneOf, STRING_OR_ARRAY, field)
      assert.match(property.description, /^One short string or an array of short strings:/, field)
    }
    assert.equal(recordTool.parameters.properties.callIds.type, 'array')
    assert.equal(recordTool.parameters.properties.callIds.oneOf, undefined)
    assert.match(recordTool.description, /List fields accept one short string or an array of short strings; callIds must be an array\./)
  })
})

test('lessons_record normalizes single strings into one-item arrays', async () => {
  await withPlugin(async ({ tools, dataDir }) => {
    const input = record()
    const result = await tools.get('lessons_record').execute(input, {})
    assert.deepEqual(result, {
      ok: true, action: 'created', id: 'E-001', supersedes: null, acknowledgedCallIds: [],
    })
    const store = new LessonsStore(dataDir).init()
    await store.ready()
    const entry = store.get('E-001')
    for (const field of ['stepsToReproduce', 'fix', 'failedAttempts', 'nextTime', 'prevention']) {
      assert.deepEqual(entry[field], [input[field]], field)
    }
    assert.deepEqual(entry.tools, ['pwsh'])
    assert.deepEqual(entry.codes, ['SqliteDatabaseLocked'])
    assert.deepEqual(entry.evidence.map(item => item.note), [input.evidence])
  })
})

test('lessons_record accepts array inputs and trims or deduplicates entries', async () => {
  await withPlugin(async ({ tools, dataDir }) => {
    const input = {
      ...record(),
      tools: [' pwsh ', 'edit', 'PWSH'],
      codes: ['EACCES', ' eacces '],
      stepsToReproduce: ['Run the sqlite3 query', ' Observe the lock'],
      fix: ['Close the competing writer', ' Rerun the query '],
      failedAttempts: ['Retried without closing the writer'],
      nextTime: ['Check for competing writers first'],
      prevention: ['Serialise database access'],
      evidence: ['Rerun returned exit code 0'],
    }
    const result = await tools.get('lessons_record').execute(input, {})
    assert.equal(result.ok, true)
    const store = new LessonsStore(dataDir).init()
    await store.ready()
    const entry = store.get(result.id)
    assert.deepEqual(entry.tools, ['pwsh', 'edit'])
    assert.deepEqual(entry.codes, ['EACCES'])
    assert.deepEqual(entry.stepsToReproduce, ['Run the sqlite3 query', 'Observe the lock'])
    assert.deepEqual(entry.fix, ['Close the competing writer', 'Rerun the query'])
    assert.deepEqual(entry.failedAttempts, ['Retried without closing the writer'])
    assert.deepEqual(entry.nextTime, ['Check for competing writers first'])
    assert.deepEqual(entry.prevention, ['Serialise database access'])
    assert.deepEqual(entry.evidence.map(item => item.note), ['Rerun returned exit code 0'])
  })
})

test('lessons_record returns error envelopes for invalid values and writes nothing', async () => {
  await withPlugin(async ({ tools, dataDir }) => {
    const missingFix = record()
    delete missingFix.fix
    const cases = [
      ['missing required list field', missingFix, 'invalid or missing fix'],
      ['blank prose-list string', { ...record(), evidence: '   ' }, 'invalid or missing evidence'],
      ['wrong type for required list field', { ...record(), stepsToReproduce: 42 }, 'invalid or missing stepsToReproduce'],
      ['non-array callIds', { ...record(), callIds: 'call-1' }, 'callIds must be an array of strings'],
      ['non-boolean confirmNew', { ...record(), confirmNew: 'yes' }, 'confirmNew must be a boolean'],
    ]
    for (const [name, input, expected] of cases) {
      const result = await tools.get('lessons_record').execute(input, {})
      assert.equal(result.ok, false, name)
      assert.equal(result.action, 'error', name)
      assert.ok(result.error.includes(expected), `${name}: ${result.error}`)
    }
    const store = new LessonsStore(dataDir).init()
    await store.ready()
    assert.equal(store.list().length, 0)
  })
})

test('normalizedTools accepts one tool name or an array', () => {
  assert.deepEqual(normalizedTools(' PWSh '), ['pwsh'])
  assert.deepEqual(normalizedTools(['edit', 42, 'pwsh', '']), ['edit', 'pwsh'])
  assert.deepEqual(normalizedTools(undefined), [])
})

test('lessons_record previews and acknowledges a pending failure when tools is a single string', async () => {
  await withPlugin(async ({ tools, events, dataDir }) => {
    const agent = { id: 'session-1' }
    const onToolResult = events.get('tools/result')[0]
    onToolResult({
      agent,
      name: 'pwsh',
      arguments: { command: 'sqlite3 app.db "select 1"' },
      callId: 'call-1',
    }, {
      isError: true,
      error: { message: 'SqliteDatabaseLocked: database is locked' },
    })
    const result = await tools.get('lessons_record').execute(record(), { agent, callId: 'call-2' })
    assert.equal(result.ok, true)
    assert.deepEqual(result.acknowledgedCallIds, ['call-1'])
    const store = new LessonsStore(dataDir).init()
    await store.ready()
    const entry = store.get(result.id)
    assert.equal(entry.fingerprints.length, 1)
  })
})
