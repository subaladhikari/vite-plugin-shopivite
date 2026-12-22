import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parse } from 'smol-toml'

const filename = 'shopify.theme.toml'

/** Validate the same file Shopify CLI finds by walking up from --path. */
export function previewArgs(
  root: string,
  theme: string,
  store?: string,
  selected?: string,
): string[] {
  if (selected && store) {
    throw new Error(
      'shopivite: use cli: true to select a named environment instead of a fixed store.',
    )
  }

  const file = join(root, filename)
  let dir = resolve(theme)
  while (!existsSync(join(dir, filename)) && dirname(dir) !== dir) dir = dirname(dir)
  const found = join(dir, filename)
  if (found !== file && (existsSync(found) || existsSync(file))) {
    throw new Error(
      'shopivite: place a single shopify.theme.toml beside vite.config above the theme directory.',
    )
  }
  if (!existsSync(file)) {
    if (selected) throw new Error('shopivite: missing ' + file)
    return store ? ['--store', store] : []
  }

  const name = selected ?? 'default'
  if (!/^[a-z0-9][\w-]*$/i.test(name)) throw new Error('shopivite: invalid environment name')
  let environments
  try {
    environments = parse(readFileSync(file, 'utf8')).environments
  } catch {
    // TOML diagnostics can include lines containing credentials.
    throw new Error('shopivite: cannot read or parse ' + file)
  }

  const table = environments as Record<string, Record<string, unknown>> | undefined
  const target = table && Object.hasOwn(table, name) ? table[name] : undefined
  if (!target) {
    if (!selected && store) return ['--store', store]
    throw new Error('shopivite: missing [environments.' + name + '] in ' + file)
  }
  if (store)
    throw new Error('shopivite: use cli: true when a default TOML environment is configured.')
  if (
    typeof target.store !== 'string' ||
    !/^[a-z0-9][a-z0-9-]*(?:\.myshopify\.com)?$/i.test(target.store)
  ) {
    throw new Error('shopivite: provide one store handle or myshopify.com domain for ' + name)
  }
  if (
    target.theme !== undefined &&
    ((typeof target.theme !== 'string' && !Number.isSafeInteger(target.theme)) ||
      !/^[1-9]\d*$/.test(String(target.theme)))
  ) {
    throw new Error('shopivite: use a numeric development theme ID or omit theme')
  }
  if (
    Object.keys(target).some((key) => /^(allow[-_]?live|live|environment|path|a|e)$/i.test(key))
  ) {
    throw new Error('shopivite: live, path and environment overrides are disabled for previews')
  }

  // The CLI reads credentials from TOML or its login session. Never put passwords in argv.
  return ['--environment', name]
}
