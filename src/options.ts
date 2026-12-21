import type { Context, ShopiviteOptions } from './types'

export function resolveOptions(options: ShopiviteOptions): Context {
  if ('vitePrefix' in options) throw new Error('shopivite: remove vitePrefix. The asset prefix is fixed to shopivite.')
  const { themeRoot = './src/' } = options
  if (typeof themeRoot !== 'string' || !themeRoot.trim())
    throw new Error('shopivite: themeRoot must be a non-empty path')
  return {
    theme: themeRoot, assets: '', destination: '',
    packageTheme: false, write: false,
  }
}
