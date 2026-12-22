import { execFileSync, spawn } from 'node:child_process'
import { readFileSync, existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const cwd = mkdtempSync(resolve(tmpdir(), 'shopivite-consumer-'))
function run(args, dir = cwd) {
  return execFileSync(process.execPath, args, { cwd: dir, encoding: 'utf8' })
}
try {
  const [pkg] = JSON.parse(run([process.env.npm_execpath, 'pack', '--json', '--ignore-scripts', '--pack-destination', cwd], process.cwd()))
  if (!pkg.files.some(f => f.path === 'dist/index.d.ts')) throw new Error('Missing declarations')
  writeFileSync(resolve(cwd, 'package.json'), '{"type":"module","private":true}')
  run([process.env.npm_execpath, 'install', '--ignore-scripts', '--no-audit', '--no-fund', './' + pkg.filename, 'vite@8', 'typescript@5'])
  writeFileSync(resolve(cwd, 'vite.config.ts'), `
    import shopify, { type ShopiviteOptions } from 'shopivite'
    import { defineConfig } from 'vite'
    const options: ShopiviteOptions = {}
    export default defineConfig({ plugins: [shopify(options)] })
  `)
  const command = 'node_modules/shopivite/dist/command.js'
  if (!run([command, '--help']).includes('shopivite dev')) throw new Error('Missing command')
  run(['node_modules/typescript/bin/tsc', '--noEmit', '--skipLibCheck', '--module', 'esnext', '--moduleResolution', 'bundler', 'vite.config.ts'])
  for (const [path, data] of Object.entries({
    'scripts/main.js': 'console.log("ok")', 'styles/main.css': 'body {color:red}',
    'layout/theme.liquid': 'hello', 'config/settings_schema.json': '[]',
  })) {
    const target = resolve(cwd, 'src', path)
    mkdirSync(resolve(target, '..'), { recursive: true })
    writeFileSync(target, data)
  }
  console.log(run(['node_modules/vite/bin/vite.js', 'build']))
  const fake = resolve(cwd, 'node_modules/@shopify/cli')
  mkdirSync(fake, { recursive: true })
  writeFileSync(resolve(fake, 'package.json'), '{"bin":{"shopify":"fake.cjs"}}')
  writeFileSync(resolve(fake, 'fake.cjs'), "require('node:fs').writeFileSync('preview.json', JSON.stringify(process.argv.slice(2)))")
  writeFileSync(resolve(cwd, 'shopify.theme.toml'), '[environments.staging]\nstore="my-store"\ntheme="123"')
  writeFileSync(resolve(cwd, 'vite.config.ts'), "import shopivite from 'shopivite'; export default {build:{watch:{}},plugins:[shopivite({cli:true})]}")
  // Change the source after the native build to prove the CLI creates a fresh package.
  writeFileSync(resolve(cwd, 'src/layout/theme.liquid'), 'CLI build')
  execFileSync(process.execPath, [command, 'build'], { cwd, timeout: 15000 })
  if (readFileSync(resolve(cwd, 'dist/layout/theme.liquid'), 'utf8') !== 'CLI build')
    throw new Error('Production package was not refreshed')
  if (existsSync(resolve(cwd, 'preview.json'))) throw new Error('Build launched Shopify CLI')

  const preview = spawn(process.execPath, [command, 'dev', '-e', 'staging'], { cwd, stdio: 'inherit' })
  try {
    const record = resolve(cwd, 'preview.json')
    for (let i = 0; i < 100 && !existsSync(record); i++) await new Promise(done => setTimeout(done, 100))
    const expected = ['theme', 'dev', '--path', resolve(cwd, 'src'), '--nodelete', '--environment', 'staging']
    if (readFileSync(record, 'utf8') !== JSON.stringify(expected)) throw new Error('Incorrect preview target')
  } finally {
    if (preview.exitCode === null && preview.signalCode === null) {
      const closed = new Promise(done => preview.once('close', done))
      preview.kill()
      await closed
    }
  }
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
