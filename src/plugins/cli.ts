import { spawn, type ChildProcess } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'

import type { Plugin, ResolvedConfig } from 'vite'

import { previewArgs } from '../utils/environment'
import type { Context } from '../types'

// Resolve the consuming project's CLI, including hoisted workspace installations.
// Running its Node entry directly avoids shell quoting and Windows command shims.
function cliEntry(root: string): string {
  const require = createRequire(resolve(root, 'package.json'))
  try {
    const manifest = require.resolve('@shopify/cli/package.json')
    return resolve(dirname(manifest), require(manifest).bin.shopify)
  } catch (cause) {
    throw new Error(
      'shopivite: install Shopify CLI in your theme with npm install -D @shopify/cli',
      { cause },
    )
  }
}

/** Start one Shopify preview after the first successful development write. */
export function cli(ctx: Context, store?: string): Plugin {
  let config: ResolvedConfig
  let child: ChildProcess | undefined
  let started = false

  function stop() {
    child?.kill()
  }

  return {
    name: 'shopivite:cli',
    apply: 'build',
    enforce: 'post',

    configResolved(resolved) {
      config = resolved
      started = false
    },

    writeBundle: {
      order: 'post',
      sequential: true,

      async handler() {
        if (started || !ctx.write || !config.build.watch || config.mode !== 'development') {
          return
        }

        const entry = cliEntry(config.root)
        const args = [entry, 'theme', 'dev', '--path', ctx.theme, '--nodelete']
        const root = config.configFile ? dirname(config.configFile) : config.root
        const flags = previewArgs(root, ctx.theme, store, process.env.SHOPIVITE_ENVIRONMENT)
        args.push(...flags)

        // Keep authentication available without inheriting a deployment target or live override.
        const env = Object.fromEntries(
          Object.entries(process.env).filter(
            ([key]) =>
              !/^SHOPIFY_FLAG_(THEME(_ID)?|ALLOW_LIVE|LIVE|STORE|ENVIRONMENT|PATH|NODELETE)$/i.test(key),
          ),
        )

        const preview = spawn(process.execPath, args, { cwd: config.root, env, stdio: 'inherit' })
        child = preview
        started = true
        process.once('exit', stop)

        preview.once('close', (code, signal) => {
          process.off('exit', stop)
          child = undefined
          if (!preview.killed) {
            config.logger.warn(
              `[shopivite] Shopify CLI stopped (${signal ?? code}). Restart the watcher to resume preview sync.`,
            )
          }
        })

        // Wait only for process creation. Authentication and file uploads run alongside Vite.
        await new Promise<void>((accept, reject) => {
          preview.once('spawn', accept)
          preview.on('error', (error) => {
            if (preview.pid === undefined) {
              reject(error)
            } else {
              config.logger.error('[shopivite] ' + error.message)
            }
          })
        })
      },
    },

    async closeWatcher() {
      const preview = child
      if (!preview) {
        return
      }

      await new Promise<void>((done) => {
        const timer = setTimeout(() => preview.kill('SIGKILL'), 3000)
        preview.once('close', () => {
          clearTimeout(timer)
          done()
        })
        stop()
      })
    },
  }
}
