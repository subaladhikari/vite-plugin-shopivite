#!/usr/bin/env node
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'

import { buildCommand } from './commands/build'
import { checkCommand } from './commands/check'
import { devCommand } from './commands/dev'
import { doctorCommand } from './commands/doctor'
import { initCommand } from './commands/init'

const usage = `Usage:
  shopivite init [--ts] [--theme-root <path>]  Add missing files to a theme
  shopivite doctor [-e <name>]                 Check the local project
  shopivite check [--dist]                     Run Shopify Theme Check
  shopivite dev [-e <name>]                    Start the development preview
  shopivite build                              Package the theme

  -e, --environment <name>  Select a Shopify environment
  -v, --version             Show the installed version
  -h, --help                Show this help`

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      environment: { type: 'string', short: 'e', multiple: true },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
      dist: { type: 'boolean' },
      ts: { type: 'boolean' },
      'theme-root': { type: 'string' },
    },
  })
  if (values.help || !process.argv.slice(2).length) {
    console.log(usage)
    return
  }
  if (values.version) {
    const { version } = createRequire(import.meta.url)('../package.json')
    console.log(version)
    return
  }

  const [command] = positionals
  const names = values.environment ?? []
  if (
    positionals.length !== 1 ||
    names.length > 1 ||
    (names.length && !/^[a-z0-9][\w-]*$/i.test(names[0]))
  )
    throw new Error(usage)

  if (command === 'check' && !names.length && !values.ts && values['theme-root'] === undefined)
    return checkCommand(!!values.dist)
  if (values.dist) throw new Error(usage)
  if (command === 'init' && !names.length) return initCommand(!!values.ts, values['theme-root'])
  if (values.ts || values['theme-root'] !== undefined) throw new Error(usage)
  if (command === 'build' && !names.length) return buildCommand()
  if (command === 'dev') return devCommand(names[0])
  if (command === 'doctor') return doctorCommand(names[0])
  throw new Error(usage)
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
