import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

import { header, templates } from '../plugins/snippets'
import { project } from './project'

const example = `[environments.default]
store = "your-store.myshopify.com"
live-reload = "hot-reload"
ignore = ["config/settings_data.json", "templates/*.json", "templates/**/*.json", "sections/*.json", "locales/*.json"]
`

/** Only scaffold files inside the current project. Never follow a linked parent. */
function checkPath(path: string) {
  const local = relative(process.cwd(), path)
  if (isAbsolute(local) || local === '..' || local.startsWith('..' + sep)) {
    throw new Error('Initialization requires a theme inside the current project.')
  }
  for (let dir = path; relative(process.cwd(), dir) !== ''; dir = dirname(dir)) {
    const item = lstatSync(dir, { throwIfNoEntry: false })
    if (item && !item.isDirectory()) throw new Error('Expected a real directory: ' + dir)
  }
}

export async function initCommand(ts: boolean, requested?: string) {
  const { root, options, file } = await project()
  if (requested !== undefined && !requested.trim()) throw new Error('Provide a theme directory.')
  if (options && requested && resolve(root, requested) !== resolve(root, options.themeRoot)) {
    throw new Error('--theme-root conflicts with the configured themeRoot.')
  }

  const source =
    options?.themeRoot ?? requested ?? (existsSync(join(root, 'layout/theme.liquid')) ? '.' : 'src')
  const theme = resolve(root, source)
  const scripts = join(theme, 'scripts')
  const styles = join(theme, 'styles')
  const snippets = join(theme, 'snippets')
  for (const path of [theme, scripts, styles, snippets, join(theme, 'assets')]) checkPath(path)

  const existing = ['main.js', 'main.ts'].filter((name) => existsSync(join(scripts, name)))
  if (existing.length > 1)
    throw new Error('Choose one of scripts/main.js and scripts/main.ts first.')
  const script = existing[0] ?? (ts ? 'main.ts' : 'main.js')
  const files = new Map([
    [join(scripts, script), '// Theme JavaScript entry.\n'],
    [join(styles, 'main.css'), '/* Global theme styles. */\n'],
    [join(theme, '.shopifyignore'), 'scripts/*\nstyles/*\nassets/*.map\n'],
    [resolve('shopify.theme.toml.example'), example],
  ])
  for (const [name, tag] of Object.entries(templates)) {
    files.set(join(snippets, name), header + tag + '\n')
  }

  if (!file) {
    // Packaging inside the theme would overlap its source directory.
    const settings = {
      themeRoot: relative(root, theme).split(sep).join('/') || '.',
      cli: true,
      ...(root === theme ? { dist: false } : {}),
    }
    files.set(
      resolve(ts ? 'vite.config.ts' : 'vite.config.mjs'),
      `import { defineConfig } from 'vite'\nimport shopivite from 'vite-plugin-shopivite'\n\nexport default defineConfig({\n  plugins: [shopivite(${JSON.stringify(settings)})],\n})\n`,
    )
  }

  mkdirSync(join(theme, 'assets'), { recursive: true })
  for (const [path, contents] of files) {
    mkdirSync(dirname(path), { recursive: true })
    try {
      writeFileSync(path, contents, { flag: 'wx' })
      console.log('Created', relative(process.cwd(), path))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      console.log('Kept', relative(process.cwd(), path))
    }
  }
  if (file && !options)
    console.warn('Add shopivite({ cli: true }) to your existing Vite config and check themeRoot.')
  console.log(
    "Render 'shopivite-styles' and 'shopivite-scripts' in your layout. Run shopivite doctor to check your setup.",
  )
}
