import { lstatSync, readdirSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'

import type { Plugin } from 'vite'

import { prefix } from '../constants'
import type { Context } from '../types'

/**
 * Check output targets before writing and remove stale generated files only after a successful write.
 */
export function assets(ctx: Context): Plugin {
  const allowed = new Set(ctx.options.pluginAssets)

  // Allowed third-party filenames may be written, but cleanup must never claim them.
  const generated = new RegExp('^' + prefix + '(?:-styles|-scripts)?\\.[^/\\\\:]+$')
  const key = (name: string) => (process.platform === 'win32' ? name.toLowerCase() : name)
  let watching = false
  let previous: Map<string, string> | undefined

  function checkDirectories() {
    for (const dir of [ctx.theme, ctx.assets]) {
      const entry = lstatSync(dir, { throwIfNoEntry: false })
      if (entry && !entry.isDirectory()) {
        throw new Error('Unsafe theme directory: ' + dir)
      }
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
          if (!generated.test(name) && !allowed.has(name)) {
            this.error('Unexpected asset name: ' + name)
          }
          if (names.has(name.toLowerCase())) {
            this.error('Duplicate asset: ' + name)
          }
          names.add(name.toLowerCase())

          // Reject links before Vite can overwrite a file shared with another path.
          const target = lstatSync(resolve(ctx.assets, name), { throwIfNoEntry: false })
          if (target && (!target.isFile() || target.nlink > 1)) {
            this.error('Unsafe asset target: ' + name)
          }
        }
      },
    },

    writeBundle: {
      order: 'post',
      sequential: true,

      handler(_, bundle) {
        if (!ctx.write) {
          return
        }
        checkDirectories()
        // Scan once per watcher, then compare only Shopivite's own outputs.
        const active = new Map<string, string>()
        for (const name of Object.keys(bundle)) {
          if (generated.test(name)) {
            active.set(key(name), name)
          }
        }

        // Keep the original spelling for deletion even when comparison keys are case-insensitive.
        const candidates =
          previous?.values() ?? readdirSync(ctx.assets).filter((name) => generated.test(name))

        for (const name of candidates) {
          if (active.has(key(name))) {
            continue
          }

          const path = resolve(ctx.assets, name)

          try {
            if (lstatSync(path, { throwIfNoEntry: false })?.isFile()) {
              unlinkSync(path)
            }
          } catch (error) {
            const code = (error as NodeJS.ErrnoException).code
            if (code === 'ENOENT') {
              continue
            }
            // Never package a stale asset when a one-off build cannot clean it.
            if (!watching || !['EBUSY', 'EPERM', 'EACCES'].includes(code ?? '')) {
              throw error
            }
            this.warn('Could not remove ' + name + ' (' + code + '). Retrying on the next rebuild.')

            // Carry a locked file forward so the next successful rebuild retries it.
            active.set(key(name), name)
          }
        }

        if (watching) {
          previous = active
        }
      },
    },
  }
}
