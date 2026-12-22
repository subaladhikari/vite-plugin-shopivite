import type { Plugin } from 'vite'

import { resolveOptions } from './options'
import { assets } from './plugins/assets'
import { cli } from './plugins/cli'
import { config } from './plugins/config'
import { dist } from './plugins/dist'
import { snippets } from './plugins/snippets'
import type { Context, ShopiviteOptions } from './types'
import { themePaths } from './utils/paths'

export type { ShopiviteOptions } from './types'

/**
 * Build Shopify theme assets and optionally package the theme for distribution.
 *
 * @example
 * ```ts
 * export default defineConfig({ plugins: [shopivite({ themeRoot: "./src" })] })
 * ```
 */
export default function shopivite(options: ShopiviteOptions = {}): Plugin[] {
  const resolved = resolveOptions(options)

  const context: Context = {
    options: resolved,
    ...themePaths('.', resolved.themeRoot, resolved.dist || undefined),
    write: false,
    packageTheme: false,
  }

  // The sequential write hooks run in registration order. Package only after cleanup and snippet creation.
  const plugins = [config(context), assets(context), snippets(context)]
  if (resolved.dist !== false) {
    plugins.push(dist(context))
  }
  if (resolved.cli) {
    plugins.push(cli(context, resolved.cli === true ? undefined : resolved.cli.store))
  }

  return plugins
}
