import { build, type Rolldown } from 'vite'

/** Watch the theme until the developer stops the preview. */
export async function devCommand(environment?: string) {
  // Keep Shopify targets independent of Vite's development mode.
  if (environment) process.env.SHOPIVITE_ENVIRONMENT = environment

  const watcher = (await build({
    mode: 'development',
    build: { watch: {} },
    plugins: [
      {
        name: 'shopivite:dev-command',
        configResolved(config) {
          if (!config.plugins.some((plugin) => plugin.name === 'shopivite:cli')) {
            throw new Error('Enable shopivite({ cli: true }) in your Vite configuration.')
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
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
    await watcher.close()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
}
