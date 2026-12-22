import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { previewArgs } from '../src/utils/environment'
import { fixture } from './fixtures/theme'

it('selects one root environment without putting credentials in arguments', () => {
  const f = fixture()
  f.put(
    '../shopify.theme.toml',
    `
[environments.default]
store = "first"
[environments.staging]
store = "second.myshopify.com"
theme = "123"
password = "private-value"
`,
  )
  const args = (name?: string) => previewArgs(f.root, f.source(''), undefined, name)
  expect(args()).toEqual(['--environment', 'default'])
  expect(args('staging')).toEqual(['--environment', 'staging'])
  expect(() => args('missing')).toThrow(/missing/)
  expect(() => args('first,second')).toThrow(/invalid/)
  f.put('shopify.theme.toml', '')
  expect(() => args('staging')).toThrow(/single/)
})

it('rejects unsafe targets and redacts parser failures', () => {
  const f = fixture()
  const args = () => previewArgs(f.root, f.source(''), undefined, 'local')
  expect(args).toThrow(/missing/)
  for (const override of [
    'allow-live = true',
    'theme = "live"',
    'path = "other"',
    'theme = ["123"]',
  ]) {
    f.put('../shopify.theme.toml', '[environments.local]\nstore="shop"\n' + override)
    expect(args).toThrow()
  }
  f.put('../shopify.theme.toml', 'password = "private-value')
  expect(args).toThrow(/^shopivite: cannot read or parse /)
  expect(args).not.toThrow(/private-value/)
})

it('leaves the example ignore lists to Shopify CLI for both environments', () => {
  const f = fixture()
  const template = new URL('../example/shopify.theme.toml.example', import.meta.url)
  f.put('../shopify.theme.toml', readFileSync(template, 'utf8'))

  for (const name of ['default', 'staging']) {
    expect(previewArgs(f.root, f.source(''), undefined, name)).toEqual(['--environment', name])
  }
})
