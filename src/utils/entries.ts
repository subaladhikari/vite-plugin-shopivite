import { lstatSync } from 'node:fs'
import type { ShopiviteOptions } from '../types'
import { basename, extname, resolve, isAbsolute } from 'node:path'

type Input = string | string[] | Record<string, string>
const isFile = (file: string) => lstatSync(file, { throwIfNoEntry: false })?.isFile()

/**
 * Resolve required entries from the theme and additional input paths from the Vite root.
 */
export function entries(
  root: string,
  theme: string,
  extra: Input = {},
  bundles: ShopiviteOptions['bundles'] = {},
) {
  const scripts = ['main.js', 'main.ts']
    .map((name) => resolve(theme, 'scripts', name))
    .filter(isFile)
  if (scripts.length !== 1) {
    throw new Error(
      'shopivite: provide exactly one scripts/main.js or scripts/main.ts in ' +
        theme +
        (scripts.length ? ' (both exist)' : ' (neither exists)'),
    )
  }

  const global = resolve(theme, 'styles/main.css')
  if (!isFile(global)) {
    throw new Error('shopivite: missing styles/main.css in ' + theme)
  }

  // Separate internal entry names keep the script and stylesheet from competing for the main key.
  const input: Record<string, string> = { main: scripts[0], global }
  const styles = new Set<string>()
  const names = new Set(Object.keys(input))
  const key = (path: string) => (process.platform === 'win32' ? path.toLowerCase() : path)
  const paths = new Set(Object.values(input).map(key))

  const files = typeof extra === 'string' ? [extra] : extra
  const pairs = Array.isArray(files)
    ? files.map((file) => [basename(file, extname(file)), file])
    : Object.entries(files)

  // Give paired styles a distinct internal key. Liquid uses the public bundle name.
  const paired = new Map<string, string>()
  const reserved = new Set(pairs.map(([name]) => name.toLowerCase()))
  for (const [name, entry] of Object.entries(bundles)) {
    if (
      !/^[a-z0-9][a-z0-9_-]*$/i.test(name) ||
      names.has(name.toLowerCase()) ||
      reserved.has(name.toLowerCase()) ||
      !entry ||
      typeof entry !== 'object' ||
      !Object.keys(entry).length ||
      Object.keys(entry).some((k) => k !== 'script' && k !== 'style')
    )
      throw new Error('shopivite: invalid or duplicate bundle ' + name)
    reserved.add(name.toLowerCase())
    for (const [kind, file] of Object.entries(entry)) {
      if (
        typeof file !== 'string' ||
        isAbsolute(file) ||
        file.replaceAll('\\', '/').split('/').includes('..') ||
        !(kind === 'script' ? /\.[jt]s$/i : /\.css$/i).test(file)
      )
        throw new Error('shopivite: invalid ' + kind + ' path in bundle ' + name)
      const id = kind === 'style' && entry.script ? name + '__shopivite_style' : name
      if (id !== name) paired.set(id + '.css', name + '.css')
      pairs.push([id, resolve(theme, file)])
    }
  }

  for (const [name, file] of pairs) {
    if (
      !/^[\w-]+(?:\.[\w-]+)*$/.test(name) ||
      name === '__proto__' ||
      names.has(name.toLowerCase())
    ) {
      throw new Error(
        'shopivite: invalid or reserved input name "' +
          name +
          '". Use unique flat names other than main and global.',
      )
    }

    const path = resolve(root, file)
    if (!isFile(path)) {
      throw new Error('shopivite: missing build input ' + path)
    }
    if (paths.has(key(path))) {
      throw new Error('shopivite: duplicate build input ' + path)
    }
    paths.add(key(path))
    input[name] = path
    names.add(name.toLowerCase())
    if (/\.(css|scss|sass|less|styl|stylus|pcss|postcss)$/i.test(file)) {
      styles.add(name + '.css')
    }
  }

  return { input, styles, paired }
}
