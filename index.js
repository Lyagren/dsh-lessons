// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

import { apply as applyPlugin } from './src/plugin.js'

export const name = 'lessons'

export const inject = ['tools', 'commands']

export { Config } from './src/config.js'

export function apply(ctx, config) {
  return applyPlugin(ctx, config)
}
