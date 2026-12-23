import type { Rolldown } from 'vite'

import { prefix } from '../constants'

/** Retain named CSS entries without discovering files or rewriting user Liquid. */
export function checkStyles(
  this: Rolldown.PluginContext,
  bundle: Rolldown.OutputBundle,
  styleEntries: Set<string>,
  paired: Map<string, string>,
) {
  // Vite may combine identical stylesheets into one asset with several names.
  // Preserve every explicitly declared Liquid filename before asset validation.
  const stable = new Set<string>()
  for (const asset of Object.values(bundle)) {
    if (asset.type !== 'asset' || !asset.fileName.endsWith('.css')) continue
    for (const name of asset.names) {
      if (!styleEntries.has(name)) continue
      const fileName =
        prefix + '-styles.' + (name === 'global.css' ? 'main.css' : (paired.get(name) ?? name))
      stable.add(fileName)
      if (fileName === asset.fileName) continue
      if (bundle[fileName]) this.error('Conflicting stylesheet: ' + fileName)
      this.emitFile({ type: 'asset', fileName, source: asset.source })
    }
  }

  // Follow static imports only. Vite handles CSS for lazy chunks at runtime.
  const visited = new Set<string>()
  const uncovered = new Set<string>()
  function inspect(file: string) {
    if (visited.has(file)) return
    visited.add(file)
    const chunk = bundle[file]
    if (chunk?.type !== 'chunk') return
    for (const css of chunk.viteMetadata?.importedCss ?? []) {
      if (!stable.has(css)) uncovered.add(css)
    }
    chunk.imports.forEach(inspect)
  }
  for (const chunk of Object.values(bundle)) {
    if (chunk.type === 'chunk' && chunk.isEntry) inspect(chunk.fileName)
  }
  if (uncovered.size) {
    this.warn(
      'Static JavaScript imports emitted CSS outside the default Liquid snippets: ' +
        [...uncovered].join(', ') +
        '. Import it from styles/main.css or load it explicitly with shopivite-assets when bundles are enabled.',
    )
  }
}
