import { resolve } from 'node:path'

import { loadConfigFromFile, type Plugin, type PluginOption } from 'vite'

import type { resolveOptions } from '../options'

/** Read the project's own plugin options without running Vite build hooks. */
export async function project() {
  const loaded = await loadConfigFromFile({ command: 'build', mode: 'production' })
  const config = loaded?.config ?? {}
  const root = resolve(config.root ?? '.')

  async function find(items: PluginOption[]): Promise<Plugin | undefined> {
    for (const item of items) {
      const plugin = await item
      if (Array.isArray(plugin)) {
        const match = await find(plugin)
        if (match) return match
      } else if (plugin && plugin.name === 'shopivite:config') {
        return plugin
      }
    }
  }

  const plugin = await find(config.plugins ?? [])
  const options: ReturnType<typeof resolveOptions> | undefined = plugin?.api?.options
  return { root, config, options, file: loaded?.path }
}
