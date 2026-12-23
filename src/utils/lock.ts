import { randomUUID } from 'node:crypto'
import {
  lstatSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

/** Serialize writers across processes, including projects reached through directory aliases. */
export function acquire(theme: string) {
  const dir = realpathSync(theme) + '.shopivite-lock'
  const token = process.pid + '-' + randomUUID()
  const owned = join(dir, token)
  const stat = () => lstatSync(dir, { throwIfNoEntry: false })
  if (stat()) {
    if (!stat()?.isDirectory()) throw new Error('Unsafe Shopivite lock: ' + dir)
    const files = readdirSync(dir)
    const match = /^([1-9]\d*)-[0-9a-f-]{36}$/.exec(files[0])
    if (files.length !== 1 || !match) throw new Error('Inspect incomplete Shopivite lock: ' + dir)
    try {
      process.kill(Number(match[1]), 0)
      throw new Error('shopivite: theme already locked by PID ' + match[1])
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error
      // Only remove the dead owner's unique token. A competing owner has a different path.
      unlinkSync(join(dir, files[0]))
      rmdirSync(dir)
    }
  }
  mkdirSync(dir)
  try {
    writeFileSync(owned, '', { flag: 'wx' })
  } catch (error) {
    rmdirSync(dir)
    throw error
  }
  function release() {
    process.off('exit', release)
    if (!lstatSync(owned, { throwIfNoEntry: false })) return
    unlinkSync(owned)
    rmdirSync(dir)
  }
  process.once('exit', release)
  return release
}
