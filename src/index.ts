import type { Plugin } from 'vite'
import { resolveOptions } from './options'
import { config } from './config'
import { styles } from './styles'
import { assets } from './assets'
import { dist } from './dist'
import type { ShopiviteOptions } from './types'

export type { ShopiviteOptions } from './types'

export default function shopify(options?: ShopiviteOptions): Plugin[] {
  const context = resolveOptions(options ?? {})
  return [config(context), styles(context), assets(context), dist(context)]
}

