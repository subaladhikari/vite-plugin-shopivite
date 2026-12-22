# Changelog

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
