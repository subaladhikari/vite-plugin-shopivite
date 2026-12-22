# Configuration and entrypoints

[Overview](overview.md) · [Source](../src/plugins/config.ts) · [Configuration tests](../test/config.test.ts)

`shopivite:config` runs during Vite builds. Its `config` hook prepares compiler inputs and outputs. `configResolved` verifies the final build settings and updates shared write and packaging flags. `generateBundle` checks CSS before the asset plugin processes files.

## Public options

| Option | Default | Effect |
| --- | --- | --- |
| `themeRoot` | `'./src/'` | Theme folder relative to Vite’s root, or an absolute path. |
| `dist` | `'dist'` | Production folder relative to Vite’s root. An explicit path overrides the legacy `build.outDir` fallback. `false` disables packaging. |
| `cli` | `false` | Use `true` for environment selection or `{ store: 'my-store' }` for a fixed store. |
| `pluginAssets` | `[]` | Exact flat filenames an additional plugin may write. See [asset ownership](assets.md). |

## Resolution rules

1. Resolve the theme and distribution paths independently. Compiler output always goes to the theme’s `assets/` directory.
2. Require exactly one of `scripts/main.js` and `scripts/main.ts` plus `styles/main.css`. The internal keys `main` and `global` are reserved.
3. Merge explicit Vite inputs. Additional paths resolve from Vite’s root. A string or array uses file basenames. An object supplies output names. Avoid duplicate paths and case-insensitive name collisions.
4. Supply `@scripts` and `@styles` unless the project defines them. Keep the relative base and disable public directory copying.
5. Use source maps and unminified output by default in development or watch mode. Production defaults to minified output without maps. Explicit optimization settings take precedence.

See [entry resolution](../src/utils/entries.ts), [filenames](../src/utils/filenames.ts) and the [additional entry example](../example/docs/vite-setup.md).

## Compatibility boundaries

Shopivite manages output paths, naming and cleanup. Do not enable `emptyOutDir`, manifests, SSR, library builds, multiple outputs or a nonrelative base. Keep CSS splitting enabled. The [validator](../src/utils/validation.ts) identifies the conflicting setting.

[CSS checks](../src/utils/styles.ts) preserve stable filenames for identical declared stylesheets. Static script imports can produce extracted CSS absent from the default snippets. A warning identifies affected assets. Move the import into `styles/main.css` or arrange your own loading. Dynamic chunks follow Vite’s loader. No page directory is scanned.
