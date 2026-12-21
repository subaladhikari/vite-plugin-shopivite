import { resolve } from 'node:path'

import type { ThemePaths } from '../types'

/**
 * Resolve the theme and distribution independently so nested themes can use a sibling output directory.
 */
export function themePaths(root: string, source: string, destination = 'dist'): ThemePaths {
  const theme = resolve(root, source)

  return { theme, assets: resolve(theme, 'assets'), destination: resolve(root, destination) }
}
