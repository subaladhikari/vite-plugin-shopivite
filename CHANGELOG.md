# Changelog

## 1.0.2

- Add optional named bundles and a generated Liquid loader for scripts, styles, static CSS dependencies and module preloads.
- Prevent concurrent builds from writing to the same theme and restore affected assets when production packaging fails.
- Run Shopify Theme Check against the source with `shopivite check` or the packaged theme with `shopivite check --dist`.
- Skip unchanged generated assets in watch mode to reduce unnecessary Shopify CLI uploads.
- Give the Horizon example its own npm setup and Tailwind CSS 4 integration with prefixed `tw:` utilities and Preflight disabled.
- Resolve temporary directory aliases and wait for preview shutdown in the packed consumer test.

## 1.0.1

- Protect existing themes by requiring a matching local ownership record before replacing a populated distribution. Move old 1.0.0 output aside once before upgrading.
- Set development and production flags consistently in the CLI and prevent watch defaults from affecting production builds.
- Validate preview configuration before compilation and stop the development command if Shopify CLI exits.
- Preserve named CSS outputs with identical contents and warn about uncovered static CSS imports.
- Reject inline source maps in packaged builds and preserve caller-provided inputs across builds.
- Move merchant-data exclusions into the example's Shopify environment configuration.

## 1.0.0

First stable release.

- Run `shopivite dev` to watch theme assets and start Shopify CLI after the first successful build. Select a named environment with `-e`.
- Run `shopivite build` for a one-time production build. Set `dist: false` to skip theme packaging.
- Generate missing Liquid snippets for the main script and stylesheet while preserving existing snippets.
- Track generated assets in memory during watch builds and retry locked files on the next rebuild.
- Register additional scripts and styles through Vite's `build.rolldownOptions.input`.

**Migration from 0.1.0**  Shopivite no longer discovers `styles/pages/*.css` automatically. Register each separate entry explicitly or import its styles from `styles/main.css`.

## 0.1.0

- Compile Shopify theme assets with Vite 8 in watch and production builds.
- Load stable JavaScript and CSS entries from Liquid and discover page stylesheets.
- Clean obsolete prefixed assets and package a separate Shopify theme distribution.
