import { existsSync, readFileSync } from 'node:fs'
import { build, type Rolldown } from 'vite'
import { expect, it, vi } from 'vitest'
import { fixture } from './fixtures/theme'

it('runs a single preview against the written theme and stops it with the watcher', async () => {
  const f = fixture({ themeRoot: 'theme', cli: { store: 'my-store' } })
  f.put(
    '../node_modules/@shopify/cli/package.json',
    JSON.stringify({ bin: { shopify: 'preview.cjs' } }),
  )
  f.put(
    '../node_modules/@shopify/cli/preview.cjs',
    `
    const fs = require('node:fs')
    const args = process.argv.slice(2)
    const theme = args[args.indexOf('--path') + 1]
    const ready = ['assets/shopivite-scripts.main.js','snippets/shopivite-styles.liquid']
      .every(file => fs.existsSync(require('node:path').join(theme, file)))
    fs.appendFileSync('starts', JSON.stringify({pid: process.pid, args, ready}))
    setInterval(() => {}, 500)
  `,
  )
  f.put('scripts/main.js', 'export const =')
  const watch = (await build({
    ...f.config(),
    mode: 'development',
    build: { watch: {} },
  })) as Rolldown.RolldownWatcher
  const record = () => JSON.parse(readFileSync(f.path('starts'), 'utf8'))
  try {
    await new Promise<void>((done) => {
      watch.on('event', (event) => {
        if (event.code === 'ERROR') done()
      })
    })
    expect(existsSync(f.path('starts'))).toBe(false)
    f.put('scripts/main.js', 'console.log("fixed")')
    await vi.waitFor(() => expect(existsSync(f.path('starts'))).toBe(true), { timeout: 5000 })
    expect(record()).toMatchObject({
      ready: true,
      args: ['theme', 'dev', '--path', f.path('theme'), '--nodelete', '--store', 'my-store'],
    })
    f.put('styles/main.css', '.rebuilt { color: red }')
    await vi.waitFor(
      () => expect(f.read('assets/shopivite-styles.main.css')).toContain('.rebuilt'),
      { timeout: 5000 },
    )
  } finally {
    await watch.close()
  }
  const { pid } = record()
  expect(() => process.kill(pid, 0)).toThrow()
})

it('does not require a CLI for one-off builds', async () => {
  const f = fixture({ cli: true })
  await f.run()
  await f.run({ mode: 'development' })
  expect(f.assets()).toContain('shopivite-styles.main.css')
})

it('rejects CLI flags and theme overrides in the store option', () => {
  expect(() => fixture({ cli: { store: '--allow-live' } }).config()).toThrow(/cli expects/)
  expect(() =>
    fixture({ cli: { store: 'test', theme: '123' } as { store: string } }).config(),
  ).toThrow(/cli expects/)
})

it('validates the preview environment before writing theme assets', async () => {
  const f = fixture({ cli: true })
  f.put('../shopify.theme.toml', '[environments.default]\nstore="my-store"\nallow-live=true')
  await expect(build({ ...f.config(), mode: 'development', build: { watch: {} } })).rejects.toThrow(
    /overrides are disabled/,
  )
  expect(f.assets()).toEqual(['manual.js'])
})
