export interface ShopiviteOptions {
  /** Theme directory relative to Vite's root. Defaults to ./src/. */
  themeRoot?: string
  /** Production package path relative to Vite's root. Set false to build assets only. */
  dist?: string | false
  /** Flat filenames other plugins may write and overwrite. Not managed by cleanup. */
  pluginAssets?: readonly string[]
}

export interface ThemePaths {
  theme: string
  assets: string
  destination: string
}

export interface Context extends ThemePaths {
  options: ReturnType<typeof import('./options').resolveOptions>
  write: boolean
  packageTheme: boolean
}
