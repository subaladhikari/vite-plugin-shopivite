import { expect, it } from 'vitest'
import { fixture } from './fixtures/theme'

it('only includes explicitly imported styles in the main stylesheet', async () => {
  const f = fixture()
  f.put('styles/pages/a b.css', 'unparsed {')
  f.put('styles/pages/MAIN.css', '.ignored { color: green }')
  f.put('styles/main.css', '@import "./pages/home.css"; body {color: red}')
  await f.run()
  expect(f.assets().filter(name => name.endsWith('.css'))).toEqual(['shopivite-styles.main.css'])
  const css = f.read('assets/shopivite-styles.main.css')
  expect(css).toContain('.home')
  expect(css).not.toContain('.ignored')
})
