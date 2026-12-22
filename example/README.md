# Horizon example

[Vite setup](docs/vite-setup.md) · [Source folders](docs/src-setup.md) · [Shopify CLI](docs/shopify-cli.md) · [Theme environments](docs/shopify.theme.toml.md) · [Ignore rules](docs/shopifyignore.md) · [Plugin overview](../docs/overview.md)

Run these commands from the Shopivite repository root. Each example command builds the local plugin first. The example imports it through the same package entry point consumers use.

- Run `npm ci` once to install the repository dependencies.
- Run `npm run example:dev` to watch the theme and write assets into `example/src/assets/`. Restart the watcher after changing the plugin itself.
- Copy `example/shopify.theme.toml.example` to `example/shopify.theme.toml`. Set your store and review each environment's `ignore` list before syncing. The shared `example/src/.shopifyignore` excludes only sources and maps. The example TOML excludes all locale JSON, including schema translations.
- Once the first build finishes, run `shopify theme dev --path example/src --environment default --nodelete` in another terminal. For staging, set an unpublished theme ID and use `--environment staging`.
- Stop the watcher before running `npm run example:build` to package the theme in `example/dist/`.

The main layout loads the global stylesheet and module. Verify the two generated main assets in the browser’s Network panel.
