export interface ShopiviteOptions {
  /** Theme directory relative to the Vite root. Defaults to ./src/. */
  themeRoot?: string
}

export interface Context {
  theme: string
  assets: string
  destination: string
  packageTheme: boolean
  write: boolean
}
