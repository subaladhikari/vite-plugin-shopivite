import { readdirSync, lstatSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import type { Context } from './types'

export function styles(ctx: Context): Plugin {
  return {
    name: 'shopivite:styles',
    apply: 'build',
    buildStart() {
      const parent = resolve(ctx.theme, 'styles')
      const dir = resolve(parent, 'pages')
      this.addWatchFile(parent)
      const pages = lstatSync(dir, { throwIfNoEntry: false })
      if (!pages) return
      if (!pages.isDirectory()) this.error('Expected a real styles/pages directory')
      this.addWatchFile(dir)
      const names = new Set(['main.css'])
      for (const file of readdirSync(dir).sort()) {
        if (file.startsWith('_') || !file.endsWith('.css')) continue
        const id = resolve(dir, file)
        if (!lstatSync(id).isFile()) continue
        if (!/^[\w-]+(?:\.[\w-]+)*\.css$/.test(file)) this.error('Invalid page style: ' + file)
        if (names.has(file.toLowerCase())) this.error('Duplicate page style: ' + file)
        names.add(file.toLowerCase())
        this.emitFile({ type: 'chunk', name: 'page-' + file, id })
      }
    },
  }
}
