import { prefix } from '../constants'
import { lstatSync, readdirSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import type { Context } from '../types'

export function assets(ctx: Context): Plugin {
  const allowed = new Set(ctx.options.pluginAssets)
  const generated = new RegExp('^' + prefix + '(?:-styles|-scripts)?\\.[^/\\\\:]+$')
  const key = (name: string) => process.platform === 'win32' ? name.toLowerCase() : name
  let watching = false
  let previous: Map<string, string> | undefined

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
    configResolved({ build }) {
      watching = !!build.watch
      previous = undefined
    },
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
        // Scan once per watcher, then compare only Shopivite's own outputs.
        const active = new Map<string, string>()
        for (const name of Object.keys(bundle)) {
          if (generated.test(name)) active.set(key(name), name)
        }
        const candidates = previous?.values() ?? readdirSync(ctx.assets).filter(name => generated.test(name))
        for (const name of candidates) {
          if (active.has(key(name))) continue
          const path = resolve(ctx.assets, name)
          try {
            if (lstatSync(path, { throwIfNoEntry: false })?.isFile()) unlinkSync(path)
          } catch (error) {
            const code = (error as NodeJS.ErrnoException).code
            if (code === 'ENOENT') continue
            // Never package a stale asset when a one-off build cannot clean it.
            if (!watching || !['EBUSY', 'EPERM', 'EACCES'].includes(code ?? '')) throw error
            this.warn('Could not remove ' + name + ' (' + code + '). Retrying on the next rebuild.')
            active.set(key(name), name)
          }
        }
        if (watching) previous = active
      },
    },
  }
}
