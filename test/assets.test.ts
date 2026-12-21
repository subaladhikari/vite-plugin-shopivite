import { mkdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { fixture } from './fixtures/theme'

it('cleans only its own namespace after writing', async () => {
  const f = fixture()
  f.put('assets/shopivite-scripts.old.js.map')
  f.put('assets/shopivite.old.png')
  f.put('assets/vite-scripts.main.js')
  await f.run({ build: { write: false } })
  expect(f.assets()).toContain('shopivite.old.png')
  f.put('scripts/main.js', 'export const =')
  await expect(f.run()).rejects.toThrow()
  expect(f.assets()).toContain('shopivite.old.png')
  f.put('scripts/main.js', 'console.log(1)')
  await f.run()
  expect(f.assets()).not.toContain('shopivite.old.png')
  expect(f.assets()).not.toContain('shopivite-scripts.old.js.map')
  expect(f.assets()).toContain('vite-scripts.main.js')
  expect(f.read('assets/manual.js')).toBe('keep')
})

it('rejects directory targets and unexpected plugin outputs', async () => {
  const f = fixture()
  const { plugins } = f.config()
  await expect(f.run({ plugins: [plugins, {
    name: 'foreign', buildStart() {
      this.emitFile({ type: 'asset', fileName: 'manual.js', source: 'oops' })
    },
  }] })).rejects.toThrow(/Unexpected asset/)
  expect(f.read('assets/manual.js')).toBe('keep')
  mkdirSync(f.source('assets/shopivite-scripts.main.js'))
  await expect(f.run()).rejects.toThrow(/Unsafe asset/)
})
