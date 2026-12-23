import { cpSync, existsSync, renameSync } from 'node:fs'

import { fileURLToPath } from 'node:url'
import { createLogger } from 'vite'
import { expect, it, vi } from 'vitest'

import { fixture } from './fixtures/theme'

it('rejects an unrelated Shopify theme even if it looks like a package', async () => {
  const f = fixture()
  f.put('../dist/layout/theme.liquid', 'Merchant layout')
  f.put('../dist/config/settings_schema.json', '[]')
  await expect(f.run()).rejects.toThrow(/unrelated distribution/)
  expect(f.read('../dist/layout/theme.liquid')).toBe('Merchant layout')
})

it('does not transfer ownership to a new directory at the old path', async () => {
  const f = fixture()
  await f.run()
  renameSync(f.path('dist'), f.path('saved'))
  f.put('../dist/layout/theme.liquid', 'Other theme')
  f.put('../dist/config/settings_schema.json', '[]')
  await expect(f.run()).rejects.toThrow(/unrelated distribution/)
  expect(f.read('../dist/layout/theme.liquid')).toBe('Other theme')
})

it('rejects embedded source maps before packaging', async () => {
  const f = fixture()
  await expect(f.run({ build: { sourcemap: 'inline' } })).rejects.toThrow(/inline source maps/)
  expect(existsSync(f.path('dist'))).toBe(false)
})

it('preserves filenames for identical CSS entries', async () => {
  const f = fixture()
  f.put('styles/another.css', f.read('styles/main.css'))
  f.put('styles/same.css', f.read('styles/main.css'))
  await f.run({
    build: {
      rolldownOptions: {
        input: { product: 'src/styles/another.css', catalog: 'src/styles/same.css' },
      },
    },
  })
  for (const name of ['product', 'catalog']) {
    expect(f.read('../dist/assets/shopivite-styles.' + name + '.css')).toBe(
      f.read('assets/shopivite-styles.main.css'),
    )
  }
})

it('does not mutate the original Vite options on repeated builds', async () => {
  const f = fixture()
  const options = { build: { rolldownOptions: { input: ['src/styles/pages/home.css'] } } }
  await f.run(options)
  await f.run(options)
  expect(options.build.rolldownOptions.input).toEqual(['src/styles/pages/home.css'])
})

it.each([true, false])('warns only for static CSS dependencies (static: %s)', async (isStatic) => {
  const f = fixture()
  f.put('scripts/main.js', isStatic ? 'import "./home.js"' : 'import("./home.js")')
  f.put('scripts/home.js', 'import "../styles/pages/home.css"; console.log(1)')
  const logger = createLogger('silent')
  const warn = vi.spyOn(logger, 'warn')
  await f.run({ customLogger: logger })
  expect(warn.mock.calls.some(([message]) => message.includes('Static JavaScript imports'))).toBe(
    isStatic,
  )
})

it('rebuilds the example theme without shipping the local ownership record', async () => {
  const f = fixture({ themeRoot: 'example/src' })
  cpSync(fileURLToPath(new URL('../example/src/', import.meta.url)), f.source(''), {
    recursive: true,
    // Keep the fixture stylesheet. CI builds the Tailwind entry with the example’s own config.
    filter: (path) => !path.replaceAll('\\', '/').endsWith('/styles/main.css'),
  })
  const build = {
    rolldownOptions: {
      external: (id: string) => id.startsWith('@theme/') || id === '@shopify/events',
    },
  }
  await f.run({ build })
  await f.run({ build })
  expect(existsSync(f.path('.dist.shopivite.json'))).toBe(true)
  expect(existsSync(f.path('dist/.dist.shopivite.json'))).toBe(false)
  expect(existsSync(f.path('dist/assets/shopivite-scripts.main.js'))).toBe(true)
  expect(existsSync(f.path('dist/assets/shopivite-styles.home.css'))).toBe(false)
}, 60000)
