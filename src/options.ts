import type { ShopiviteOptions } from './types'

/**
 * Validate options before the plugins share them, including calls from JavaScript.
 */
export function resolveOptions(options: ShopiviteOptions) {
  if ('vitePrefix' in options) {
    throw new Error('shopivite: remove vitePrefix. The asset prefix is fixed to shopivite.')
  }

  const { themeRoot = './src/', dist, pluginAssets = [] } = options

  if (typeof themeRoot !== 'string' || !themeRoot.trim()) {
    throw new Error('shopivite: themeRoot must be a non-empty path')
  }

  if (dist !== undefined && dist !== false && (typeof dist !== 'string' || !dist.trim())) {
    throw new Error('shopivite: dist must be a non-empty path or false')
  }

  if (
    !Array.isArray(pluginAssets) ||
    pluginAssets.some(
      (name) =>
        typeof name !== 'string' ||
        !/^[\w-]+(?:\.[\w-]+)+$/.test(name) ||
        /^shopivite(?:-scripts|-styles)?\./i.test(name),
    )
  ) {
    throw new Error(
      'shopivite: pluginAssets requires flat filenames outside the Shopivite namespace',
    )
  }

  const { cli = false } = options
  if (
    typeof cli !== 'boolean' &&
    (!cli ||
      typeof cli.store !== 'string' ||
      !/^[a-z0-9][a-z0-9-]*(?:\.myshopify\.com)?$/i.test(cli.store) ||
      Object.keys(cli).some((key) => key !== 'store'))
  ) {
    throw new Error('shopivite: cli expects a boolean or { store: "my-store" }')
  }

  const { bundles } = options
  if (
    bundles !== undefined &&
    (!bundles || typeof bundles !== 'object' || Array.isArray(bundles))
  ) {
    throw new Error('shopivite: bundles must be a record')
  }
  return { bundles, themeRoot, dist, pluginAssets, cli }
}
