import { lstatSync, readFileSync, readdirSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'

import type { Plugin } from 'vite'

import { readLoader } from './snippets'
import { acquire } from '../utils/lock'
import { snapshot } from '../utils/transaction'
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
  const retained = new Map<string, string>()
  let release: (() => void) | undefined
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

    buildStart() {
      checkDirectories()
      if (ctx.write) release ??= acquire(ctx.theme)
    },

    closeBundle() {
      if (watching) return
      try {
        ctx.finish?.(false)
      } finally {
        ctx.finish = undefined
        release?.()
        release = undefined
      }
    },

    closeWatcher: {
      order: 'post',
      sequential: true,
      handler() {
        release?.()
        release = undefined
      },
    },

    generateBundle: {
      order: 'post',

      handler(_, bundle) {
        checkDirectories()
        if (ctx.loader && ctx.write) {
          const dir = resolve(ctx.theme, 'snippets')
          const info = lstatSync(dir, { throwIfNoEntry: false })
          if (info && !info.isDirectory()) this.error('Unsafe snippets directory: ' + dir)
          readLoader(resolve(dir, 'shopivite-assets.liquid'))
        }
        retained.clear()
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
          const path = resolve(ctx.assets, name)
          const target = lstatSync(path, { throwIfNoEntry: false })
          if (target && (!target.isFile() || target.nlink > 1)) {
            this.error('Unsafe asset target: ' + name)
          }

          // Shopify CLI reacts to writes, even when the compiled bytes are identical.
          // Compare against disk so a deleted or externally edited file is restored.
          if (!watching || !ctx.write || !target || !generated.test(name)) continue
          const output = bundle[name]
          const content = output.type === 'chunk' ? output.code : output.source
          if (target.size !== Buffer.byteLength(content)) continue
          try {
            if (
              readFileSync(path).equals(
                typeof content === 'string' ? Buffer.from(content) : content,
              )
            ) {
              retained.set(key(name), name)
              delete bundle[name]
            }
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
          }
        }
        if (ctx.packageTheme) ctx.finish = snapshot(ctx, Object.keys(bundle), generated)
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
        // Skipped outputs still belong to this build and must survive stale-file cleanup.
        const active = new Map(retained)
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
