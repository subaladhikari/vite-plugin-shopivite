# Shopivite

Build a Shopify theme with Vite 8. Vite writes files into your theme’s `assets/` folder. Shopify CLI serves the preview. Liquid uses the same asset names in development and production.

## Getting started

Use Node.js 22.12 or newer and an ESM Vite configuration. To try a local checkout, run `npm ci` and `npm pack` in this repository. Install the tarball in your theme project.

```sh
npm install -D vite@8 /path/to/shopivite-1.0.0.tgz
```

In `vite.config.mjs` add the plugin.

```js
import { defineConfig } from 'vite'
import shopivite from 'shopivite'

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

Keep global CSS imports in `styles/main.css` so Liquid can load the complete stylesheet.

Vite emits hashed chunks and imported assets with relative URLs. Shopivite leaves Liquid and Shopify’s asset version parameters alone.

## Development

Add these patterns to `src/.shopifyignore` and review your project’s merchant-data exclusions before syncing.

```gitignore
scripts/*
styles/*
assets/*.map
```

### One-command preview

Install `@shopify/cli` in the consuming project with `npm install -D @shopify/cli`. Enable the integration in your Vite config.

```js
import { defineConfig } from 'vite'
import shopivite from 'shopivite'

export default defineConfig({
  plugins: [shopivite({ cli: true })],
})
```

Create `shopify.theme.toml` beside the Vite config, above the theme folder. Copy `example/shopify.theme.toml.example` for a starting point. Use your own store handles and unpublished theme IDs.

```toml
[environments.default]
store = "your-store.myshopify.com"

[environments.staging]
store = "your-store.myshopify.com"
password = "shptka_xxxxxxxxx"
theme = "123456789"
```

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

Run `npm run dev` for the default environment or `npm run dev -- -e staging` (equivalently `--environment staging`). Restart to switch targets. After the first successful development watch build, Shopivite starts one `shopify theme dev --path <themeRoot> --nodelete` process with terminal access for login and preview links. Shopify CLI watches the theme directly. No Vite HTTP server runs. Closing the watcher stops the preview. If the CLI exits separately, restart the watcher to resume sync.

This command uploads local files. Use a development store and check your Shopify CLI environment defaults before starting. Shopivite rejects live overrides and relies on Shopify CLI to check whether a numeric theme ID is live. The deletion flag does not prevent overwriting matching files. Review `.shopifyignore` for merchant settings, section groups, translations and JSON templates. The integration does not back up or deploy themes.

Leave `cli` disabled for offline builds or run `shopify theme dev --path src` in a separate terminal after the first successful build. One-off builds, production mode and in-memory builds never launch the CLI.

Watch builds default to sourcemaps and unminified output. One-off builds and the first successful write of each watcher scan the reserved namespace for stale files. Later rebuilds compare generated filenames in memory, including source maps. Restart the watcher to pick up externally added prefixed files. Locked stale files trigger a warning and retry on the next rebuild. A one-off build fails if it cannot remove a stale file. It never deletes remote files.

## Production

Stop the watcher and run `npm run build`. The `shopivite build` command runs Vite once in production mode without launching Shopify CLI or uploading files. Native `vite build` remains supported. A non-watch production build compiles into the same assets folder, then stages a fresh copy of the theme and replaces `dist/`. Other modes and in-memory builds skip packaging.

Packaging requires `layout/theme.liquid` and `config/settings_schema.json`. It includes existing `assets`, `blocks`, `config`, `layout`, `locales`, `sections`, `snippets` and `templates` directories. It excludes source maps and rejects symlinks inside packaged folders. Keep the destination dedicated to generated output. A populated destination must already look like a packaged theme.

**Review merchant data before deployment.** The full distribution can include local saved settings, JSON templates, translations and section groups. Use your project’s code-only deployment workflow for existing merchant themes.

### Nested roots and Horizon

For `vite build theme` with sources in `theme/src`, this configuration places the package in the repository’s top-level `dist/`. The external imports require matching browser import-map entries in Liquid.

```js
import { defineConfig } from 'vite'
import shopivite from 'shopivite'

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

## Package development

Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:pack`. The last check installs the packed plugin and Vite in a temporary consumer project and requires npm registry access. Tests never connect to Shopify.
