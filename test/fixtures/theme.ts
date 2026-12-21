import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { afterEach } from 'vitest'
import { build, type InlineConfig } from 'vite'
import shopify, { type ShopiviteOptions } from '../../src'

const roots: string[] = []
afterEach(() => {
  for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

export function fixture(options: ShopiviteOptions = {}) {
  const root = mkdtempSync(resolve('.test-'))
  roots.push(root)
  const path = (file: string) => resolve(root, file)
  const source = (file: string) => resolve(root, options.themeRoot ?? 'src', file)
  function put(file: string, contents = '') {
    mkdirSync(dirname(source(file)), { recursive: true })
    writeFileSync(source(file), contents)
  }
  put('scripts/main.js', 'window.load = () => import("@scripts/home.js")')
  put('scripts/home.js', 'export default 1')
  put('styles/main.css', 'body {color: red}')
  put('styles/pages/home.css', '.home {color: blue}')
  put('styles/pages/_shared.css', 'div {}')
  put('layout/theme.liquid', 'Hello')
  put('config/settings_schema.json', '[]')
  put('assets/manual.js', 'keep')
  const config = (): InlineConfig => ({ root, plugins: [shopify(options)], configFile: false, logLevel: 'silent' })
  return { root, path, source, put, config,
    assets: () => readdirSync(source('assets')),
    read: (file: string) => readFileSync(source(file), 'utf8'),
    run: (extra: InlineConfig = {}) => build({ ...config(), ...extra }),
  }
}
