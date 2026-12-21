import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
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
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
