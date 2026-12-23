import { spawnSync } from 'node:child_process'
import { lstatSync } from 'node:fs'
import { cliEntry } from '../plugins/cli'
import { themePaths } from '../utils/paths'
import { project } from './project'

/** Run the consumer's Theme Check against existing files, preserving the CLI exit status. */
export async function checkCommand(dist: boolean) {
  const { root, options, config } = await project()
  if (!options) throw new Error('Enable shopivite() in your Vite configuration before checking.')
  if (dist && options.dist === false) throw new Error('Distribution disabled by dist: false')
  const paths = themePaths(root, options.themeRoot, options.dist || config.build?.outDir)
  const path = dist ? paths.destination : paths.theme
  if (!lstatSync(path, { throwIfNoEntry: false })?.isDirectory())
    throw new Error('Theme directory missing or unsafe: ' + path)
  const result = spawnSync(process.execPath, [cliEntry(root), 'theme', 'check', '--path', path], {
    cwd: root,
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
