# Vite setup

[Example configuration](../vite.config.js) · [Source folders](src-setup.md) · [Configuration internals](../../docs/config.md)

## Run the checked-in example

Use Node 22.12+ and npm. From the repository root run `npm ci`, `npm run build`, and `npm --prefix example ci`. Then run `npm run example:dev`. This builds the plugin and runs Vite in development watch mode with `example/` as its root. Start [Shopify CLI separately](shopify-cli.md). Stop the watcher before `npm run example:build`, which creates `example/dist/`.

The example sets `root: import.meta.dirname` and leaves `@theme/` modules and `@shopify/events` external. Horizon resolves those imports through [its import map](../src/snippets/scripts.liquid). Only copy this setting into a project with matching browser mappings.

## Tailwind CSS

The example registers `@tailwindcss/vite` alongside Shopivite. [main.css](../src/styles/main.css) imports the theme and utilities with `prefix(tw)` and omits Preflight to preserve Horizon’s base styles. Keep the prefix first, including for variants such as `tw:md:flex` and `tw:hover:underline`.

Explicit source paths cover Liquid in blocks, layout, sections, snippets and templates plus JavaScript and TypeScript under scripts. When introducing a new source directory, add an `@source` rule and include the directory in `watchThemeSources()` in the Vite config. This example-only hook detects newly created files during watch builds. Use complete class names so Tailwind can detect them. Generated assets and the packaged theme stay outside the scan.

## Configure a separate theme

From a local Shopivite checkout, run `npm ci` and `npm pack`. In the consuming project, install the resulting archive with Vite 8. Substitute its actual path.

```sh
npm install -D vite@8 /path/to/shopivite-1.0.2.tgz @shopify/cli
npx shopivite init
```

Use `init --ts` for a new TypeScript entry. Existing configs are preserved. If configuring manually, use `vite.config.mjs` or `vite.config.ts` beside `src/`.

```js
import { defineConfig } from 'vite';
import shopivite from 'shopivite';

export default defineConfig({
  plugins: [shopivite({ themeRoot: './src', cli: true, dist: './dist' })],
});
```

Merge these scripts into the consuming project’s package manifest.

```json
{
  "scripts": {
    "dev": "shopivite dev",
    "build": "shopivite build",
    "check": "shopivite doctor"
  }
}
```

Run `npm run check`, then configure the [environment](shopify.theme.toml.md) before `npm run dev`. For offline compilation, disable `cli` and use `npx vite build --watch --mode development`. Running the Vite development server does not invoke these build hooks.

## Optional standalone entries

Add this property to the Vite configuration only if these files exist. Paths are relative to Vite’s root.

```js
const build = {
  rolldownOptions: {
    input: {
      product: './src/styles/pages/product.css',
      gallery: './src/scripts/gallery.js',
    },
  },
};
```

Pass `build` alongside `plugins` in `defineConfig`. This creates `shopivite-styles.product.css` and `shopivite-scripts.gallery.js` in addition to the main entries. Load them explicitly where needed. Choose unique names other than `main` and `global`.

Leave output filenames, directory cleanup and relative asset URLs to Shopivite. Use `dist: false` for assets only. Build output safety and migration instructions are in [distribution packaging](../../docs/dist.md).
