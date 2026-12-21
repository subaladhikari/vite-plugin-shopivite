import { existsSync, readdirSync, writeFileSync } from 'node:fs'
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
    expect.stringMatching(/^shopivite\.photo\..+\.png$/)]))
  expect(names).toHaveLength(5)
  const chunk = names.find(name => /^shopivite-scripts\.home\..+\.js$/.test(name))
  expect(chunk).toBeTruthy()
  expect(f.read('assets/shopivite-scripts.main.js')).toContain('./' + chunk)
  expect(readdirSync(f.path('dist/assets'))).toEqual(names)
  expect(readdirSync(f.path('dist'))).toEqual(['assets','config','layout','snippets'])
})

it('rebuilds main styles and lazy scripts without packaging', async () => {
  const f = fixture()
  const watcher = await build({ ...f.config(), mode: 'development', build: { watch: {} } }) as Rolldown.RolldownWatcher
  try {
    const wait = (fn: () => boolean) => vi.waitFor(() => expect(fn()).toBe(true), { timeout: 5000 })
    await wait(() => f.assets().includes('shopivite-scripts.main.js.map'))
    await wait(() => existsSync(f.source('snippets/shopivite-styles.liquid')))
    f.put('assets/shopivite.external.png')
    f.put('styles/pages/product.css', '.product {color:red}')
    f.put('styles/main.css', '.updated {color:blue}')
    await wait(() => f.read('assets/shopivite-styles.main.css').includes('.updated'))
    expect(f.assets()).not.toContain('shopivite-styles.product.css')
    const old = f.assets().find(n => n.startsWith('shopivite-scripts.home.') && n.endsWith('.js'))!
    writeFileSync(f.source('scripts/home.js'), 'export default 2')
    await wait(() => !f.assets().includes(old) && !f.assets().includes(old + '.map'))
    expect(f.assets()).toContain('shopivite.external.png')
    expect(existsSync(f.path('dist'))).toBe(false)
  } finally { await watcher.close() }

  const restarted = await build({ ...f.config(), build: { watch: {} } }) as Rolldown.RolldownWatcher
  try {
    await vi.waitFor(() => expect(f.assets()).not.toContain('shopivite.external.png'), { timeout: 5000 })
  } finally { await restarted.close() }
})
