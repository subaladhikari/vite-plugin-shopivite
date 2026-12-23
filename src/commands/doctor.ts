import { existsSync, lstatSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { version } from 'vite'

import { required } from '../constants'
import { cliEntry } from '../plugins/cli'
import { checkDestination } from '../plugins/dist'
import { readLoader, templates } from '../plugins/snippets'
import { entries } from '../utils/entries'
import { previewArgs } from '../utils/environment'
import { themePaths } from '../utils/paths'
import { validate } from '../utils/validation'
import { project } from './project'

/** Run local checks only. No build, Shopify login or remote theme inspection. */
export async function doctorCommand(environment?: string) {
  let errors = 0
  let warnings = 0
  function report(level: 'ok' | 'warn' | 'error', message: string) {
    if (level === 'error') errors++
    if (level === 'warn') warnings++
    console.log('[' + level + '] ' + message)
  }
  function check(label: string, action: () => unknown) {
    try {
      action()
      report('ok', label)
    } catch (error) {
      report('error', label + ' - ' + (error as Error).message)
    }
  }

  const [major, minor] = process.versions.node.split('.').map(Number)
  report(
    major > 22 || (major === 22 && minor >= 12) ? 'ok' : 'error',
    'Node ' + process.version + ' (requires 22.12+)',
  )
  report(version.startsWith('8.') ? 'ok' : 'error', 'Vite ' + version + ' (requires 8.x)')
  const { root, config, options, file } = await project()
  if (!file || !options) {
    throw new Error(
      file ? 'Add shopivite() to ' + file : 'No Vite configuration found. Run shopivite init.',
    )
  }
  report('ok', file)
  const build = config.build ?? {}
  const paths = themePaths(root, options.themeRoot, options.dist || build.outDir)
  const theme = paths.theme
  check('Build configuration', () => validate(config))
  check('Theme directory ' + theme, () => {
    for (const dir of [theme, paths.assets]) {
      if (dir === paths.assets && !existsSync(dir)) continue
      if (!lstatSync(dir, { throwIfNoEntry: false })?.isDirectory())
        throw new Error('Missing or unsafe directory: ' + dir)
    }
  })
  check('Script and stylesheet entries', () =>
    entries(root, theme, (build.rolldownOptions ?? build.rollupOptions)?.input, options.bundles),
  )
  for (const name of required) {
    const present = lstatSync(join(theme, name), { throwIfNoEntry: false })?.isFile()
    report(
      present ? 'ok' : options.dist === false ? 'warn' : 'error',
      present ? name : 'Missing ' + name,
    )
  }
  for (const name of Object.keys(templates)) {
    const item = lstatSync(join(theme, 'snippets', name), { throwIfNoEntry: false })
    if (!item) report('warn', name + ' will be created on build.')
    else report(item.isFile() ? 'ok' : 'error', name)
  }
  if (options.bundles)
    check('Liquid loader ownership', () =>
      readLoader(join(theme, 'snippets/shopivite-assets.liquid')),
    )
  if (options.dist !== false)
    check('Distribution ' + paths.destination, () => {
      if (build.sourcemap === 'inline')
        throw new Error('Disable inline source maps before packaging.')
      checkDestination(paths)
    })
  const cli = options.cli
  if (cli) {
    check('Shopify CLI', () => {
      if (!existsSync(cliEntry(root))) throw new Error('Shopify CLI executable missing.')
    })
    const folder = dirname(file)
    check('Preview target', () =>
      previewArgs(
        folder,
        theme,
        cli === true ? undefined : cli.store,
        environment ?? process.env.SHOPIVITE_ENVIRONMENT,
      ),
    )
    if (!existsSync(join(theme, '.shopifyignore')))
      report('warn', 'Missing .shopifyignore. Review synchronization exclusions.')
  } else {
    report(environment ? 'error' : 'ok', 'Shopify preview disabled. Set cli: true to enable it.')
  }
  console.log(errors + ' errors, ' + warnings + ' warnings')
  if (errors) process.exitCode = 1
}
