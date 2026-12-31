# Shopivite

[Plugin overview](docs/overview.md) · [Example setup](example/docs/vite-setup.md) · [Shopify CLI reference](example/docs/shopify.theme.toml.md)

Build a Shopify theme with Vite 8. Vite writes files into your theme’s `assets/` folder. Shopify CLI serves the preview. Liquid uses the same asset names in development and production.

Explore [named bundles and Liquid](docs/bundles.md), [build recovery](docs/dist.md) and [preview troubleshooting](docs/preview.md).

## Getting started

Use Node.js 22.12 or newer and an ESM Vite configuration. Install Vite 8 and Shopivite in your theme project.

```sh
npm install -D vite@8 vite-plugin-shopivite
```

To try an unpublished local checkout instead, run `npm ci` and `npm pack` in this repository and install the generated `.tgz` tarball.

## CLI

Run these commands from the consuming project's root after installing the package.

| Command | Purpose |
| --- | --- |
| `npx shopivite init` | Create missing JavaScript, CSS, snippet, ignore, sample environment and Vite config files |
| `npx shopivite init --ts --theme-root theme/src` | Start with TypeScript in a custom theme directory |
| `npx shopivite doctor` | Check local configuration, entries, snippets, packaging and preview prerequisites |
| `npx shopivite doctor -e staging` | Validate a named environment locally |
| `npx shopivite dev` | Watch and preview the theme |
| `npx shopivite check [--dist]` | Run Shopify Theme Check on the source or package |
| `npx shopivite build` | Build once for production |
| `npx shopivite --version` | Print the installed package version |

### Initializing a theme

Run `init` inside a trusted project. Both setup commands load the existing Vite configuration. Initialization respects Shopivite's configured theme root, detects an existing layout at the project root, and otherwise defaults to `src/`. Use `--theme-root` for other layouts. A root-level theme gets `dist: false` in a new config to avoid overlap. Existing files, including empty files and Vite configs, are preserved. The command does not install dependencies, edit layouts or generate a complete Shopify theme.

New configurations enable CLI previews. Install `@shopify/cli` locally for previews, or disable `cli` for offline work. Review the sample TOML and render the snippets as described below. The doctor command checks local files only and exits with code 1 on errors. Warnings alone do not fail the check. It does not test credentials or contact a store.

### Manual configuration

In `vite.config.mjs` add the plugin.

```js
import { defineConfig } from 'vite'
import shopivite from 'vite-plugin-shopivite'

export default defineConfig({
  plugins: [shopivite()],
})
```

| Option | Default | Meaning |
| --- | --- | --- |
| `themeRoot` | `'./src/'` | Theme folder relative to Vite’s root, or an absolute path |
| `dist` | `'dist'` | Production package path relative to Vite's root. Use `false` for assets only. |
| `cli` | `false` | Start Shopify CLI during development watch builds. Use `true` or `{ store: "my-store" }`. |
| `pluginAssets` | `[]` | Exact flat filenames another plugin may write or overwrite, e.g. `['icons.svg']` |

**The prefix is fixed to `shopivite`.** Shopivite can overwrite or remove flat files matching `shopivite.*`, `shopivite-styles.*` or `shopivite-scripts.*`. Keep hand-authored assets outside these names. Previous `vb` and `vite` outputs are left untouched. Use one build or watcher per theme at a time.

## Theme structure

```text
src/
  assets/
  config/settings_schema.json
  layout/theme.liquid
  scripts/
    main.js
    home.js
  styles/
    main.css
  .shopifyignore
vite.config.mjs
```

Supply exactly one of `scripts/main.js` and `styles/main.css`. Use `@scripts` and `@styles` for local imports. Shopivite registers only `styles/main.css` as a stylesheet entry. Use `@import` there to include other styles. Shopivite does not scan `styles/pages/` or assign page filenames.

### Additional entries

Register extra files explicitly in Vite. Paths resolve from Vite's root, including when the theme lives in a subdirectory.

```js
export default defineConfig({
  plugins: [shopivite({ dist: false })],
  build: {
    rolldownOptions: {
      input: {
        product: './src/styles/pages/product.css',
        gallery: './src/scripts/gallery.js',
      },
    },
  },
})
```

This adds `shopivite-styles.product.css` and `shopivite-scripts.gallery.js` alongside both main entries. Load these in Liquid where needed. A single path or an array uses each file's basename without its extension. Names must be flat and unique ignoring case. The names `main` and `global` are reserved.

Only allowlist filenames dedicated to other plugins. Shopivite checks these targets before writing but leaves their cleanup to the emitting plugin. An allowlisted file can replace an existing regular file with that name.

### Loading assets

On builds that write assets, Shopivite creates missing `shopivite-styles.liquid` and `shopivite-scripts.liquid` files in the theme's `snippets/` directory. Existing files are never overwritten. Delete a snippet to regenerate it on the next build. Each snippet loads its main entry only.

Render these in your layout's head if the main assets are not already loaded.

```liquid
{% render 'shopivite-styles' %}
{% render 'shopivite-scripts' %}
```

Keep global CSS imports in `styles/main.css` so Liquid can load the complete stylesheet. Shopivite warns when a static JavaScript import emits separate CSS that the default snippets do not load. Explicit stylesheet entries retain their own filenames even when their contents match.

Vite emits hashed chunks and imported assets with relative URLs. Shopivite leaves Liquid and Shopify’s asset version parameters alone.

## Development

Keep source files and source maps out of every preview with `src/.shopifyignore`.

```gitignore
scripts/*
styles/*
assets/*.map
```

### One-command preview

Install `@shopify/cli` in the consuming project with `npm install -D @shopify/cli`. Enable the integration in your Vite config.

```js
import { defineConfig } from 'vite'
import shopivite from 'vite-plugin-shopivite'

export default defineConfig({
  plugins: [shopivite({ cli: true })],
})
```

Create `shopify.theme.toml` beside the Vite config, above the theme folder. Copy `example/shopify.theme.toml.example` for a starting point. Use your own store handles and unpublished theme IDs.

```toml
[environments.default]
store = "your-store.myshopify.com"
live-reload = "hot-reload"
ignore = [
  "config/settings_data.json",
  "templates/*.json",
  "templates/**/*.json",
  "sections/*.json",
  "locales/*.json",
]

[environments.staging]
store = "your-store.myshopify.com"
live-reload = "hot-reload"
password = "shptka_xxxxxxxxx"
theme = "123456789"
ignore = [
  "config/settings_data.json",
  "templates/*.json",
  "templates/**/*.json",
  "sections/*.json",
  "locales/*.json",
]
```

Shopify CLI applies the selected environment’s `ignore` list relative to the theme directory. Repeat the rules for each environment that needs them. The example skips saved settings, JSON templates, section groups and all locale JSON, including schema translations. Adjust these patterns before syncing.

Shopify CLI manages login. Omit the theme ID for a Shopify development theme. Keep credentials out of source control and add `shopify.theme.toml` to the consuming project's .gitignore. Shopivite validates the selected environment and passes its name to Shopify CLI. Do not put another TOML file inside the theme. For a fixed store without TOML, `cli: { store: 'my-store' }` still works.

Add these scripts to the consuming project's `package.json`.

```json
{
  "scripts": {
    "dev": "shopivite dev",
    "build": "shopivite build"
  }
}
```

Run `npm run dev` for the default environment or `npm run dev -- -e staging` (equivalently `--environment staging`). Restart to switch targets. After the first successful development watch build, Shopivite starts one `shopify theme dev --path <themeRoot> --nodelete` process with terminal access for login and preview links. Shopify CLI watches the theme directly. No Vite HTTP server runs. Closing the watcher stops the preview. If the preview exits unexpectedly, `shopivite dev` stops the watcher and returns a nonzero exit code. Programmatic Vite callers retain control of their own watchers.

This command uploads local files. Use a development store and check your Shopify CLI environment defaults before starting. Shopivite rejects live overrides and relies on Shopify CLI to check whether a numeric theme ID is live. The deletion flag does not prevent overwriting matching files. Without a configured environment, the example’s TOML exclusions do not apply. Keep any mandatory exclusions in `src/.shopifyignore`. The integration does not back up or deploy themes.

Leave `cli` disabled for offline builds or run `shopify theme dev --path src` in a separate terminal after the first successful build. One-off builds, production mode and in-memory builds never launch the CLI.

### Browser reload

Open the local preview URL printed by Shopify CLI (usually `http://127.0.0.1:9292`). Shopify CLI serves the theme and controls browser updates. Shopivite runs no separate HTTP or WebSocket server.

Set `live-reload` under each environment in `shopify.theme.toml` and restart the preview after changing it.

| Value | Behavior |
| --- | --- |
| `"hot-reload"` | Shopify's default. Update CSS and supported sections in place. |
| `"full-page"` | Refresh the page for changes. Try this when working on JavaScript. |
| `"off"` | Refresh manually after the CLI reports synchronization. |

Watch builds skip byte-identical Shopivite outputs so a stylesheet edit does not rewrite unchanged scripts. JavaScript chunks keep their content hashes. JavaScript module state is not preserved across page refreshes. See [Shopify CLI reload modes](https://shopify.dev/docs/api/shopify-cli/theme/theme-dev#flags).

Watch builds default to sourcemaps and unminified output. One-off builds and the first successful write of each watcher scan the reserved namespace for stale files. Later rebuilds compare generated filenames in memory, including source maps. Restart the watcher to pick up externally added prefixed files. Locked stale files trigger a warning and retry on the next rebuild. A one-off build fails if it cannot remove a stale file. It never deletes remote files.

## Production

Stop the watcher and run `npm run build`. The `shopivite build` command runs Vite once in production mode without launching Shopify CLI or uploading files. Native `vite build` remains supported. A non-watch production build compiles into the same assets folder, then stages a fresh copy of the theme and replaces `dist/`. Other modes and in-memory builds skip packaging.

Packaging requires `layout/theme.liquid` and `config/settings_schema.json`. It includes existing `assets`, `blocks`, `config`, `layout`, `locales`, `sections`, `snippets` and `templates` directories. It excludes source maps and rejects symlinks inside packaged folders. Keep the destination dedicated to generated output. External source maps are excluded. Inline source maps are rejected when packaging is enabled.

**Upgrading from 1.0.0:** Move your existing nonempty distribution aside before the first build or choose a new destination. Shopivite now records the source and directory identity in a sibling file such as `.dist.shopivite.json`. Ignore `.*.shopivite.json` in Git. Keep the record with its local build directory. Shopivite refuses to replace populated folders without a matching record. Moving or copying a project can invalidate the record. If that happens, move the old output and its record aside together before rebuilding.

**Review merchant data before deployment.** Shopify CLI ignore rules do not filter `dist/`. The full distribution can include local saved settings, JSON templates, translations and section groups. Use your project’s code-only deployment workflow for existing merchant themes.

### Nested roots and Horizon

For `vite build theme` with sources in `theme/src`, this configuration places the package in the repository’s top-level `dist/`. The external imports require matching browser import-map entries in Liquid.

```js
import { defineConfig } from 'vite'
import shopivite from 'vite-plugin-shopivite'

export default defineConfig({
  plugins: [shopivite({ themeRoot: './src/', dist: '../dist' })],
  build: {
    rolldownOptions: {
      external: id => id.startsWith('@theme/') || id === '@shopify/events',
    },
  },
})
```

When migrating the original Shopivite theme, rename `scripts/index.js` to `scripts/main.js` and update `vb-scripts.index.js` to `shopivite-scripts.main.js` in Liquid. Change stylesheet references from `vb-styles.*` to `shopivite-styles.*`. Replace the local asset and style plugins and remove the separate distribution script from the build command. Keep your Tailwind, PostCSS, Shopify CLI and deployment configuration.

For compatibility, `build.outDir` still sets the package destination when `dist` is omitted. An explicit `dist` takes precedence. It owns the actual compiler output path, relative base, default entry points, flat filenames, cleanup and CSS splitting. Public directory copying is disabled. Avoid manifests, multiple outputs and plugins that emit unrelated filenames into the bundle.

## Why Vite-only

Shopivite is a Vite-only plugin and cannot be used directly as a standalone Rollup or Rolldown plugin. It relies on Vite-specific hooks, utilities, and build behavior:

- `config` and `configResolved` hooks to validate theme options, merge `@scripts`/`@styles` aliases, enforce flat asset outputs, and configure Vite's `build.rolldownOptions` and `cssCodeSplit` settings.
- `apply: 'build'` and `enforce: 'post'` scheduling so asset cleanup, Liquid snippet generation, theme packaging, and Shopify CLI previews run in a deterministic order.
- `closeWatcher` and `config.logger` to manage the Shopify CLI preview lifecycle and report rebuild warnings during watch mode.
- Vite's `normalizePath` helper and `import.meta.env` mode flags (`DEV`/`PROD`).

## Package development

Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:pack`. The last check installs the packed plugin and Vite in a temporary consumer project and requires npm registry access. Tests never connect to Shopify.
