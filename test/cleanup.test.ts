import { existsSync, unlinkSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { build, type Rolldown } from 'vite'
import { fixture } from './fixtures/theme'

vi.mock('node:fs', async importOriginal => {
  const fs = await importOriginal<typeof import('node:fs')>()
  return { ...fs, unlinkSync: vi.fn(fs.unlinkSync) }
})

const stale = 'assets/shopivite.old.png'
const locked = () => { throw Object.assign(new Error('locked'), { code: 'EBUSY' }) }

it('ignores a stale file removed by another process during cleanup', async () => {
  const f = fixture()
  f.put(stale)
  const fs = await vi.importActual<typeof import('node:fs')>('node:fs')
  vi.mocked(unlinkSync).mockImplementationOnce(path => {
    fs.unlinkSync(path)
    fs.unlinkSync(path)
  })
  await f.run()
  expect(existsSync(f.source(stale))).toBe(false)
})

it('stops production packaging when stale files are locked', async () => {
  const f = fixture()
  f.put(stale)
  vi.mocked(unlinkSync).mockImplementationOnce(locked)
  await expect(f.run()).rejects.toThrow(/locked/)
  expect(existsSync(f.path('dist'))).toBe(false)
})

it('retries a locked stale file on the next successful watch build', async () => {
  const f = fixture()
  f.put(stale)
  vi.mocked(unlinkSync).mockImplementationOnce(locked)
  const watcher = await build({ ...f.config(), build: { watch: {} } }) as Rolldown.RolldownWatcher
  try {
    await vi.waitFor(() => expect(existsSync(f.source('snippets/shopivite-styles.liquid'))).toBe(true), { timeout: 5000 })
    expect(existsSync(f.source(stale))).toBe(true)
    f.put('styles/main.css', '.new {color: blue}')
    await vi.waitFor(() => expect(existsSync(f.source(stale))).toBe(false), { timeout: 5000 })
  } finally { await watcher.close() }
})
