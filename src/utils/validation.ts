import type { UserConfig } from 'vite'

/**
 * Reject conflicting user settings before Vite merges in the theme defaults.
 */
export function validate(user: UserConfig) {
  const build = user.build ?? {}
  const output = (build.rolldownOptions ?? build.rollupOptions)?.output

  function conflict(key: string, reason: string): never {
    throw new Error('shopivite: conflicting ' + key + '. ' + reason)
  }

  if (build.emptyOutDir) {
    conflict('build.emptyOutDir', 'Emptying assets would remove theme files.')
  }

  if (build.lib || build.ssr) {
    conflict(build.lib ? 'build.lib' : 'build.ssr', 'Use a client theme build.')
  }

  if (build.manifest || build.ssrManifest) {
    conflict(
      build.manifest ? 'build.manifest' : 'build.ssrManifest',
      'Keep manifests outside theme assets.',
    )
  }

  if (build.cssCodeSplit === false) {
    conflict('build.cssCodeSplit', 'Keep CSS entries separate.')
  }

  if (user.base != null && user.base !== './' && user.base !== '') {
    conflict('base', 'Use a relative base (./) for Shopify CDN assets.')
  }

  if (Array.isArray(output)) {
    conflict('output', 'Use one output for the theme.')
  }
  for (const key of [
    'dir',
    'file',
    'entryFileNames',
    'assetFileNames',
    'chunkFileNames',
  ] as const) {
    if (output?.[key] != null) {
      conflict('output.' + key, 'Shopivite manages flat asset paths and names.')
    }
  }
}
