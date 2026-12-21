import { entries } from '../utils/entries'
import { filenames } from '../utils/filenames'
import { validate } from '../utils/validation'
import { themePaths } from '../utils/paths'
import { resolve } from 'node:path'
import { normalizePath, type Plugin } from 'vite'
import { checkDestination } from './dist'
import type { Context } from '../types'

export function config(ctx: Context): Plugin {
  const { themeRoot, dist } = ctx.options
  return {
    name: 'shopivite:config',
    apply: 'build',
    enforce: 'post',
    config(user, env) {
      const root = resolve(user.root ?? '.')
      const build = user.build ?? {}
      const options = build.rolldownOptions ?? build.rollupOptions ?? {}
      validate(user)
      const destination = dist || build.outDir
      Object.assign(ctx, themePaths(root, themeRoot, destination))
      const scripts = resolve(ctx.theme, 'scripts')
      const styles = resolve(ctx.theme, 'styles')
      const resolved = entries(root, ctx.theme, options.input)
      // Replace the original input before Vite merges arrays and named entries.
      if (options.input != null) options.input = resolved.input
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
            input: resolved.input,
            output: filenames(resolved.styles),
          },
        },
      }
    },
    configResolved({ build, mode, root }) {
      if (resolve(root, build.outDir) !== ctx.assets || build.emptyOutDir || build.manifest ||
          Array.isArray(build.rolldownOptions.output))
        throw new Error('shopivite: incompatible resolved output settings')
      ctx.write = build.write
      ctx.packageTheme = dist !== false && ctx.write && !build.watch && mode === 'production'
      if (ctx.packageTheme) checkDestination(ctx)
    },
  }
}
