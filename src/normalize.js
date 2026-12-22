// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { createHash } from 'node:crypto'

const ANSI_CSI = /\u001b\[[0-?]*[ -/]*[@-~]/g
const ANSI_OSC = /\u001b\][^\u0007]*(?:\u0007|\u001b\\)/g
const DURATION = /\b\d+(?:\.\d+)?\s*(?:ms|s|sec|secs|seconds|m|min|mins|minutes)\b/gi
const PROCESS_ID_OR_PORT = /\b(pid|process\s+id|port)\s*[:=#]?\s*\d+\b/gi
const DOTNET_DIAGNOSTIC_NAME = /\bdotnet-diagnostic-[a-z0-9_-]+\b/gi
const MTP_PIPE_NAME = /\btestingplatform\.pipe\.[a-z0-9_.-]+/gi
const DIAGNOSTIC_LOG_PATH = /(?:[A-Za-z]:[\\/]|\/)[^\r\n'"]*?\.diag\b/gi
const DIAGNOSTIC_LOG_NAME = /[^\s\\/'"]+\.diag\b/gi
const TEMP_PATH = /(?:[A-Za-z]:[\\/][^\r\n:]*?[\\/](?:Temp|\.tmp)[\\/]|\/tmp\/|\/private\/tmp\/|\/var\/folders\/[^\s/]+\/)[^\s'")]+/gi
const RANDOM_TMP_DIR = /(\.tmp[\\/])[a-z0-9]{4,16}(?:\.[a-z0-9]{1,8})?(?=$|[\\/\s'"),:;])/gi

export const REDACTED = '<redacted>'

export function stripAnsi(value) {
  return String(value ?? '').replace(ANSI_OSC, '').replace(ANSI_CSI, '')
}

export function redactSecrets(value) {
  let text = String(value ?? '')
  text = text.replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, `$1${REDACTED}`)
  text = text.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g, REDACTED)
  text = text.replace(/\b(?:sk|pk|rk)-[A-Za-z0-9_-]{8,}\b/g, REDACTED)
  text = text.replace(/\b(?:gh[pousr]_[A-Za-z0-9]{12,}|AKIA[0-9A-Z]{12,})\b/g, REDACTED)
  text = text.replace(
    /\b(password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|authorization)\b(\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;]+)/gi,
    `$1$2${REDACTED}`,
  )
  text = text.replace(/(\b[a-z][a-z0-9+.-]*:\/\/)([^/\s:@]+):([^/\s@]+)@/gi, `$1${REDACTED}@`)
  return text
}

function normalizeCore(value) {
  let text = redactSecrets(stripAnsi(value)).replace(/\r\n?/g, '\n')
  text = text.replace(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\b/g, '<time>')
  text = text.replace(/\b\d{2}:\d{2}:\d{2}(?:\.\d+)?\b/g, '<time>')
  text = text.replace(DURATION, '<dur>')
  text = text.replace(PROCESS_ID_OR_PORT, '$1 <n>')
  text = text.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<uuid>')
  text = text.replace(/\b0x[0-9a-f]+\b/gi, '<addr>')
  text = text.replace(/\b(line|col|column|offset)\s*[:=#]?\s*\d+\b/gi, '$1 <n>')
  text = text.replace(DIAGNOSTIC_LOG_PATH, '<diag-log>')
  text = text.replace(DIAGNOSTIC_LOG_NAME, '<diag-log>')
  text = text.replace(DOTNET_DIAGNOSTIC_NAME, '<dotnet-diagnostic>')
  text = text.replace(MTP_PIPE_NAME, '<mtp-pipe>')
  text = text.replace(TEMP_PATH, '<tmp>')
  text = text.replace(RANDOM_TMP_DIR, '$1<tmp>')
  text = text
    .split('\n')
    .map(line => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
  text = text.replace(/\n{3,}/g, '\n\n').trim()
  return text
}

export function clip(value, maxChars) {
  const text = String(value ?? '')
  if (text.length <= maxChars) return text
  if (maxChars <= 1) return text.slice(0, Math.max(0, maxChars))
  return `${text.slice(0, maxChars - 1)}…`
}

export function fingerprintText(normalized) {
  return createHash('sha256').update(String(normalized).toLowerCase()).digest('hex')
}

export function normalizeError(value, { maxChars = 500 } = {}) {
  const full = normalizeCore(value)
  return {
    text: clip(full, maxChars),
    full,
    fingerprint: fingerprintText(full),
  }
}

export function normalizeSignature(value, { maxChars = 300 } = {}) {
  return clip(normalizeCore(value).toLowerCase(), maxChars)
}

export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const keys = Object.keys(value).sort()
    return `{${keys.map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

export function extractErrorText(result) {
  const parts = []
  const message = result?.error?.message
  if (typeof message === 'string' && message.trim()) parts.push(message.trim())
  if (Array.isArray(result?.content)) {
    for (const block of result.content) {
      if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
        parts.push(block.text.trim())
      }
    }
  }
  const unique = [...new Set(parts)]
  return unique.length > 0 ? unique.join('\n') : 'Unknown tool failure'
}

export function errorCodeOf(result) {
  const info = result?.error?.info
  if (!info) return undefined
  return info.code ?? info.name
}

const EXIT_MARKER_AT_END = /\[exit code:\s*(-?\d+)\]\s*$/
const SHELL_TOOL_NAME = /(^|_)(pwsh|powershell|bash|sh)$/i
const SOURCE_NAME = new Set(['pwsh', 'powershell', 'bash', 'sh', 'bash_local', 'bash_sandbox', 'pwsh_local', 'pwsh_sandbox'])

/**
 * Shell tools report a non-zero process exit as a successful tool outcome.
 * Their canonical value carries the authoritative numeric `exitCode` (for
 * pwsh/bash, `{kind:'foreground', exitCode, ...}`); the rendered text is not
 * trustworthy because a command can print anything, including a fake trailing
 * `[exit code: 7]`. Only fall back to the trailing marker when no canonical
 * exit code exists (for example a third-party shell wrapper with a string value).
 */
export function detectToolFailure(result, toolName) {
  if (result?.isError) {
    return { text: extractErrorText(result), code: errorCodeOf(result), source: 'error' }
  }
  if (typeof toolName !== 'string' || !SHELL_TOOL_NAME.test(toolName)) return undefined
  const value = result?.value
  const exitCode = value !== null && typeof value === 'object' && !Array.isArray(value) && typeof value.exitCode === 'number'
    ? value.exitCode
    : undefined
  if (exitCode !== undefined) {
    if (exitCode === 0) return undefined
    return { text: extractErrorText(result), code: `EXIT_${exitCode}`, source: 'exit-code' }
  }
  // A canonical foreground record without a numeric code (null = killed/timed out) is not an exit-code failure here.
  if (value !== null && typeof value === 'object' && !Array.isArray(value) && value.kind === 'foreground') return undefined
  const text = extractErrorText(result)
  const match = EXIT_MARKER_AT_END.exec(text)
  if (!match) return undefined
  const fallbackCode = Number(match[1])
  if (fallbackCode !== 0 && !SOURCE_NAME.has(String(toolName).toLowerCase())) {
    return { text, code: `EXIT_${fallbackCode}`, source: 'exit-code' }
  }
  return undefined
}

const IGNORED_CODE = /ABORT|CANCEL|DENIED|DENY|APPROVAL|PERMISSION|REJECT|UNAPPROVED/i

export function isIgnoredErrorCode(code) {
  return typeof code === 'string' && IGNORED_CODE.test(code)
}

export function wildcardToRegExp(pattern) {
  const escaped = String(pattern).replace(/[|\\{}()[\]^$+?.]/g, String.raw`\$&`)
  return new RegExp(`^${escaped.replaceAll('*', '.*')}$`)
}
