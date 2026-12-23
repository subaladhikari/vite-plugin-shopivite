import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import type { ShopiviteOptions } from '../src'
import { expect, it } from 'vitest'
import { fixture } from './fixtures/theme'
import { acquire } from '../src/utils/lock'

const loader = 'snippets/shopivite-assets.liquid'

it('renders paired entries, static CSS and standalone styles without eager lazy imports', async () => {
  const f = fixture({
    bundles: {
      product: { script: 'scripts/product.ts', style: 'styles/product.css' },
      catalog: { style: 'styles/pages/home.css' },
    },
  })
  f.put('scripts/product.ts', 'import "../styles/static.css"; console.log(1); import("./lazy.js")')
  f.put('scripts/lazy.js', 'import "../styles/lazy.css";console.log(2)')
  f.put('styles/product.css', '.product {color:red}')
  f.put('styles/static.css', '.static {color:green}')
  f.put('styles/lazy.css', '.lazy {color:green}')
  await f.run()
  const html = f.read(loader)
  for (const [, file] of html.matchAll(/'([^']+)' \| asset_url/g))
    expect(f.assets()).toContain(file)
  expect(html).toContain('shopivite-styles.product.css')
  expect(html).toContain('shopivite-scripts.product.js')
  expect(html).toContain('shopivite-styles.catalog.css')
  expect(html).not.toContain('lazy')
  expect(f.read('assets/shopivite-styles.product.css')).toContain('.product')
  expect(
    f
      .assets()
      .some(
        (name) =>
          name.endsWith('.css') &&
          f.read('assets/' + name).includes('.static') &&
          html.includes(name),
      ),
  ).toBe(true)
  f.put('scripts/product.ts', 'console.log(2)')
  await f.run()
  expect(f.read(loader)).not.toEqual(html)
})
it('preserves unrelated snippets', async () => {
  const f = fixture({ bundles: {} })
  f.put(loader, 'custom')
  await expect(f.run()).rejects.toThrow(/user snippet/)
  expect(f.read(loader)).toBe('custom')
  expect(f.assets()).toEqual(['manual.js'])
})
it('rolls back pruned and changed assets when packaging fails and releases the lock', async () => {
  const f = fixture()
  f.put('assets/shopivite.old.js', 'old')
  f.put('assets/shopivite-scripts.main.js', 'previous')
  unlinkSync(f.source('layout/theme.liquid'))
  await expect(f.run()).rejects.toThrow(/Incomplete theme/)
  expect(f.read('assets/shopivite.old.js')).toBe('old')
  expect(f.read('assets/shopivite-scripts.main.js')).toBe('previous')
  expect(f.assets()).toHaveLength(3)
  f.put('layout/theme.liquid', 'fixed')
  await f.run()
})
it('rejects concurrent writers, allows dry runs and recovers a dead owner', async () => {
  const f = fixture()
  const release = acquire(f.source(''))
  try {
    await expect(f.run()).rejects.toThrow(/already locked/)
    await f.run({ build: { write: false } })
  } finally {
    release()
  }
  const dir = f.source('') + '.shopivite-lock'
  mkdirSync(dir)
  writeFileSync(dir + '/2147483647-12345678-1234-1234-abcd-123456789abc', '')
  await f.run()
  expect(existsSync(dir)).toBe(false)
})
it('rejects duplicate and unsafe bundles', async () => {
  const cases: ShopiviteOptions['bundles'][] = [
    { main: { style: 'styles/main.css' } },
    { bad: { script: '../bad.js' } },
    { bad: {} },
  ]
  for (const bundles of cases) {
    await expect(fixture({ bundles }).run()).rejects.toThrow(/bundle/)
  }
})

it('offers preloads for shared static modules and excludes lazy chunks', async () => {
  const f = fixture({ bundles: { product: { script: 'scripts/product.js' } } })
  f.put('scripts/shared.js', 'export const shared = Math.random()')
  f.put(
    'scripts/main.js',
    'import {shared} from "./shared.js"; console.log(shared); import("./home.js")',
  )
  f.put('scripts/product.js', 'import {shared} from "./shared.js"; console.log(shared)')
  await f.run()
  const html = f.read(loader)
  expect(html).toContain('rel="modulepreload"')
  expect(html).not.toContain('shopivite-scripts.home.')
  for (const [, file] of html.matchAll(/'([^']+)' \| asset_url/g))
    expect(f.assets()).toContain(file)
})
