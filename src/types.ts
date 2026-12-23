/**
 * Options accepted by the Shopivite plugin factory.
 */
export interface ShopiviteOptions {
  /** Theme directory relative to Vite's root. Defaults to ./src/. */
  themeRoot?: string

  /** Start Shopify CLI after the first development watch build. Disabled by default. */
  cli?: boolean | { store: string }

  /** Production package path relative to Vite's root. Set false to build assets only. */
  dist?: string | false

  /** Named entries relative to themeRoot. Enables the generated Liquid loader. */
  bundles?: Record<string, { script?: string; style?: string }>

  /** Flat filenames other plugins may write and overwrite. Not managed by cleanup. */
  pluginAssets?: readonly string[]
}

/**
 * Absolute paths resolved against the active Vite root.
 */
export interface ThemePaths {
  theme: string
  assets: string
  destination: string
}

/**
 * Shared by one plugin instance. The config hooks finalize paths and build flags before output starts.
 */
export interface Context extends ThemePaths {
  options: ReturnType<typeof import('./options').resolveOptions>

  /** In-memory builds must leave the theme untouched. */
  write: boolean
  loader?: string
  finish?: (commit: boolean) => void

  /** Only production builds outside watch mode may replace the distribution. */
  packageTheme: boolean
}
