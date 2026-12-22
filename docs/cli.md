# Shopify preview integration

[Overview](overview.md) · [Plugin](../src/plugins/cli.ts) · [Dev command](../src/commands/dev.ts) · [Tests](../test/cli.test.ts)

`shopivite:cli` is optional. It starts the consuming project’s local `@shopify/cli` only for a development-mode watch build that writes files. Use `cli: true` for named environments. The default `cli: false` supports offline builds. A fixed `cli: { store: 'my-store' }` cannot be combined with named selection or a default TOML target.

## Lifecycle

1. The command sets development mode and passes the selected environment through `SHOPIVITE_ENVIRONMENT`. Vite mode and Shopify target are independent.
2. During configuration, [environment validation](../src/utils/environment.ts) checks the nearest TOML file and resolves the CLI executable from the project. Validation does not query the store.
3. After the first successful write, cleanup and snippet generation, start `shopify theme dev --path <themeRoot> --nodelete` with the selected environment or store. Login and preview URLs use the terminal. Failed initial compilation delays startup.
4. Further builds reuse the same process. Shopify CLI observes the theme directory and controls native reload. No extra browser runtime is injected.
5. Closing the watcher stops the child. Unexpected CLI termination stops the dedicated command with a nonzero status. Programmatic Vite users retain control of their watcher.

The launcher filters inherited target and live-override flags while leaving authentication available. It does not print TOML passwords in command arguments. Numeric theme IDs still require Shopify CLI’s remote role check. Use a dedicated development theme.

## Operational checks

Run `npx shopivite doctor -e staging` before connecting. If compilation works but the browser stays stale, verify the preview URL, selected store, ignore rules and sync log using the [preview guide](../example/docs/shopify-cli.md). For options and precedence see [environment configuration](../example/docs/shopify.theme.toml.md).
