import type { Plugin } from 'vite'
import { resolveOptions } from './options'
import { config } from './plugins/config'
import { assets } from './plugins/assets'
import { snippets } from './plugins/snippets'
import { dist } from './plugins/dist'
import { themePaths } from './utils/paths'
import type { Context, ShopiviteOptions } from './types'

export type { ShopiviteOptions } from './types'

export default function shopivite(options: ShopiviteOptions = {}): Plugin[] {
  const resolved = resolveOptions(options)
  const context: Context = {
    options: resolved,
    ...themePaths('.', resolved.themeRoot, resolved.dist || undefined),
    write: false,
    packageTheme: false,
  }
  const plugins = [config(context), assets(context), snippets(context)]
  if (resolved.dist !== false) plugins.push(dist(context))
  return plugins
}
