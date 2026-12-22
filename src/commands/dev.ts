import { build, type Rolldown } from 'vite'

/** Watch the theme until the developer stops the preview. */
export async function devCommand(environment?: string) {
  // Keep Shopify targets independent of Vite's development mode.
  process.env.NODE_ENV = 'development'
  if (environment) process.env.SHOPIVITE_ENVIRONMENT = environment

  // The command owns the watcher. Programmatic Vite callers keep control of theirs.
  let closing = false
  const watcher = (await build({
    mode: 'development',
    build: { watch: {} },
    plugins: [
      {
        name: 'shopivite:dev-command',
        configResolved(config) {
          const preview = config.plugins.find((plugin) => plugin.name === 'shopivite:cli')
          if (!preview?.api || !config.build.write || !config.build.watch) {
            throw new Error('Enable shopivite({ cli: true }) in your Vite configuration.')
          }
          preview.api.onExit = (code: number) => {
            if (closing) return
            process.exitCode = code
            void stop()
          }
        },
      },
    ],
  })) as Rolldown.RolldownWatcher

  watcher.on('event', (event) => {
    if (event.code === 'BUNDLE_END') void event.result.close()
    if (event.code === 'ERROR') console.error(event.error.message)
  })

  async function stop() {
    if (closing) return
    closing = true
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
    await watcher.close()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
}
