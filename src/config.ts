import { prefix } from './constants'
import { lstatSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizePath, type Plugin } from 'vite'
import { checkDestination } from './dist'
import type { Context } from './types'

export function config(ctx: Context): Plugin {
  const source = ctx.theme
  return {
    name: 'shopivite:config',
    apply: 'build',
    enforce: 'post',
    config(user, env) {
      const root = resolve(user.root ?? '.')
      const build = user.build ?? {}
      const options = build.rolldownOptions ?? build.rollupOptions ?? {}
      const output = options.output
      if (options.input || Array.isArray(output) || output?.dir || output?.file ||
          output?.entryFileNames || output?.assetFileNames || output?.chunkFileNames ||
          build.lib || build.ssr || build.emptyOutDir || build.manifest || build.ssrManifest ||
          build.cssCodeSplit === false || (user.base != null && user.base !== './' && user.base !== ''))
        throw new Error('shopivite: remove conflicting build settings. Shopivite owns input, flat output names, relative base and cleanup. Keep CSS splitting on and manifests off.')

      ctx.theme = resolve(root, source)
      ctx.assets = resolve(ctx.theme, 'assets')
      ctx.destination = resolve(root, build.outDir ?? 'dist')
      const scripts = resolve(ctx.theme, 'scripts')
      const styles = resolve(ctx.theme, 'styles')
      const entries = ['main.js', 'main.ts'].map(f => resolve(scripts, f))
        .filter(f => lstatSync(f, { throwIfNoEntry: false })?.isFile())
      if (entries.length !== 1) throw new Error('shopivite: provide exactly one scripts/main.js or scripts/main.ts')
      const css = resolve(styles, 'main.css')
      if (!lstatSync(css, { throwIfNoEntry: false })?.isFile())
        throw new Error('shopivite: missing styles/main.css')
      const dev = env.mode === 'development' || !!build.watch
      const aliases = user.resolve?.alias
      const defaults = { '@scripts': normalizePath(scripts), '@styles': normalizePath(styles) }
      const alias = Object.entries(defaults).filter(([key]) => Array.isArray(aliases)
        ? !aliases.some(a => a.find === key) : !aliases || !(key in aliases))
        .map(([find, replacement]) => ({ find, replacement }))
      return {
        base: './',
        publicDir: false,
        resolve: { alias },
        build: {
          outDir: ctx.assets,
          emptyOutDir: false,
          sourcemap: build.sourcemap ?? dev,
          minify: build.minify ?? !dev,
          cssMinify: build.cssMinify ?? !dev,
          cssCodeSplit: true,
          rolldownOptions: {
            input: { main: entries[0], global: css },
            output: {
              entryFileNames: prefix + '-scripts.[name].js',
              chunkFileNames: prefix + '-scripts.[name].[hash].js',
              assetFileNames(asset) {
                if (asset.names.includes('global.css')) return prefix + '-styles.main.css'
                const page = asset.names.find(name => /^page-.+\.css$/.test(name))
                if (page) return prefix + '-styles.' + page.slice(5)
                return asset.names.some(n => n.endsWith('.css'))
                  ? prefix + '-styles.[name].[hash].css'
                  : prefix + '.[name].[hash][extname]'
              },
            },
          },
        },
      }
    },
    configResolved({ build, mode, root }) {
      if (resolve(root, build.outDir) !== ctx.assets || build.emptyOutDir || build.manifest ||
          Array.isArray(build.rolldownOptions.output))
        throw new Error('shopivite: incompatible resolved output settings')
      ctx.write = build.write
      ctx.packageTheme = ctx.write && !build.watch && mode === 'production'
      if (ctx.packageTheme) checkDestination(ctx)
    },
  }
}
