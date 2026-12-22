#!/usr/bin/env node
import { parseArgs } from 'node:util'

import { buildCommand } from './commands/build'
import { devCommand } from './commands/dev'

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      environment: { type: 'string', short: 'e', multiple: true },
      help: { type: 'boolean', short: 'h' },
    },
  })

  const usage = 'Usage: shopivite dev [-e, --environment <name>]\n       shopivite build'
  if (values.help) {
    console.log(usage)
    return
  }

  const [command] = positionals
  const names = values.environment ?? []
  if (positionals.length !== 1) throw new Error(usage)

  if (command === 'build' && !names.length) {
    return buildCommand()
  }

  if (
    command === 'dev' &&
    (names.length === 0 || (names.length === 1 && /^[a-z0-9][\w-]*$/i.test(names[0])))
  ) {
    return devCommand(names[0])
  }

  throw new Error(usage)
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
