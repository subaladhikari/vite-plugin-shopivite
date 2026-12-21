import { renameSync, unlinkSync } from 'node:fs'
import { expect, it } from 'vitest'
import shopify from '../src'
import { fixture } from './fixtures/theme'

it('supports a custom root, TS, aliases and external modules', async () => {
  const f = fixture({ themeRoot: 'theme' })
  renameSync(f.source('scripts/main.js'), f.source('scripts/main.ts'))
  f.put('scripts/main.ts', 'import "@theme/events"; import value from "@custom"; const a:number=value; console.log(a)')
  await f.run({ resolve: { alias: { '@custom': f.source('scripts/home.js') } },
    build: { rolldownOptions: { external: ['@theme/events'] } } })
  expect(f.read('assets/shopivite-scripts.main.js')).toContain('@theme/events')
  expect(f.assets()).toContain('shopivite-styles.main.css')
})

it('rejects ambiguous entries, prefix overrides and conflicting settings', async () => {
  // @ts-expect-error JavaScript callers must also be prevented from overriding the prefix.
  expect(() => shopify({ vitePrefix: 'custom' })).toThrow(/vitePrefix/)
  const f = fixture()
  await expect(f.run({ build: { manifest: true } })).rejects.toThrow(/conflicting/)
  f.put('scripts/main.ts')
  await expect(f.run()).rejects.toThrow(/exactly one/)
  unlinkSync(f.source('scripts/main.ts'))
  unlinkSync(f.source('styles/main.css'))
  await expect(f.run()).rejects.toThrow(/missing styles/)
})

it('rejects unsafe output overrides without changing assets', async () => {
  const f = fixture()
  for (const build of [
    { emptyOutDir: true },
    { rolldownOptions: { output: [{}, {}] } },
    { rolldownOptions: { input: 'other.js' } },
    { rolldownOptions: { output: { entryFileNames: 'manual.js' } } },
  ]) await expect(f.run({ build })).rejects.toThrow(/conflicting/)
  expect(f.read('assets/manual.js')).toBe('keep')
})
