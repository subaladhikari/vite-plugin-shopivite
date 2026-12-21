import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { fixture } from './fixtures/theme'

it('builds named inputs alongside the defaults into a custom distribution', async () => {
  const f = fixture({ dist: 'release' })
  f.put('scripts/widget.js', 'console.log(42)')
  await f.run({ build: { rolldownOptions: { input: {
    landing: 'src/styles/pages/home.css', widget: 'src/scripts/widget.js',
  } } } })
  for (const file of ['styles.landing.css', 'styles.main.css', 'scripts.widget.js', 'scripts.main.js'])
    expect(existsSync(f.path('release/assets/shopivite-' + file)), file).toBe(true)
  expect(existsSync(f.path('dist'))).toBe(false)
})

it('supports input arrays without distribution packaging', async () => {
  const f = fixture({ dist: false })
  await f.run({ build: { rolldownOptions: { input: ['src/styles/pages/home.css'] } } })
  expect(f.assets()).toContain('shopivite-styles.home.css')
  expect(existsSync(f.path('dist'))).toBe(false)
})

it('rejects collisions and reports the conflicting setting', async () => {
  const f = fixture()
  for (const name of ['global', 'Main', '../outside'])
    await expect(f.run({ build: { rolldownOptions: { input: { [name]: 'src/styles/pages/home.css' } } } }))
      .rejects.toThrow(/reserved input name/)
  await expect(f.run({ build: { emptyOutDir: true } })).rejects.toThrow(/build.emptyOutDir/)
  await expect(f.run({ build: { rolldownOptions: { input: 'missing.js' } } })).rejects.toThrow(/missing build input/)
})

it('lets approved plugin assets survive subsequent builds', async () => {
  const f = fixture({ pluginAssets: ['icons.svg'] })
  await f.run({ plugins: [f.config().plugins!, {
    name: 'icons', buildStart() {
      this.emitFile({ type: 'asset', fileName: 'icons.svg', source: '<svg/>' })
    },
  }] })
  await f.run()
  expect(f.read('assets/icons.svg')).toBe('<svg/>')
})

it('rejects unsafe plugin filenames and invalid destinations', () => {
  for (const name of ['../unsafe.js', 'nested/icon.svg', 'shopivite.custom.js'])
    expect(() => fixture({ pluginAssets: [name] }).config()).toThrow(/pluginAssets/)
  expect(() => fixture({ dist: '' }).config()).toThrow(/dist/)
})
