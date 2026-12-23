import { resolve } from 'node:path'

import { normalizePath, type Plugin } from 'vite'

import type { Context } from '../types'
import { liquid } from '../utils/liquid'
import { entries } from '../utils/entries'
import { filenames } from '../utils/filenames'
import { themePaths } from '../utils/paths'
import { checkStyles } from '../utils/styles'
import { validate } from '../utils/validation'
import { checkDestination } from './dist'

/**
 * Merge theme defaults with the project configuration and verify the final output directory.
 */
export function config(ctx: Context): Plugin {
  const { themeRoot, dist } = ctx.options

  let paired = new Map<string, string>()
  let styleEntries = new Set<string>()

  return {
    name: 'shopivite:config',
    api: { options: ctx.options },
    apply: 'build',
    enforce: 'post',

    config(user, env) {
      const root = resolve(user.root ?? '.')
      const build = user.build ?? {}
      const options = build.rolldownOptions ?? build.rollupOptions ?? {}

      validate(user)

      // Preserve build.outDir as a legacy package destination before redirecting Vite to theme assets.
      const destination = dist || build.outDir
      Object.assign(ctx, themePaths(root, themeRoot, destination))
      const scripts = resolve(ctx.theme, 'scripts')
      const styles = resolve(ctx.theme, 'styles')
      const resolved = entries(root, ctx.theme, options.input, ctx.options.bundles)
      paired = resolved.paired
      // Replace the original input before Vite merges arrays and named entries.
      if (options.input != null) {
        // Replace nested containers on the Vite config rather than writing into shared inputs.
        const key = build.rolldownOptions ? 'rolldownOptions' : 'rollupOptions'
        user.build = { ...build, [key]: { ...options, input: resolved.input } }
      }

      styleEntries = new Set(['global.css', ...resolved.styles])
      const dev = env.mode === 'development' || !!build.watch

      // Respect project aliases in both supported forms, including array entries with custom resolvers.
      const aliases = user.resolve?.alias
      const defaults = { '@scripts': normalizePath(scripts), '@styles': normalizePath(styles) }
      const alias = Object.entries(defaults)
        .filter(([key]) =>
          Array.isArray(aliases)
            ? !aliases.some((a) => a.find === key)
            : !aliases || !(key in aliases),
        )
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
            output: filenames(resolved.styles, paired),
          },
        },
      }
    },

    // Other plugins can change the output after our config hook. Check again before any writes.
    configResolved({ build, mode, root }) {
      if (
        resolve(root, build.outDir) !== ctx.assets ||
        build.emptyOutDir ||
        build.manifest ||
        Array.isArray(build.rolldownOptions.output)
      ) {
        throw new Error('shopivite: incompatible resolved output settings')
      }

      ctx.write = build.write
      ctx.packageTheme = dist !== false && ctx.write && !build.watch && mode === 'production'
      if (ctx.packageTheme && build.sourcemap === 'inline') {
        throw new Error(
          'shopivite: inline source maps cannot be excluded from dist. Use sourcemap: true or false.',
        )
      }
      if (ctx.packageTheme) {
        checkDestination(ctx)
      }
    },

    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        checkStyles.call(this, bundle, styleEntries, paired)
        if (ctx.options.bundles) ctx.loader = liquid(bundle, ctx.options.bundles)
      },
    },
  }
}
