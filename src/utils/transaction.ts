import {
  copyFileSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import type { Context } from '../types'

const stat = (path: string) => lstatSync(path, { throwIfNoEntry: false })

/**
 * Save only files that this production write can replace or prune.
 * Keep the backup beside the theme so it cannot enter a package or preview.
 */
export function snapshot(ctx: Context, outputs: string[], generated: RegExp) {
  const files = new Set(outputs)
  if (stat(ctx.assets))
    for (const name of readdirSync(ctx.assets)) if (generated.test(name)) files.add(name)
  const paths = [...files].map((name) => join('assets', name))
  const snippets = join(ctx.theme, 'snippets')
  if (stat(snippets) && !stat(snippets)?.isDirectory())
    throw new Error('Unsafe snippets directory: ' + snippets)
  if (ctx.loader) paths.push(join('snippets', 'shopivite-assets.liquid'))
  const backup = mkdtempSync(ctx.theme + '.shopivite-backup-')
  const saved: Record<string, string | null> = {}
  const clear = () => rmSync(backup, { recursive: true, force: true })
  try {
    for (const [index, name] of paths.entries()) {
      const path = join(ctx.theme, name)
      const file = stat(path)
      if (file && (!file.isFile() || file.nlink !== 1))
        throw new Error('Unsafe asset target: ' + name)
      saved[name] = file ? String(index) : null
      if (file) copyFileSync(path, join(backup, String(index)))
    }
    writeFileSync(join(backup, 'files.json'), JSON.stringify(saved, null, 2))
  } catch (error) {
    clear()
    throw error
  }

  return (commit: boolean) => {
    if (!commit) {
      try {
        for (const [name, id] of Object.entries(saved)) {
          const path = join(ctx.theme, name)
          const file = stat(path)
          if (!file && id === null) continue
          if (!stat(ctx.theme)?.isDirectory() || !stat(dirname(path))?.isDirectory())
            throw new Error('Unsafe recovery directory')
          if (file && (!file.isFile() || file.nlink !== 1))
            throw new Error('Unsafe recovery path: ' + path)
          if (id !== null) copyFileSync(join(backup, id), path)
          else if (file) unlinkSync(path)
        }
      } catch (cause) {
        throw new Error('Restore Shopivite files manually from ' + backup, { cause })
      }
    }
    clear()
  }
}
