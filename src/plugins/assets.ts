import { prefix } from '../constants'
import { lstatSync, readdirSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import type { Context } from '../types'

export function assets(ctx: Context): Plugin {
  const allowed = new Set(ctx.options.pluginAssets)
  const generated = new RegExp('^' + prefix + '(?:-styles|-scripts)?\\.[^/\\\\:]+$')
  const key = (name: string) => process.platform === 'win32' ? name.toLowerCase() : name
  function checkDirectories() {
    for (const dir of [ctx.theme, ctx.assets]) {
      const entry = lstatSync(dir, { throwIfNoEntry: false })
      if (entry && !entry.isDirectory()) throw new Error('Unsafe theme directory: ' + dir)
    }
  }
  return {
    name: 'shopivite:assets',
    apply: 'build',
    enforce: 'post',
    buildStart: checkDirectories,
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        checkDirectories()
        const names = new Set<string>()
        for (const name of Object.keys(bundle)) {
          if (!generated.test(name) && !allowed.has(name)) this.error('Unexpected asset name: ' + name)
          if (names.has(name.toLowerCase())) this.error('Duplicate asset: ' + name)
          names.add(name.toLowerCase())
          const target = lstatSync(resolve(ctx.assets, name), { throwIfNoEntry: false })
          if (target && (!target.isFile() || target.nlink > 1)) this.error('Unsafe asset target: ' + name)
        }
      },
    },
    writeBundle: {
      order: 'post',
      sequential: true,
      handler(_, bundle) {
        if (!ctx.write) return
        checkDirectories()
        const active = new Set(Object.keys(bundle).map(key))
        for (const entry of readdirSync(ctx.assets, { withFileTypes: true })) {
          if (entry.isFile() && generated.test(entry.name) && !active.has(key(entry.name)))
            unlinkSync(resolve(ctx.assets, entry.name))
        }
      },
    },
  }
}
