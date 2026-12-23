import {
  cpSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  realpathSync,
  renameSync,
  rmSync,
} from 'node:fs'
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path'

import type { Plugin } from 'vite'

import { folders, required } from '../constants'
import type { Context, ThemePaths } from '../types'

const stat = (path: string) => lstatSync(path, { throwIfNoEntry: false })

function contains(parent: string, child: string) {
  const path = relative(parent, child)
  return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
}

// Resolve symlinks in existing ancestors even when the output does not exist yet.
function physical(path: string): string {
  if (stat(path)) {
    return realpathSync(path)
  }
  if (dirname(path) === path) {
    throw new Error('Unreachable distribution path: ' + path)
  }
  return resolve(physical(dirname(path)), basename(path))
}

function checkTheme(dir: string) {
  for (const file of required) {
    if (!stat(resolve(dir, file))?.isFile()) {
      throw new Error('Incomplete theme: ' + resolve(dir, file))
    }
  }
}

// Bind the record to the directory itself. Moving another theme into an old
// output path must not give Shopivite permission to replace it.
function ownership(theme: string, directory: string) {
  const { dev, ino, birthtimeNs } = lstatSync(directory, { bigint: true })
  return JSON.stringify({
    version: 1,
    source: physical(theme),
    identity: [dev, ino, birthtimeNs].map(String),
  })
}

function recordPath(destination: string) {
  return resolve(dirname(destination), '.' + basename(destination) + '.shopivite.json')
}

/**
 * Reject overlapping paths and populated directories without a matching build record.
 */
export function checkDestination({ theme, destination }: ThemePaths) {
  const src = physical(theme)
  const dest = physical(destination)
  if (contains(src, dest) || contains(dest, src)) {
    throw new Error('shopivite: dist and themeRoot overlap')
  }

  const record = recordPath(destination)
  const marker = stat(record)
  if (marker && (!marker.isFile() || marker.nlink !== 1)) {
    throw new Error('Unsafe distribution record: ' + record)
  }
  const saved = marker ? readFileSync(record, 'utf8') : undefined
  if (saved !== undefined) {
    let owner
    try {
      owner = JSON.parse(saved)
    } catch {
      throw new Error('Invalid distribution record: ' + record)
    }
    if (owner?.version !== 1 || owner.source !== src) {
      throw new Error('Distribution record belongs to another project: ' + record)
    }
  }

  const existing = stat(destination)
  if (!existing) {
    return
  }
  if (!existing.isDirectory()) {
    throw new Error('Unsafe distribution path: ' + destination)
  }
  const entries = readdirSync(destination, { withFileTypes: true })
  if (!entries.length) {
    return
  }
  if (entries.some((e) => !e.isDirectory() || !folders.some((name) => name === e.name))) {
    throw new Error('Refusing to replace unrelated distribution: ' + destination)
  }
  if (saved !== ownership(theme, destination)) {
    throw new Error(
      'Refusing to replace unrelated distribution: ' +
        destination +
        '. Move the existing directory aside or choose a new dist path.',
    )
  }
  checkTheme(destination)
}

/**
 * Stage the complete theme beside the destination so both rename operations stay on the same filesystem.
 */
export function packageTheme(ctx: Context) {
  const { theme, destination } = ctx
  checkDestination(ctx)
  checkTheme(theme)

  const parent = dirname(destination)
  mkdirSync(parent, { recursive: true })
  const work = mkdtempSync(resolve(parent, '.' + basename(destination) + '-'))
  const next = resolve(work, 'next')
  const previous = resolve(work, 'previous')
  let restore = false

  try {
    for (const folder of folders) {
      const source = resolve(theme, folder)
      const entry = stat(source)
      if (!entry) {
        continue
      }
      if (!entry.isDirectory()) {
        throw new Error('Unsafe source directory: ' + source)
      }
      cpSync(source, resolve(next, folder), {
        recursive: true,
        filter(path) {
          const item = lstatSync(path)
          if (!item.isDirectory() && !item.isFile()) {
            throw new Error('Unsafe theme entry: ' + path)
          }
          return !path.endsWith('.map')
        },
      })
    }

    // Recheck the destination immediately before replacing it because copying can take time.
    checkTheme(next)
    checkDestination(ctx)
    const record = resolve(work, 'owner.json')
    writeFileSync(record, ownership(theme, next))
    if (stat(destination)) {
      renameSync(destination, previous)
      restore = true
    }
    renameSync(next, destination)
    try {
      renameSync(record, recordPath(destination))
    } catch (error) {
      renameSync(destination, next)
      throw error
    }
    restore = false
  } finally {
    // If restoration fails, preserve the temporary folder for manual recovery.
    if (restore) {
      renameSync(previous, destination)
    }
    rmSync(work, { recursive: true, force: true })
  }
}

/**
 * Package the theme after asset cleanup and snippet creation have finished.
 */
export function dist(ctx: Context): Plugin {
  return {
    name: 'shopivite:dist',
    apply: 'build',
    enforce: 'post',

    writeBundle: {
      order: 'post',
      sequential: true,

      handler() {
        if (ctx.packageTheme) {
          packageTheme(ctx)
          const finish = ctx.finish
          ctx.finish = undefined
          finish?.(true)
        }
      },
    },
  }
}
