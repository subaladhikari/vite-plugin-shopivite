# Horizon example

Run these commands from the Shopivite repository root. Each example command builds the local plugin first. The example imports it through the same package entry point consumers use.

- Run `npm ci` once to install the repository dependencies.
- Run `npm run example:dev` to watch the theme and write assets into `example/src/assets/`. Restart the watcher after changing the plugin itself.
- Once the first build finishes, optionally start Shopify CLI in a second terminal with `shopify theme dev --path example/src --store <store> --nodelete`. Use a dedicated development theme because this syncs files to Shopify.
- Stop the watcher before running `npm run example:build` to package the theme in `example/dist/`.

The main layout loads the global stylesheet and module. On the homepage, the homepage rules imported by main.css apply and JavaScript loads a separate chunk. Inspect the HTML element for `data-shopivite-home="ready"` to verify the chunk ran.
