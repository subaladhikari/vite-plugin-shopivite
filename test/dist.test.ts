import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { fixture } from './fixtures/theme'

it('supports a nested Vite root with a sibling package directory', async () => {
  const f = fixture({ themeRoot: 'theme/src' })
  const { default: shopify } = await import('../src')
  await f.run({ root: f.path('theme'), plugins: [shopify()], build: { outDir: '../dist' } })
  expect(existsSync(f.path('dist/assets/shopivite-styles.main.css'))).toBe(true)
  expect(existsSync(f.path('theme/dist'))).toBe(false)
})

it('replaces a prior package and excludes maps, scripts and tooling', async () => {
  const f = fixture()
  const run = () => f.run({ build: { outDir: 'release', sourcemap: true } })
  await run()
  expect(existsSync(f.path('release/assets/shopivite-scripts.main.js.map'))).toBe(false)
  expect(existsSync(f.path('release/scripts'))).toBe(false)
  expect(existsSync(f.path('dist'))).toBe(false)
  f.put('layout/theme.liquid', 'Updated')
  await run()
  expect(readFileSync(f.path('release/layout/theme.liquid'), 'utf8')).toBe('Updated')
})

it('leaves the previous distribution intact on a packaging failure', async () => {
  const f = fixture()
  await f.run()
  f.put('layout/theme.liquid', 'Changed')
  symlinkSync(f.source('scripts'), f.source('sections'), 'junction')
  await expect(f.run()).rejects.toThrow(/Unsafe source/)
  expect(readFileSync(f.path('dist/layout/theme.liquid'), 'utf8')).toBe('Hello')
})

it('protects unrelated and overlapping folders', async () => {
  const f = fixture()
  await expect(f.run({ build: { outDir: 'src/out' } })).rejects.toThrow(/overlap/)
  await expect(f.run({ build: { outDir: '.' } })).rejects.toThrow(/overlap/)
  mkdirSync(f.path('dist'))
  writeFileSync(f.path('dist/keep'), 'safe')
  await expect(f.run()).rejects.toThrow(/unrelated/)
  expect(readFileSync(f.path('dist/keep'), 'utf8')).toBe('safe')
})
