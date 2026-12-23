import { statSync, unlinkSync, utimesSync } from 'node:fs'

import { build, type Rolldown } from 'vite'
import { expect, it, vi } from 'vitest'

import { fixture } from './fixtures/theme'

it('isolates CSS and script writes while repairing missing or modified outputs', async () => {
  const f = fixture({ bundles: {} })
  const js = 'assets/shopivite-scripts.main.js'
  const css = 'assets/shopivite-styles.main.css'
  const stamp = (file: string) => statSync(f.source(file)).mtimeMs
  const mark = (file: string) => utimesSync(f.source(file), 1000000000, 1000000000)
  const wait = (check: () => void) => vi.waitFor(check, { timeout: 5000 })
  f.put('styles/main.css', '@import "./colors.css";')
  f.put('styles/colors.css', '.before { color: red }')
  const watcher = (await build({
    ...f.config(),
    mode: 'development',
    build: { watch: {} },
  })) as Rolldown.RolldownWatcher

  try {
    await wait(() => expect(f.read('snippets/shopivite-styles.liquid')).toContain('stylesheet_tag'))
    const loader = 'snippets/shopivite-assets.liquid'
    await wait(() => expect(f.read(loader)).toContain('shopivite-scripts.main.js'))
    await expect(f.run()).rejects.toThrow(/already locked/)
    mark(loader)
    mark(js)
    mark(js + '.map')
    const script = f.read(js)
    f.put('styles/colors.css', '.after { color: blue }')
    await wait(() => expect(f.read(css)).toContain('.after'))
    expect(stamp(loader)).toBe(1000000000000)
    expect(stamp(js)).toBe(1000000000000)
    expect(stamp(js + '.map')).toBe(1000000000000)

    mark(css)
    f.put('scripts/main.js', 'console.log("updated")')
    await wait(() => expect(f.read(js)).toContain('updated'))
    expect(stamp(css)).toBe(1000000000000)

    const expected = f.read(css)
    f.put(css, expected.replace('.after', '.wrong'))
    unlinkSync(f.source(js + '.map'))
    f.put('scripts/main.js', 'console.log("another")')
    await wait(() => {
      expect(f.read(css)).toBe(expected)
      expect(f.read(js + '.map')).toContain('main.js')
      expect(f.read(js)).not.toEqual(script)
    })
  } finally {
    await watcher.close()
  }
  await f.run()
})
