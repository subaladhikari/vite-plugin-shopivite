import { build } from 'vite'

/** Run the theme's normal production pipeline without starting a watcher. */
export async function buildCommand() {
  process.env.NODE_ENV = 'production'
  await build({
    mode: 'production',
    plugins: [
      {
        name: 'shopivite:build-command',
        enforce: 'pre',

        // Vite can retain a project-level watch object when merging a null override.
        config(config) {
          if (config.build) config.build.watch = null
        },

        configResolved(config) {
          if (!config.plugins.some((plugin) => plugin.name === 'shopivite:config')) {
            throw new Error('Enable shopivite() in your Vite configuration before building.')
          }
          if (config.build.watch || config.mode !== 'production') {
            throw new Error('shopivite build requires a one-off production build.')
          }
        },
      },
    ],
  })
}
