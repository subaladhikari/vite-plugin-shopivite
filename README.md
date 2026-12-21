# Shopivite

Build a Shopify theme with Vite 8. Vite writes files into your theme’s `assets/` folder. Shopify CLI serves the preview. Liquid uses the same asset names in development and production.

## Getting started

Use Node.js 22.12 or newer and an ESM Vite configuration. To try a local checkout, run `npm ci` and `npm pack` in this repository. Install the tarball in your theme project.

```sh
npm install -D vite@8 /path/to/shopivite-0.1.0.tgz
```

In `vite.config.mjs` add the plugin.

```js
import { defineConfig } from 'vite'
import shopify from 'shopivite'

export default defineConfig({
  plugins: [shopify()],
})
```

| Option | Default | Meaning |
| --- | --- | --- |
| `themeRoot` | `'./src/'` | Theme folder relative to Vite’s root, or an absolute path |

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
    pages/
      home.css
  .shopifyignore
vite.config.mjs
```

Supply exactly one of `scripts/main.js` and `scripts/main.ts`, plus `styles/main.css`. Use `@scripts` and `@styles` for local imports. Page CSS is optional. Each top-level `styles/pages/*.css` gets a stable output except underscore-prefixed partials. Names must be unique ignoring case, and `main` is reserved.

### Loading assets

Add these tags to your layout or an existing snippet. Adjust the page conditions to match your theme.

```liquid
{{ 'shopivite-styles.main.css' | asset_url | stylesheet_tag }}
{% if request.page_type == 'index' %}
  {{ 'shopivite-styles.home.css' | asset_url | stylesheet_tag }}
{% endif %}
<script type="module" src="{{ 'shopivite-scripts.main.js' | asset_url }}"></script>
```

Keep global CSS imports in `styles/main.css` so Liquid can load the complete stylesheet. For page behavior, use dynamic imports in `scripts/main.js`. The following example assumes the layout sets `data-page-type` on the body.

```js
if (document.body.dataset.pageType === 'index') {
  import('@scripts/home.js')
}
```

Vite emits hashed chunks and imported assets with relative URLs. Shopivite leaves Liquid and Shopify’s asset version parameters alone.

## Development

Add these patterns to `src/.shopifyignore` and review your project’s merchant-data exclusions before syncing.

```gitignore
scripts/*
styles/*
assets/*.map
```

Add scripts to the theme project’s `package.json`.

```json
{
  "scripts": {
    "dev": "vite build --watch --mode development",
    "shopify": "shopify theme dev --path src",
    "build": "vite build"
  }
}
```

Run `npm run dev`. Once the first build succeeds, run `npm run shopify` in another terminal against a dedicated development theme. Shopify CLI handles synchronization and preview refreshes. The watcher works offline on its own. Shopivite uses build hooks only, so running the Vite dev server does not compile the theme.

Watch builds default to sourcemaps and unminified output. After each successful write Shopivite removes stale local assets within the reserved namespace. It never deletes remote files.

## Production

Stop the watcher and run `npm run build`. A non-watch production build compiles into the same assets folder, then stages a fresh copy of the theme and replaces `dist/`. Other modes and in-memory builds skip packaging.

Packaging requires `layout/theme.liquid` and `config/settings_schema.json`. It includes existing `assets`, `blocks`, `config`, `layout`, `locales`, `sections`, `snippets` and `templates` directories. It excludes source maps and rejects symlinks inside packaged folders. Keep the destination dedicated to generated output. A populated destination must already look like a packaged theme.

**Review merchant data before deployment.** The full distribution can include local saved settings, JSON templates, translations and section groups. Use your project’s code-only deployment workflow for existing merchant themes.

### Nested roots and Horizon

For `vite build theme` with sources in `theme/src`, this configuration places the package in the repository’s top-level `dist/`. The external imports require matching browser import-map entries in Liquid.

```js
import { defineConfig } from 'vite'
import shopify from 'shopivite'

export default defineConfig({
  plugins: [shopify({ themeRoot: './src/' })],
  build: {
    outDir: '../dist',
    rolldownOptions: {
      external: id => id.startsWith('@theme/') || id === '@shopify/events',
    },
  },
})
```

When migrating the original Shopivite theme, rename `scripts/index.js` to `scripts/main.js` and update `vb-scripts.index.js` to `shopivite-scripts.main.js` in Liquid. Change stylesheet references from `vb-styles.*` to `shopivite-styles.*`. Replace the local asset and style plugins and remove the separate distribution script from the build command. Keep your Tailwind, PostCSS, Shopify CLI and deployment configuration.

Shopivite interprets `build.outDir` as the package destination. It owns the actual compiler output path, relative base, entry points, flat filenames, cleanup and CSS splitting. Public directory copying is disabled. Avoid manifests, multiple outputs and plugins that emit unrelated filenames into the bundle.

## Package development

Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:pack`. The last check installs the packed plugin and Vite in a temporary consumer project and requires npm registry access. Tests never connect to Shopify.
