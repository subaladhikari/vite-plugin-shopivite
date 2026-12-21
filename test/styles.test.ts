import { expect, it } from 'vitest'
import { fixture } from './fixtures/theme'

it('reserves main and validates page names', async () => {
  const f = fixture()
  f.put('styles/pages/a b.css')
  await expect(f.run()).rejects.toThrow(/Invalid page/)
  f.put('styles/pages/MAIN.css')
  await expect(f.run()).rejects.toThrow(/Duplicate page/)
})

it('emits stable dotted page names without private partials', async () => {
  const f = fixture()
  f.put('styles/pages/page.faq.css', '.faq {color: red}')
  await f.run()
  expect(f.assets()).toContain('shopivite-styles.page.faq.css')
  expect(f.assets().some(n => n.includes('_shared'))).toBe(false)
})
