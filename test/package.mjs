import { deepStrictEqual } from 'node:assert'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import {
  readFileSync,
  realpathSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

// Child processes can resolve macOS /var to /private/var when reading their cwd.
const cwd = realpathSync(mkdtempSync(resolve(tmpdir(), 'shopivite-consumer-')))

function run(args, dir = cwd) {
  return execFileSync(process.execPath, args, { cwd: dir, encoding: 'utf8' })
}
try {
  const [pkg] = JSON.parse(
    run(
      [process.env.npm_execpath, 'pack', '--json', '--ignore-scripts', '--pack-destination', cwd],
      process.cwd(),
    ),
  )
  if (!pkg.files.some((f) => f.path === 'dist/index.d.ts')) throw new Error('Missing declarations')
  writeFileSync(resolve(cwd, 'package.json'), '{"type":"module","private":true}')
  run([
    process.env.npm_execpath,
    'install',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    './' + pkg.filename,
    'vite@8',
    'typescript@5',
  ])
  writeFileSync(
    resolve(cwd, 'vite.config.ts'),
    `
    import shopify, { type ShopiviteOptions } from 'vite-plugin-shopivite'
    import { defineConfig } from 'vite'
    const options: ShopiviteOptions = {}
    export default defineConfig({ plugins: [shopify(options)] })
  `,
  )
  const command = 'node_modules/vite-plugin-shopivite/dist/command.js'
  if (run([command, '--version']).trim() !== pkg.version) throw new Error('Version mismatch')
  if (!run([command, '--help']).includes('shopivite dev')) throw new Error('Missing command')
  run([
    'node_modules/typescript/bin/tsc',
    '--noEmit',
    '--skipLibCheck',
    '--module',
    'esnext',
    '--moduleResolution',
    'bundler',
    'vite.config.ts',
  ])
  for (const [path, data] of Object.entries({
    'scripts/main.js': 'console.log("ok")',
    'styles/main.css': 'body {color:red}',
    'layout/theme.liquid': 'hello',
    'config/settings_schema.json': '[]',
  })) {
    const target = resolve(cwd, 'src', path)
    mkdirSync(resolve(target, '..'), { recursive: true })
    writeFileSync(target, data)
  }
  console.log(run(['node_modules/vite/bin/vite.js', 'build']))
  const fake = resolve(cwd, 'node_modules/@shopify/cli')
  mkdirSync(fake, { recursive: true })
  writeFileSync(resolve(fake, 'package.json'), '{"bin":{"shopify":"fake.cjs"}}')
  writeFileSync(
    resolve(fake, 'fake.cjs'),
    "require('node:fs').writeFileSync('preview.json', JSON.stringify(process.argv.slice(2))); process.exitCode=7",
  )
  writeFileSync(
    resolve(cwd, 'shopify.theme.toml'),
    '[environments.staging]\nstore="my-store"\ntheme="123"',
  )
  writeFileSync(
    resolve(cwd, 'vite.config.ts'),
    "import shopivite from 'vite-plugin-shopivite'; export default {build:{watch:{}},plugins:[shopivite({cli:true})]}",
  )
  // Change the source after the native build to prove the CLI creates a fresh package.
  writeFileSync(resolve(cwd, 'src/layout/theme.liquid'), 'CLI build')
  writeFileSync(
    resolve(cwd, 'src/scripts/main.js'),
    "console.log(import.meta.env.DEV ? 'dev-flag' : 'prod-flag')",
  )
  execFileSync(process.execPath, [command, 'build'], { cwd, timeout: 15000 })
  if (readFileSync(resolve(cwd, 'dist/layout/theme.liquid'), 'utf8') !== 'CLI build')
    throw new Error('Production package was not refreshed')
  if (existsSync(resolve(cwd, 'preview.json'))) throw new Error('Build launched Shopify CLI')

  const script = resolve(cwd, 'src/assets/shopivite-scripts.main.js')
  if (!readFileSync(script, 'utf8').includes('prod-flag') || existsSync(script + '.map'))
    throw new Error('Production inherited watch settings')

  for (const folder of ['src', 'dist']) {
    const args = [command, 'check', ...(folder === 'dist' ? ['--dist'] : [])]
    let status
    try {
      run(args)
    } catch (error) {
      status = error.status
    }
    if (status !== 7) throw new Error('Unexpected Theme Check exit status: ' + status)
    deepStrictEqual(JSON.parse(readFileSync(resolve(cwd, 'preview.json'), 'utf8')), [
      'theme',
      'check',
      '--path',
      resolve(cwd, folder),
    ])
    rmSync(resolve(cwd, 'preview.json'))
  }

  const sandbox = resolve(cwd, 'starter')
  mkdirSync(sandbox)
  const bin = resolve(cwd, command)
  run([bin, 'init', '--ts', '--theme-root', 'theme'], sandbox)
  const entry = resolve(sandbox, 'theme/scripts/main.ts')
  writeFileSync(entry, '// custom code')
  run([bin, 'init'], sandbox)
  if (
    readFileSync(entry, 'utf8') !== '// custom code' ||
    existsSync(resolve(sandbox, 'theme/scripts/main.js'))
  )
    throw new Error('init changed existing entries')
  if (!existsSync(resolve(sandbox, 'theme/snippets/shopivite-styles.liquid')))
    throw new Error('Missing styles snippet')
  const diagnosis = spawnSync(process.execPath, [bin, 'doctor'], { cwd: sandbox, encoding: 'utf8' })
  if (diagnosis.status !== 1 || !diagnosis.stdout.includes('Missing layout/theme.liquid'))
    throw new Error('Missed incomplete theme: ' + diagnosis.stderr)
  const healthy = run([command, 'doctor', '-e', 'staging'])
  if (!healthy.includes('0 errors') || existsSync(resolve(cwd, 'preview.json')))
    throw new Error('Doctor failed: ' + healthy)

  const basic = resolve(cwd, 'basic')
  mkdirSync(basic)
  run([bin, 'init'], basic)
  for (const name of [
    'vite.config.mjs',
    'src/scripts/main.js',
    'src/styles/main.css',
    'src/.shopifyignore',
    'shopify.theme.toml.example',
  ]) {
    if (!existsSync(resolve(basic, name))) throw new Error('Missing scaffold file ' + name)
  }
  const original = resolve(basic, 'src/snippets/shopivite-scripts.liquid')
  writeFileSync(original, '')
  run([bin, 'init', '--ts'], basic)
  if (readFileSync(original, 'utf8') !== '' || existsSync(resolve(basic, 'src/scripts/main.ts')))
    throw new Error('init overwrote existing setup')
  const outside = spawnSync(process.execPath, [bin, 'init', '--theme-root', '../outside'], {
    cwd: resolve(cwd, 'basic'),
    encoding: 'utf8',
  })
  if (outside.status !== 1 || existsSync(resolve(cwd, 'outside')))
    throw new Error('Unexpected outside writes')
  const preview = spawn(process.execPath, [command, 'dev', '-e', 'staging'], {
    cwd,
    stdio: 'inherit',
  })
  try {
    // Wait for the fake CLI to finish writing its arguments and the watcher to close.
    const code = await Promise.race([
      new Promise((done, reject) => {
        preview.once('error', reject)
        preview.once('close', done)
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Preview did not stop within 15s')), 15000).unref(),
      ),
    ])
    if (code !== 7) throw new Error('Did not propagate preview failure: ' + code)
    const record = resolve(cwd, 'preview.json')
    const expected = [
      'theme',
      'dev',
      '--path',
      resolve(cwd, 'src'),
      '--nodelete',
      '--environment',
      'staging',
    ]
    deepStrictEqual(JSON.parse(readFileSync(record, 'utf8')), expected)
    if (
      !readFileSync(script, 'utf8').includes('dev-flag') ||
      readFileSync(script, 'utf8').includes('prod-flag')
    )
      throw new Error('Wrong DEV flag')
  } finally {
    if (preview.exitCode === null && preview.signalCode === null) {
      const closed = new Promise((done) => preview.once('close', done))
      preview.kill()
      await closed
    }
  }
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
