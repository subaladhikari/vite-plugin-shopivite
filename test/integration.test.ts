import { existsSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { build, type Rolldown } from 'vite'
import { fixture } from './fixtures/theme'

it('packages stable entries, relative lazy chunks and flat assets', async () => {
  const f = fixture()
  f.put('styles/main.css', 'body {background:url("./photo.png")}')
  f.put('styles/photo.png', 'x'.repeat(5000))
  await f.run()
  const names = f.assets()
  expect(names).toEqual(expect.arrayContaining(['shopivite-scripts.main.js', 'shopivite-styles.main.css',
    'shopivite-styles.home.css', expect.stringMatching(/^shopivite\.photo\..+\.png$/)]))
  expect(names).toHaveLength(6)
  const chunk = names.find(name => /^shopivite-scripts\.home\..+\.js$/.test(name))
  expect(chunk).toBeTruthy()
  expect(f.read('assets/shopivite-scripts.main.js')).toContain('./' + chunk)
  expect(readdirSync(f.path('dist/assets'))).toEqual(names)
  expect(readdirSync(f.path('dist'))).toEqual(['assets','config','layout'])
})

it('rebuilds additions, edits and deletions without packaging', async () => {
  const f = fixture()
  const watcher = await build({ ...f.config(), mode: 'development', build: { watch: {} } }) as Rolldown.RolldownWatcher
  try {
    const wait = (fn: () => boolean) => vi.waitFor(() => expect(fn()).toBe(true), { timeout: 5000 })
    await wait(() => f.assets().includes('shopivite-scripts.main.js.map'))
    f.put('styles/pages/product.css', '.product {color:red}')
    await wait(() => f.assets().includes('shopivite-styles.product.css'))
    const old = f.assets().find(n => n.startsWith('shopivite-scripts.home.') && n.endsWith('.js'))!
    writeFileSync(f.source('scripts/home.js'), 'export default 2')
    await wait(() => !f.assets().includes(old))
    unlinkSync(f.source('styles/pages/home.css'))
    await wait(() => !f.assets().includes('shopivite-styles.home.css'))
    expect(existsSync(f.path('dist'))).toBe(false)
  } finally { await watcher.close() }
})
